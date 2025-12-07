import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { customers } from '../db/schema/index.js';
import { eq, like, desc, sql } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { generateCustomerCode } from '../utils/code-generator.js';

const router = Router();

// Get all customers
router.get('/', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { page = '1', pageSize = '20', search = '' } = req.query;

    const pageNum = parseInt(page as string);
    const pageSizeNum = parseInt(pageSize as string);
    const offset = (pageNum - 1) * pageSizeNum;

    let query = db.select().from(customers);

    if (search) {
      query = query.where(
        sql`${customers.name} LIKE ${`%${search}%`} OR ${customers.phone1} LIKE ${`%${search}%`} OR ${customers.customerCode} LIKE ${`%${search}%`}`
      ) as any;
    }

    const results = await query
      .orderBy(desc(customers.createdAt))
      .limit(pageSizeNum)
      .offset(offset)
      .all();

    const countResult = await db.select({ count: sql<number>`count(*)` }).from(customers).get();

    res.json({
      success: true,
      data: results,
      pagination: {
        page: pageNum,
        pageSize: pageSizeNum,
        total: countResult?.count || 0,
        totalPages: Math.ceil((countResult?.count || 0) / pageSizeNum),
      },
    });
  } catch (error) {
    console.error('Get customers error:', error);
    res.status(500).json({ error: 'Failed to get customers' });
  }
});

// Get customer by ID
router.get('/:id', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const customer = await db.select().from(customers).where(eq(customers.id, parseInt(id))).get();

    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }

    res.json({ success: true, data: customer });
  } catch (error) {
    console.error('Get customer error:', error);
    res.status(500).json({ error: 'Failed to get customer' });
  }
});

// Create customer
router.post('/', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, phone1, phone2, email, address, notes } = req.body;

    const customerCode = generateCustomerCode();

    const newCustomer = await db.insert(customers).values({
      customerCode,
      name,
      phone1,
      phone2,
      email,
      address,
      notes,
    }).returning();

    res.status(201).json({ success: true, data: newCustomer[0] });
  } catch (error) {
    console.error('Create customer error:', error);
    res.status(500).json({ error: 'Failed to create customer' });
  }
});

// Update customer
router.put('/:id', authenticate, authorize('customers', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, phone1, phone2, email, address, notes } = req.body;

    const updated = await db.update(customers)
      .set({ name, phone1, phone2, email, address, notes, updatedAt: new Date().toISOString() })
      .where(eq(customers.id, parseInt(id)))
      .returning();

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update customer error:', error);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

// Delete customer
router.delete('/:id', authenticate, authorize('customers', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await db.delete(customers).where(eq(customers.id, parseInt(id)));
    res.json({ success: true, message: 'Customer deleted' });
  } catch (error) {
    console.error('Delete customer error:', error);
    res.status(500).json({ error: 'Failed to delete customer' });
  }
});

// Get customer booking history (bus seats and transport)
router.get('/:id/booking-history', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const customerId = parseInt(id);

    // Get bus seat reservations
    const { busSeatReservations } = await import('../db/schema/bus-seats.js');
    const { busTrips } = await import('../db/schema/buses.js');
    const { buses } = await import('../db/schema/buses.js');

    const seatReservations = await db
      .select({
        id: busSeatReservations.id,
        seatNumber: busSeatReservations.seatNumber,
        busTripId: busSeatReservations.busTripId,
        pricePerSeat: busSeatReservations.pricePerSeat,
        status: busSeatReservations.status,
        createdAt: busSeatReservations.createdAt,
        trip: busTrips,
        bus: buses,
      })
      .from(busSeatReservations)
      .leftJoin(busTrips, eq(busSeatReservations.busTripId, busTrips.id))
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .where(eq(busSeatReservations.customerId, customerId))
      .orderBy(desc(busSeatReservations.createdAt))
      .all();

    // Get regular bookings with transport
    const { bookings } = await import('../db/schema/index.js');
    const regularBookings = await db
      .select({
        id: bookings.id,
        bookingCode: bookings.bookingCode,
        tripDate: bookings.tripDate,
        location: bookings.location,
        busTripId: bookings.busTripId,
        baseBusSeats: bookings.baseBusSeats,
        extraBusSeats: bookings.extraBusSeats,
        createdAt: bookings.createdAt,
        trip: busTrips,
        bus: buses,
      })
      .from(bookings)
      .leftJoin(busTrips, eq(bookings.busTripId, busTrips.id))
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .where(eq(bookings.customerId, customerId))
      .orderBy(desc(bookings.createdAt))
      .all();

    res.json({
      success: true,
      data: {
        seatReservations: seatReservations.map(r => ({
          id: r.id,
          seatNumber: r.seatNumber,
          pricePerSeat: r.pricePerSeat,
          status: r.status,
          tripDate: r.trip?.tripDate,
          routeFrom: r.trip?.routeFrom,
          routeTo: r.trip?.routeTo,
          busName: r.bus?.name,
          busCode: r.bus?.busCode,
          createdAt: r.createdAt,
        })),
        regularBookings: regularBookings.map(b => ({
          id: b.id,
          bookingCode: b.bookingCode,
          tripDate: b.tripDate,
          location: b.location,
          busSeats: (b.baseBusSeats || 0) + (b.extraBusSeats || 0),
          tripDate_transport: b.trip?.tripDate,
          routeFrom: b.trip?.routeFrom,
          routeTo: b.trip?.routeTo,
          busName: b.bus?.name,
          busCode: b.bus?.busCode,
          createdAt: b.createdAt,
        })),
      },
    });
  } catch (error) {
    console.error('Get customer booking history error:', error);
    res.status(500).json({ error: 'Failed to get customer booking history' });
  }
});

export default router;



