import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { customers, bookings, payments, tasks, notifications } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, desc, sql, gte, lte, like } from 'drizzle-orm';
import dayjs from 'dayjs';

const router = Router();

// Get customer 360 view - comprehensive customer data
router.get('/customers/:id/360', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Get customer
    const customer = await db.select().from(customers).where(eq(customers.id, Number(id))).get();

    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }

    // Get all bookings
    const customerBookings = await db
      .select()
      .from(bookings)
      .where(eq(bookings.customerId, Number(id)))
      .orderBy(desc(bookings.createdAt))
      .all();

    // Get all payments
    const customerPayments = await db
      .select()
      .from(payments)
      .leftJoin(bookings, eq(payments.bookingId, bookings.id))
      .where(eq(bookings.customerId, Number(id)))
      .orderBy(desc(payments.createdAt))
      .all();

    // Get related tasks
    const customerTasks = await db
      .select()
      .from(tasks)
      .leftJoin(bookings, eq(tasks.relatedBookingId, bookings.id))
      .where(eq(bookings.customerId, Number(id)))
      .orderBy(desc(tasks.createdAt))
      .all();

    // Calculate metrics
    const totalBookings = customerBookings.length;
    const totalSpent = customerBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
    const totalPaid = customerBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
    const totalRemaining = customerBookings.reduce((sum, b) => sum + (b.remainingAmount || 0), 0);

    const completedBookings = customerBookings.filter(b => b.status === 'paid').length;
    const cancelledBookings = customerBookings.filter(b => b.status === 'cancelled').length;
    const avgBookingValue = totalBookings > 0 ? totalSpent / totalBookings : 0;

    // Customer lifecycle
    const firstBookingDate = customerBookings.length > 0
      ? customerBookings[customerBookings.length - 1].tripDate
      : null;
    const lastBookingDate = customerBookings.length > 0
      ? customerBookings[0].tripDate
      : null;
    const daysSinceLastBooking = lastBookingDate
      ? dayjs().diff(dayjs(lastBookingDate), 'day')
      : null;

    // Customer status
    let customerStatus = 'inactive';
    let customerSegment = 'one-time';

    if (totalBookings === 0) {
      customerStatus = 'prospect';
    } else if (daysSinceLastBooking === null) {
      customerStatus = 'new';
    } else if (daysSinceLastBooking <= 30) {
      customerStatus = 'active';
    } else if (daysSinceLastBooking <= 90) {
      customerStatus = 'regular';
    } else if (daysSinceLastBooking <= 180) {
      customerStatus = 'at_risk';
    } else {
      customerStatus = 'inactive';
    }

    if (totalBookings === 1) {
      customerSegment = 'one-time';
    } else if (totalBookings <= 3) {
      customerSegment = 'occasional';
    } else if (totalBookings <= 10) {
      customerSegment = 'regular';
    } else {
      customerSegment = 'vip';
    }

    // Preferred destinations
    const destinationCounts: Record<string, number> = {};
    customerBookings.forEach(b => {
      const dest = b.location || 'Unknown';
      destinationCounts[dest] = (destinationCounts[dest] || 0) + 1;
    });
    const preferredDestinations = Object.entries(destinationCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([destination, count]) => ({ destination, count }));

    // Booking patterns
    const bookingsByMonth: Record<string, number> = {};
    customerBookings.forEach(b => {
      const month = dayjs(b.tripDate).format('YYYY-MM');
      bookingsByMonth[month] = (bookingsByMonth[month] || 0) + 1;
    });

    // Payment behavior
    const avgPaymentDelay = customerPayments.length > 0
      ? customerPayments.reduce((sum, p) => {
        const booking = customerBookings.find(b => b.id === p.payments.bookingId);
        if (booking) {
          return sum + dayjs(p.payments.date).diff(dayjs(booking.tripDate), 'day');
        }
        return sum;
      }, 0) / customerPayments.length
      : 0;

    const paymentMethods: Record<string, number> = {};
    customerPayments.forEach(p => {
      const method = p.payments.method || 'unknown';
      paymentMethods[method] = (paymentMethods[method] || 0) + 1;
    });

    // Response
    res.json({
      success: true,
      data: {
        customer: {
          ...customer,
          status: customerStatus,
          segment: customerSegment,
        },
        metrics: {
          totalBookings,
          completedBookings,
          cancelledBookings,
          totalSpent,
          totalPaid,
          totalRemaining,
          avgBookingValue,
          avgPaymentDelay,
        },
        lifecycle: {
          firstBookingDate,
          lastBookingDate,
          daysSinceLastBooking,
          customerAge: firstBookingDate ? dayjs().diff(dayjs(firstBookingDate), 'day') : 0,
        },
        preferences: {
          preferredDestinations,
          paymentMethods: Object.entries(paymentMethods).map(([method, count]) => ({ method, count })),
        },
        recentActivity: {
          bookings: customerBookings.slice(0, 5),
          payments: customerPayments.slice(0, 5).map(p => p.payments),
          tasks: customerTasks.slice(0, 5).map(t => t.tasks),
        },
        patterns: {
          bookingsByMonth: Object.entries(bookingsByMonth)
            .sort(([a], [b]) => b.localeCompare(a))
            .slice(0, 12)
            .map(([month, count]) => ({ month, count })),
        },
      },
    });
  } catch (error) {
    console.error('Customer 360 error:', error);
    res.status(500).json({ error: 'Failed to get customer 360 view' });
  }
});

