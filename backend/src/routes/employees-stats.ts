import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { leads, leadActivities, bookings, users, roles, customers, hotels } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, desc, sql, gte } from 'drizzle-orm';
import dayjs from 'dayjs';

const router = Router();

// Get all employees stats
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {

    // Get all employees
    const employees = await db
      .select({
        user: users,
        role: roles,
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.isActive, true))
      .all();

    const employeesStats = await Promise.all(
      employees.map(async ({ user, role }) => {
        // Count assigned leads
        const assignedLeadsCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(leads)
          .where(eq(leads.assignedTo, user.id))
          .get();

        // Count contacted leads (ANY meaningful activity)
        // SMART: Count unique leads that employee interacted with
        // Excludes system activities like 'assignment' and 'status_change'
        const contactedLeadsCount = await db
          .select({ count: sql<number>`count(DISTINCT ${leadActivities.leadId})` })
          .from(leadActivities)
          .where(
            and(
              eq(leadActivities.userId, user.id),
              sql`${leadActivities.type} IN ('call', 'meeting', 'whatsapp', 'email', 'note', 'follow_up')`
            )
          )
          .get();

        // Count converted leads (by WHO converted them, not who they're assigned to)
        const convertedLeadsCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(leads)
          .where(
            and(
              eq(leads.convertedBy, user.id),
              eq(leads.status, 'converted')
            )
          )
          .get();

        // Count bookings created by this user
        const bookingsCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(bookings)
          .where(eq(bookings.employeeId, user.id))
          .get();

        // Total revenue from bookings
        const totalRevenue = await db
          .select({ total: sql<number>`COALESCE(SUM(${bookings.totalPrice}), 0)` })
          .from(bookings)
          .where(eq(bookings.employeeId, user.id))
          .get();

        // This month stats
        const thisMonthStart = dayjs().startOf('month').format('YYYY-MM-DD');

        const thisMonthBookings = await db
          .select({ count: sql<number>`count(*)` })
          .from(bookings)
          .where(
            and(
              eq(bookings.employeeId, user.id),
              gte(bookings.createdAt, thisMonthStart)
            )
          )
          .get();

        const thisMonthRevenue = await db
          .select({ total: sql<number>`COALESCE(SUM(${bookings.totalPrice}), 0)` })
          .from(bookings)
          .where(
            and(
              eq(bookings.employeeId, user.id),
              gte(bookings.createdAt, thisMonthStart)
            )
          )
          .get();

        const thisMonthConverted = await db
          .select({ count: sql<number>`count(*)` })
          .from(leads)
          .where(
            and(
              eq(leads.convertedBy, user.id),
              eq(leads.status, 'converted'),
              sql`${leads.convertedAt} >= ${thisMonthStart}`
            )
          )
          .get();

        // Calculate conversion rate (converted by him / contacted by him)
        // This is more accurate than assigned, since a lead might be reassigned
        const conversionRate =
          contactedLeadsCount?.count && contactedLeadsCount.count > 0
            ? ((convertedLeadsCount?.count || 0) / contactedLeadsCount.count) * 100
            : 0;

        return {
          employeeId: user.id,
          employeeName: user.name,
          employeeEmail: user.email,
          role: role?.name || 'N/A',
          stats: {
            leadsAssigned: assignedLeadsCount?.count || 0,
            leadsContacted: contactedLeadsCount?.count || 0,
            leadsConverted: convertedLeadsCount?.count || 0,
            conversionRate: Math.round(conversionRate * 10) / 10,
            bookingsCreated: bookingsCount?.count || 0,
            totalRevenue: totalRevenue?.total || 0,
            thisMonth: {
              bookings: thisMonthBookings?.count || 0,
              revenue: thisMonthRevenue?.total || 0,
              converted: thisMonthConverted?.count || 0,
            },
          },
        };
      })
    );

    // Sort by total revenue descending
    employeesStats.sort((a, b) => b.stats.totalRevenue - a.stats.totalRevenue);

    res.json({ success: true, data: employeesStats });
  } catch (error: any) {
    console.error('Get employees stats error:', error);
    console.error('Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Failed to get employees stats', details: error.message });
  }
});

