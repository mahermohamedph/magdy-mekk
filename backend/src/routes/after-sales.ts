import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { customers } from '../db/schema/customers.js';
import { bookings } from '../db/schema/bookings.js';
import { eq, desc, and, or, like } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get customers with their issues and bookings
router.get(
  '/customers',
  authenticate,
  authorize('customers', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { status } = req.query;

      // Get all customers
      let customersQuery = db.select().from(customers);

      const allCustomers = await customersQuery.orderBy(desc(customers.createdAt)).all();

      // For each customer, get their bookings and issues
      const customersWithData = await Promise.all(
        allCustomers.map(async (customer) => {
      // Get bookings
      let customerBookings: any[] = [];
      try {
        customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .orderBy(desc(bookings.createdAt))
          .all();
      } catch (error: any) {
        console.error('Error fetching bookings for customer:', customer.id, error.message);
        customerBookings = [];
      }

          // Get issues (we'll create this table later, for now return empty array)
          const issues: any[] = [];

          // Filter issues by status if provided
          let filteredIssues = issues;
          if (status && status !== 'all') {
            filteredIssues = issues.filter((issue) => issue.status === status);
          }

          return {
            ...customer,
            bookings: customerBookings,
            issues: filteredIssues,
            totalBookings: customerBookings.length,
            openIssues: filteredIssues.filter((i) => i.status === 'open').length,
          };
        })
      );

      // Filter customers that have issues matching the status filter
      let filteredCustomers = customersWithData;
      if (status && status !== 'all') {
        filteredCustomers = customersWithData.filter((c) => c.issues.length > 0);
      }

      res.json({
        success: true,
        data: filteredCustomers,
      });
    } catch (error: any) {
      console.error('Get after-sales customers error:', error);
      res.status(500).json({ error: 'فشل جلب البيانات' });
    }
  }
);

// Get customer details (bookings, issues, hotels)
router.get(
  '/customers/:id/details',
  authenticate,
  authorize('customers', 'view'),
  async (req: AuthRequest, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      // Get customer
      const customer = await db
        .select()
        .from(customers)
        .where(eq(customers.id, parseInt(id)))
        .get();

      if (!customer) {
        res.status(404).json({ error: 'العميل غير موجود' });
        return;
      }

      // Get bookings
      let customerBookings: any[] = [];
      try {
        customerBookings = await db
          .select()
          .from(bookings)
          .where(eq(bookings.customerId, customer.id))
          .orderBy(desc(bookings.createdAt))
          .all();
      } catch (error: any) {
        console.error('Error fetching bookings for customer:', customer.id, error.message);
        customerBookings = [];
      }

      // Format bookings
      const formattedBookings = customerBookings.map((booking: any) => ({
        id: booking.id,
        type: booking.bookingType || 'hotel',
        details: booking.destination || booking.packageName || 'حجز',
        date: booking.travelDate || booking.createdAt,
        amount: booking.totalAmount || 0,
        status: booking.status || 'confirmed',
        hotelName: booking.hotelName || null,
      }));

      // Calculate total spent
      const totalSpent = customerBookings.reduce(
        (sum: number, b: any) => sum + (b.totalAmount || 0),
        0
      );

      // Get issues (empty for now - will be implemented later)
      const issues: any[] = [];

      // Get hotels from bookings
      const hotels = customerBookings
        .filter((b: any) => b.hotelName)
        .map((b: any) => ({
          id: b.id,
          name: b.hotelName,
          city: b.destination,
          checkIn: b.travelDate,
          checkOut: b.returnDate,
          roomType: b.roomType,
        }));

      res.json({
        success: true,
        data: {
          customer,
          bookings: formattedBookings,
          issues,
          hotels,
          totalBookings: customerBookings.length,
          totalSpent,
          openIssues: issues.filter((i: any) => i.status === 'open'),
          resolvedIssues: issues.filter((i: any) => i.status === 'resolved'),
        },
      });
    } catch (error: any) {
      console.error('Get customer details error:', error);
      res.status(500).json({ error: 'فشل جلب البيانات' });
    }
  }
);

export default router;