// Get customer segments
router.get('/segments', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const allCustomers = await db.select().from(customers).all();

    const segments = {
      vip: [] as any[],
      regular: [] as any[],
      occasional: [] as any[],
      oneTime: [] as any[],
      prospects: [] as any[],
    };

    await Promise.all(
      allCustomers.map(async (customer) => {
        const customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .all();

        const count = customerBookings.length;
        const totalSpent = customerBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);

        const customerData = { ...customer, bookingsCount: count, totalSpent };

        if (count === 0) {
          segments.prospects.push(customerData);
        } else if (count === 1) {
          segments.oneTime.push(customerData);
        } else if (count <= 3) {
          segments.occasional.push(customerData);
        } else if (count <= 10) {
          segments.regular.push(customerData);
        } else {
          segments.vip.push(customerData);
        }
      })
    );

    res.json({
      success: true,
      data: {
        vip: segments.vip.sort((a, b) => b.totalSpent - a.totalSpent),
        regular: segments.regular.sort((a, b) => b.totalSpent - a.totalSpent),
        occasional: segments.occasional.sort((a, b) => b.totalSpent - a.totalSpent),
        oneTime: segments.oneTime,
        prospects: segments.prospects,
      },
    });
  } catch (error) {
    console.error('Segments error:', error);
    res.status(500).json({ error: 'Failed to get segments' });
  }
});

// Get customers requiring follow-up
router.get('/follow-ups', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const allCustomers = await db.select().from(customers).all();

    const followUps = {
      urgent: [] as any[], // 90+ days since last booking
      soon: [] as any[], // 60-89 days
      planned: [] as any[], // 30-59 days
    };

    await Promise.all(
      allCustomers.map(async (customer) => {
        const customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .orderBy(desc(bookings.tripDate))
          .all();

        if (customerBookings.length > 0) {
          const lastBooking = customerBookings[0];
          const daysSince = dayjs().diff(dayjs(lastBooking.tripDate), 'day');

          const customerData = {
            ...customer,
            lastBookingDate: lastBooking.tripDate,
            daysSinceLastBooking: daysSince,
            totalBookings: customerBookings.length,
          };

          if (daysSince >= 90) {
            followUps.urgent.push(customerData);
          } else if (daysSince >= 60) {
            followUps.soon.push(customerData);
          } else if (daysSince >= 30) {
            followUps.planned.push(customerData);
          }
        }
      })
    );

    res.json({
      success: true,
      data: {
        urgent: followUps.urgent.sort((a, b) => b.daysSinceLastBooking - a.daysSinceLastBooking),
        soon: followUps.soon.sort((a, b) => b.daysSinceLastBooking - a.daysSinceLastBooking),
        planned: followUps.planned.sort((a, b) => b.daysSinceLastBooking - a.daysSinceLastBooking),
      },
    });
  } catch (error) {
    console.error('Follow-ups error:', error);
    res.status(500).json({ error: 'Failed to get follow-ups' });
  }
});

