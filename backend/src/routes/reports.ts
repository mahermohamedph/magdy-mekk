import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { bookings, customers, payments, packages, hotels, partners, buses, busTrips, visas } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, gte, lte, sql, desc, like, count } from 'drizzle-orm';

const router = Router();

// Bookings Report
router.get('/bookings', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to, status, location } = req.query;

    let query = db
      .select({
        booking: bookings,
        customer: customers,
        package: packages,
        hotel: hotels,
      })
      .from(bookings)
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(packages, eq(bookings.packageId, packages.id))
      .leftJoin(hotels, eq(bookings.hotelId, hotels.id));

    const conditions = [];
    if (from) conditions.push(gte(bookings.tripDate, from as string));
    if (to) conditions.push(lte(bookings.tripDate, to as string));
    if (status) conditions.push(eq(bookings.status, status as any));
    if (location) conditions.push(like(bookings.location, `%${location}%`));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(bookings.createdAt)).all();

    // Calculate summary
    const totalRevenue = results.reduce((sum, item) => sum + (item.booking.totalPrice || 0), 0);
    const totalPaid = results.reduce((sum, item) => sum + (item.booking.paidAmount || 0), 0);
    const totalRemaining = results.reduce((sum, item) => sum + (item.booking.remainingAmount || 0), 0);

    res.json({
      success: true,
      data: {
        bookings: results,
        summary: {
          count: results.length,
          totalRevenue,
          totalPaid,
          totalRemaining,
        },
      },
    });
  } catch (error) {
    console.error('Bookings report error:', error);
    res.status(500).json({ error: 'Failed to generate bookings report' });
  }
});

// Payments Report
router.get('/payments', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to, method } = req.query;

    let query = db
      .select({
        payment: payments,
        booking: bookings,
        customer: customers,
      })
      .from(payments)
      .leftJoin(bookings, eq(payments.bookingId, bookings.id))
      .leftJoin(customers, eq(bookings.customerId, customers.id));

    const conditions = [];
    if (from) conditions.push(gte(payments.date, from as string));
    if (to) conditions.push(lte(payments.date, to as string));
    if (method) conditions.push(eq(payments.method, method as any));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(payments.createdAt)).all();

    // Calculate summary
    const totalAmount = results.reduce((sum, item) => sum + (item.payment.amount || 0), 0);

    // Group by method
    const byMethod = results.reduce((acc: any, item) => {
      const method = item.payment.method || 'unknown';
      if (!acc[method]) {
        acc[method] = { count: 0, total: 0 };
      }
      acc[method].count++;
      acc[method].total += item.payment.amount || 0;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        payments: results,
        summary: {
          count: results.length,
          totalAmount,
          byMethod,
        },
      },
    });
  } catch (error) {
    console.error('Payments report error:', error);
    res.status(500).json({ error: 'Failed to generate payments report' });
  }
});

// Customers Report
router.get('/customers', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    let query = db.select().from(customers);

    const conditions = [];
    if (from) conditions.push(gte(customers.createdAt, from as string));
    if (to) conditions.push(lte(customers.createdAt, to as string));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(customers.createdAt)).all();

    // Get bookings for each customer
    const customersWithBookings = await Promise.all(
      results.map(async (customer) => {
        const customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .all();

        const totalSpent = customerBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
        const totalPaid = customerBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);

        return {
          customer,
          bookingsCount: customerBookings.length,
          totalSpent,
          totalPaid,
          lastBookingDate: customerBookings[0]?.tripDate || null,
        };
      })
    );

    res.json({
      success: true,
      data: {
        customers: customersWithBookings,
        summary: {
          count: results.length,
          totalBookings: customersWithBookings.reduce((sum, c) => sum + c.bookingsCount, 0),
          totalRevenue: customersWithBookings.reduce((sum, c) => sum + c.totalSpent, 0),
        },
      },
    });
  } catch (error) {
    console.error('Customers report error:', error);
    res.status(500).json({ error: 'Failed to generate customers report' });
  }
});

// Revenue by Period Report
router.get('/revenue', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to, groupBy = 'month' } = req.query;

    let query = db.select().from(bookings);

    const conditions = [];
    if (from) conditions.push(gte(bookings.tripDate, from as string));
    if (to) conditions.push(lte(bookings.tripDate, to as string));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.all();

    // Group by period
    const revenueByPeriod: any = {};
    results.forEach((booking) => {
      const date = new Date(booking.tripDate);
      let key: string;

      if (groupBy === 'day') {
        key = booking.tripDate;
      } else if (groupBy === 'month') {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      } else if (groupBy === 'year') {
        key = String(date.getFullYear());
      } else {
        key = booking.tripDate;
      }

      if (!revenueByPeriod[key]) {
        revenueByPeriod[key] = {
          period: key,
          count: 0,
          totalRevenue: 0,
          totalPaid: 0,
          totalRemaining: 0,
        };
      }

      revenueByPeriod[key].count++;
      revenueByPeriod[key].totalRevenue += booking.totalPrice || 0;
      revenueByPeriod[key].totalPaid += booking.paidAmount || 0;
      revenueByPeriod[key].totalRemaining += booking.remainingAmount || 0;
    });

    const data = Object.values(revenueByPeriod).sort((a: any, b: any) =>
      a.period.localeCompare(b.period)
    );

    res.json({
      success: true,
      data: {
        periods: data,
        summary: {
          totalRevenue: results.reduce((sum, b) => sum + (b.totalPrice || 0), 0),
          totalPaid: results.reduce((sum, b) => sum + (b.paidAmount || 0), 0),
          totalRemaining: results.reduce((sum, b) => sum + (b.remainingAmount || 0), 0),
        },
      },
    });
  } catch (error) {
    console.error('Revenue report error:', error);
    res.status(500).json({ error: 'Failed to generate revenue report' });
  }
});

// Top Customers Report
router.get('/top-customers', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { limit = '10' } = req.query;

    const allCustomers = await db.select().from(customers).all();

    const customersWithStats = await Promise.all(
      allCustomers.map(async (customer) => {
        const customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .all();

        const totalSpent = customerBookings.reduce((sum, b) => sum + (b.totalPrice || 0), 0);
        const totalPaid = customerBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);

        return {
          customer,
          bookingsCount: customerBookings.length,
          totalSpent,
          totalPaid,
        };
      })
    );

    const topCustomers = customersWithStats
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, Number(limit));

    res.json({
      success: true,
      data: topCustomers,
    });
  } catch (error) {
    console.error('Top customers report error:', error);
    res.status(500).json({ error: 'Failed to generate top customers report' });
  }
});

// Destination Statistics
router.get('/destinations', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    let query = db.select().from(bookings);

    const conditions = [];
    if (from) conditions.push(gte(bookings.tripDate, from as string));
    if (to) conditions.push(lte(bookings.tripDate, to as string));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.all();

    // Group by location
    const byDestination: any = {};
    results.forEach((booking) => {
      const dest = booking.location || 'Unknown';
      if (!byDestination[dest]) {
        byDestination[dest] = {
          location: dest,
          count: 0,
          totalRevenue: 0,
          avgPrice: 0,
        };
      }
      byDestination[dest].count++;
      byDestination[dest].totalRevenue += booking.totalPrice || 0;
    });

    // Calculate average
    Object.values(byDestination).forEach((dest: any) => {
      dest.avgPrice = dest.totalRevenue / dest.count;
    });

    const data = Object.values(byDestination).sort((a: any, b: any) => b.count - a.count);

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Destinations report error:', error);
    res.status(500).json({ error: 'Failed to generate destinations report' });
  }
});

export default router;


