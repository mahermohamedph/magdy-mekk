import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { bookings, customers, packages as packagesSchema, notifications, payments, expenses, partners } from '../db/schema/index.js';
import { eq, gte, sql, and } from 'drizzle-orm';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import dayjs from 'dayjs';

const router = Router();

// Get dashboard stats
router.get('/stats', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = dayjs().format('YYYY-MM-DD');

    // Today's bookings (using DATE() to match date only, not time)
    const todayBookings = await db.select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(sql`DATE(${bookings.createdAt}) = ${today}`)
      .get();

    // Total bookings (all time - fallback if today is 0)
    const totalBookings = await db.select({ count: sql<number>`count(*)` })
      .from(bookings)
      .get();

    // Today's revenue (using DATE() to match date only)
    const todayRevenue = await db.select({ total: sql<number>`COALESCE(SUM(${bookings.totalPrice}), 0)` })
      .from(bookings)
      .where(sql`DATE(${bookings.createdAt}) = ${today}`)
      .get();

    // Total revenue (all time - fallback if today is 0)
    const totalRevenue = await db.select({ total: sql<number>`COALESCE(SUM(${bookings.paidAmount}), 0)` })
      .from(bookings)
      .get();

    // Pending payments
    const pendingPayments = await db.select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(sql`${bookings.remainingAmount} > 0`)
      .get();

    // Upcoming trips (next 7 days)
    const nextWeek = dayjs().add(7, 'days').format('YYYY-MM-DD');
    const upcomingTrips = await db.select({ count: sql<number>`count(*)` })
      .from(bookings)
      .where(
        and(
          gte(bookings.tripDate, today),
          sql`${bookings.tripDate} <= ${nextWeek}`,
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .get();

    // Total customers
    const totalCustomers = await db.select({ count: sql<number>`count(*)` })
      .from(customers)
      .get();

    // Active packages
    const activePackages = await db.select({ count: sql<number>`count(*)` })
      .from(packagesSchema)
      .where(eq(packagesSchema.isActive, true))
      .get();

    // Unread notifications
    const unreadNotifications = await db.select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(
        and(
          eq(notifications.read, false),
          eq(notifications.userId, req.user!.id)
        )
      )
      .get();

    // Active partners (new)
    const activePartners = await db.select({ count: sql<number>`count(*)` })
      .from(partners)
      .get();

    // Destinations count (unique locations in packages)
    let destinations = { count: 0 };
    try {
      const allPackages = await db.select()
        .from(packagesSchema)
        .where(eq(packagesSchema.isActive, true))
        .all();
      const uniqueDestinations = new Set(allPackages.map(p => p.city).filter(Boolean));
      destinations = { count: uniqueDestinations.size };
    } catch (error) {
      console.error('Destinations count error:', error);
    }

    res.json({
      success: true,
      data: {
        todayBookings: todayBookings?.count || totalBookings?.count || 0,
        todayRevenue: todayRevenue?.total || totalRevenue?.total || 0,
        totalBookings: totalBookings?.count || 0,
        totalRevenue: totalRevenue?.total || 0,
        pendingPayments: pendingPayments?.count || 0,
        upcomingTrips: upcomingTrips?.count || 0,
        totalCustomers: totalCustomers?.count || 0,
        activePackages: activePackages?.count || 0,
        activePartners: activePartners?.count || 0,
        destinations: destinations?.count || 0,
        unreadNotifications: unreadNotifications?.count || 0,
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to get dashboard stats' });
  }
});

// Get dashboard alerts
router.get('/alerts', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = dayjs().format('YYYY-MM-DD');
    const alerts: any[] = [];

    // Check overdue payments
    const overdueBookings = await db.select()
      .from(bookings)
      .where(
        and(
          sql`${bookings.tripDate} < ${today}`,
          sql`${bookings.remainingAmount} > 0`,
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .all();

    if (overdueBookings.length > 0) {
      alerts.push({
        type: 'danger',
        message: `لديك ${overdueBookings.length} حجز بمدفوعات متأخرة`,
        count: overdueBookings.length,
        action: '/bookings?status=overdue',
      });
    }

    // Check upcoming trips without full payment
    const upcomingWithPending = await db.select()
      .from(bookings)
      .where(
        and(
          sql`${bookings.tripDate} >= ${today}`,
          sql`${bookings.tripDate} <= ${dayjs().add(3, 'days').format('YYYY-MM-DD')}`,
          sql`${bookings.remainingAmount} > 0`,
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .all();

    if (upcomingWithPending.length > 0) {
      alerts.push({
        type: 'warning',
        message: `${upcomingWithPending.length} رحلة قادمة خلال 3 أيام بمدفوعات معلقة`,
        count: upcomingWithPending.length,
        action: '/bookings?upcoming=true',
      });
    }

    // Check trips today
    const tripsToday = await db.select()
      .from(bookings)
      .where(
        and(
          eq(bookings.tripDate, today),
          sql`${bookings.status} != 'cancelled'`
        )
      )
      .all();

    if (tripsToday.length > 0) {
      alerts.push({
        type: 'info',
        message: `لديك ${tripsToday.length} رحلة اليوم`,
        count: tripsToday.length,
        action: '/upcoming-trips',
      });
    }

    res.json({
      success: true,
      data: alerts,
    });
  } catch (error) {
    console.error('Get dashboard alerts error:', error);
    res.status(500).json({ error: 'Failed to get dashboard alerts' });
  }
});

// Get revenue report
router.get('/revenue', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { fromDate = '', toDate = '' } = req.query;

    const from = fromDate || dayjs().startOf('month').format('YYYY-MM-DD');
    const to = toDate || dayjs().endOf('month').format('YYYY-MM-DD');

    const revenue = await db.select({
      totalRevenue: sql<number>`COALESCE(SUM(${bookings.totalPrice}), 0)`,
      totalPaid: sql<number>`COALESCE(SUM(${bookings.paidAmount}), 0)`,
      totalRemaining: sql<number>`COALESCE(SUM(${bookings.remainingAmount}), 0)`,
    })
    .from(bookings)
    .where(
      and(
        gte(bookings.tripDate, from as string),
        sql`${bookings.tripDate} <= ${to}`
      )
    )
    .get();

    const expensesTotal = await db.select({
      total: sql<number>`COALESCE(SUM(${expenses.amount}), 0)`,
    })
    .from(expenses)
    .where(
      and(
        gte(expenses.date, from as string),
        sql`${expenses.date} <= ${to}`
      )
    )
    .get();

    const netProfit = (revenue?.totalPaid || 0) - (expensesTotal?.total || 0);

    res.json({
      success: true,
      data: {
        totalRevenue: revenue?.totalRevenue || 0,
        totalPaid: revenue?.totalPaid || 0,
        totalRemaining: revenue?.totalRemaining || 0,
        totalExpenses: expensesTotal?.total || 0,
        netProfit,
        period: { from, to },
      },
    });
  } catch (error) {
    console.error('Get revenue report error:', error);
    res.status(500).json({ error: 'Failed to get revenue report' });
  }
});

export default router;