// Get customer analytics
router.get('/analytics', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    const allCustomers = await db.select().from(customers).all();
    const allBookings = await db.select().from(bookings).all();

    // Filter by date if provided
    const filteredBookings = from && to
      ? allBookings.filter(b => {
        const tripDate = dayjs(b.tripDate);
        return tripDate.isAfter(dayjs(from as string)) && tripDate.isBefore(dayjs(to as string));
      })
      : allBookings;

    // Calculate metrics
    const totalCustomers = allCustomers.length;
    const activeCustomers = await Promise.all(
      allCustomers.map(async (customer) => {
        const customerBookingsList = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .orderBy(desc(bookings.tripDate))
          .all();

        if (customerBookingsList.length > 0) {
          const daysSince = dayjs().diff(dayjs(customerBookingsList[0].tripDate), 'day');
          return daysSince <= 90 ? 1 : 0;
        }
        return 0;
      })
    );
    const activeCount = activeCustomers.reduce((sum, val) => sum + (val ? 1 : 0), 0);

    // Customer acquisition by month
    const acquisitionByMonth: Record<string, number> = {};
    allCustomers.forEach(c => {
      const month = dayjs(c.createdAt).format('YYYY-MM');
      acquisitionByMonth[month] = (acquisitionByMonth[month] || 0) + 1;
    });

    // Customer lifetime value distribution
    const clvDistribution = await Promise.all(
      allCustomers.map(async (c) => {
        const customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, c.id))
          .all();

        return customerBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
      })
    );

    const avgCLV = clvDistribution.length > 0
      ? clvDistribution.reduce((sum, val) => sum + val, 0) / clvDistribution.length
      : 0;

    // Retention rate (customers who booked in both periods)
    const currentPeriodStart = dayjs().subtract(3, 'month');
    const previousPeriodStart = dayjs().subtract(6, 'month');

    const previousCustomers = new Set();
    const currentCustomers = new Set();

    allBookings.forEach(b => {
      const tripDate = dayjs(b.tripDate);
      if (tripDate.isAfter(previousPeriodStart) && tripDate.isBefore(currentPeriodStart)) {
        previousCustomers.add(b.customerId);
      }
      if (tripDate.isAfter(currentPeriodStart)) {
        currentCustomers.add(b.customerId);
      }
    });

    const retainedCustomers = [...currentCustomers].filter(c => previousCustomers.has(c)).length;
    const retentionRate = previousCustomers.size > 0
      ? (retainedCustomers / previousCustomers.size) * 100
      : 0;

    res.json({
      success: true,
      data: {
        overview: {
          totalCustomers,
          activeCustomers: activeCount,
          activationRate: totalCustomers > 0 ? (activeCount / totalCustomers) * 100 : 0,
          avgCustomerLifetimeValue: avgCLV,
          retentionRate: retentionRate.toFixed(2),
        },
        trends: {
          acquisitionByMonth: Object.entries(acquisitionByMonth)
            .sort(([a], [b]) => b.localeCompare(a))
            .slice(0, 12)
            .map(([month, count]) => ({ month, count })),
        },
        distribution: {
          clv: {
            low: clvDistribution.filter(v => v < 5000).length,
            medium: clvDistribution.filter(v => v >= 5000 && v < 15000).length,
            high: clvDistribution.filter(v => v >= 15000).length,
          },
        },
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Failed to get analytics' });
  }
});

// Search customers with advanced filters
router.get('/search', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { query: searchQuery, segment, status, minSpent, maxSpent, lastBookingFrom, lastBookingTo } = req.query;

    const allCustomers = await db.select().from(customers).all();

    const filteredCustomers = await Promise.all(
      allCustomers.map(async (customer) => {
        // Text search
        if (searchQuery && !customer.name.toLowerCase().includes((searchQuery as string).toLowerCase())) {
          return null;
        }

        const customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .orderBy(desc(bookings.tripDate))
          .all();

        const count = customerBookings.length;
        const totalSpent = customerBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
        const lastBooking = customerBookings[0];
        const daysSinceLastBooking = lastBooking ? dayjs().diff(dayjs(lastBooking.tripDate), 'day') : null;

        // Segment filter
        if (segment) {
          if (segment === 'vip' && count <= 10) return null;
          if (segment === 'regular' && (count <= 3 || count > 10)) return null;
          if (segment === 'occasional' && (count <= 1 || count > 3)) return null;
          if (segment === 'one-time' && count !== 1) return null;
          if (segment === 'prospects' && count !== 0) return null;
        }

        // Status filter
        if (status) {
          if (status === 'active' && (daysSinceLastBooking === null || daysSinceLastBooking > 30)) return null;
          if (status === 'at_risk' && (daysSinceLastBooking === null || daysSinceLastBooking <= 90 || daysSinceLastBooking > 180)) return null;
          if (status === 'inactive' && (daysSinceLastBooking === null || daysSinceLastBooking <= 180)) return null;
        }

        // Spending filter
        if (minSpent && totalSpent < Number(minSpent)) return null;
        if (maxSpent && totalSpent > Number(maxSpent)) return null;

        // Last booking date filter
        if (lastBooking) {
          if (lastBookingFrom && dayjs(lastBooking.tripDate).isBefore(dayjs(lastBookingFrom as string))) return null;
          if (lastBookingTo && dayjs(lastBooking.tripDate).isAfter(dayjs(lastBookingTo as string))) return null;
        }

        return {
          ...customer,
          bookingsCount: count,
          totalSpent,
          lastBookingDate: lastBooking?.tripDate || null,
          daysSinceLastBooking,
        };
      })
    );

    const results = filteredCustomers.filter(c => c !== null);

    res.json({
      success: true,
      data: results,
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ error: 'Failed to search customers' });
  }
});

export default router;