// Get top performing employee this month
router.get('/top-performer', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const thisMonthStart = dayjs().startOf('month').format('YYYY-MM-DD');

    // Get all employees with their this-month stats
    const employees = await db
      .select({
        id: users.id,
        name: users.name,
      })
      .from(users)
      .where(eq(users.isActive, true))
      .all();

    let topEmployee = null;
    let maxScore = 0;

    for (const employee of employees) {
      // Count this month's bookings
      const monthBookings = await db
        .select({ count: sql<number>`count(*)` })
        .from(bookings)
        .where(
          and(
            eq(bookings.employeeId, employee.id),
            gte(bookings.createdAt, thisMonthStart)
          )
        )
        .get();

      // Sum this month's revenue
      const monthRevenue = await db
        .select({ total: sql<number>`COALESCE(SUM(${bookings.totalPrice}), 0)` })
        .from(bookings)
        .where(
          and(
            eq(bookings.employeeId, employee.id),
            gte(bookings.createdAt, thisMonthStart)
          )
        )
        .get();

      const bookingsCount = monthBookings?.count || 0;
      const totalRevenue = monthRevenue?.total || 0;

      // Score = bookings count * 1000 + revenue (weighted)
      const score = bookingsCount * 1000 + totalRevenue;

      if (score > maxScore && bookingsCount > 0) {
        maxScore = score;
        topEmployee = {
          id: employee.id,
          name: employee.name,
          bookingsCount,
          totalRevenue,
        };
      }
    }

    if (!topEmployee) {
      res.json({ success: true, data: null });
      return;
    }

    res.json({ success: true, data: topEmployee });
  } catch (error: any) {
    console.error('Get top performer error:', error);
    res.status(500).json({ error: 'Failed to get top performer' });
  }
});

// Get single employee stats
router.get('/:id', authenticate, authorize('users', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if user is admin or requesting their own stats
    const userRole = await db
      .select({ role: roles })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, req.user!.id))
      .get();

    if (
      userRole?.role?.name !== 'Admin' &&
      userRole?.role?.name !== 'Manager' &&
      req.user!.id !== Number(id)
    ) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const user = await db.select().from(users).where(eq(users.id, Number(id))).get();

    if (!user) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    // Get detailed activities timeline with creator info
    const activities = await db
      .select({
        activity: leadActivities,
        lead: leads,
        creator: users,
      })
      .from(leadActivities)
      .leftJoin(leads, eq(leadActivities.leadId, leads.id))
      .leftJoin(users, eq(leadActivities.userId, users.id))
      .where(eq(leadActivities.userId, Number(id)))
      .orderBy(desc(leadActivities.createdAt))
      .limit(50)
      .all();

    // Get recent bookings with customer and hotel info
    const bookingsData = await db
      .select({
        booking: bookings,
        customer: customers,
        hotel: hotels,
      })
      .from(bookings)
      .leftJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(hotels, eq(bookings.hotelId, hotels.id))
      .where(eq(bookings.employeeId, Number(id)))
      .orderBy(desc(bookings.createdAt))
      .limit(10)
      .all();

    // Transform to flat structure
    const recentBookings = bookingsData.map(item => ({
      id: item.booking.id,
      bookingCode: item.booking.bookingCode,
      status: item.booking.status,
      totalAmount: item.booking.totalPrice || 0,
      tripDate: item.booking.tripDate,
      location: item.booking.location,
      createdAt: item.booking.createdAt,
      customerName: item.customer?.name || 'غير محدد',
      destination: item.hotel?.name || 'غير محدد',
      departureDate: item.booking.tripDate,
    }));

    res.json({
      success: true,
      data: {
        employee: user,
        activities,
        recentBookings,
      },
    });
  } catch (error) {
    console.error('Get employee stats error:', error);
    res.status(500).json({ error: 'Failed to get employee stats' });
  }
});

export default router;


