import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { users, bookings, customers, partners, buses, busTrips, payments } from '../db/schema/index.js';
import { eq, sql, and, gte, lte } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';

const router = Router();

// Get employees stats
router.get('/employees-stats', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Get total employees
    const totalEmployees = await db.select({
      count: sql<number>`count(*)`
    })
    .from(users)
    .where(eq(users.isActive, true))
    .get();

    // Get employees by role
    const employeesByRole = await db.select({
      roleId: users.roleId,
      count: sql<number>`count(*)`
    })
    .from(users)
    .where(eq(users.isActive, true))
    .groupBy(users.roleId)
    .all();

    res.json({
      success: true,
      data: {
        total: totalEmployees?.count || 0,
        byRole: employeesByRole,
        active: totalEmployees?.count || 0,
        inactive: 0
      }
    });
  } catch (error) {
    console.error('Get employees stats error:', error);
    res.status(500).json({ error: 'Failed to get employees stats' });
  }
});

// Get general dashboard stats
router.get('/dashboard', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    // Get bookings stats
    const totalBookings = await db.select({
      count: sql<number>`count(*)`,
      totalAmount: sql<number>`sum(total_amount)`
    })
    .from(bookings)
    .where(gte(bookings.createdAt, thirtyDaysAgo))
    .get();

    // Get customers stats
    const totalCustomers = await db.select({
      count: sql<number>`count(*)`
    })
    .from(customers)
    .get();

    // Get partners stats
    const totalPartners = await db.select({
      count: sql<number>`count(*)`
    })
    .from(partners)
    .get();

    // Get buses stats
    const totalBuses = await db.select({
      count: sql<number>`count(*)`
    })
    .from(buses)
    .get();

    // Get today's trips
    const todayTrips = await db.select({
      count: sql<number>`count(*)`
    })
    .from(busTrips)
    .where(eq(busTrips.tripDate, today))
    .get();

    // Get payments stats
    const paymentsStats = await db.select({
      totalReceived: sql<number>`sum(case when type = 'payment' then amount else 0 end)`,
      totalRefunded: sql<number>`sum(case when type = 'refund' then amount else 0 end)`
    })
    .from(payments)
    .where(gte(payments.createdAt, thirtyDaysAgo))
    .get();

    res.json({
      success: true,
      data: {
        bookings: {
          total: totalBookings?.count || 0,
          totalAmount: totalBookings?.totalAmount || 0
        },
        customers: {
          total: totalCustomers?.count || 0
        },
        partners: {
          total: totalPartners?.count || 0
        },
        buses: {
          total: totalBuses?.count || 0,
          todayTrips: todayTrips?.count || 0
        },
        payments: {
          received: paymentsStats?.totalReceived || 0,
          refunded: paymentsStats?.totalRefunded || 0,
          net: (paymentsStats?.totalReceived || 0) - (paymentsStats?.totalRefunded || 0)
        }
      }
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to get dashboard stats' });
  }
});

export default router;
