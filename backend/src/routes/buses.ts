import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { buses, busTrips, bookings } from '../db/schema/index.js';
import { busSeatReservations } from '../db/schema/bus-seats.js';
import { busTypes, busLayoutConfigs, busSeatDetails } from '../db/schema/bus-types.js';
import { customers } from '../db/schema/index.js';
import { eq, desc, gte, and, sql, isNull } from 'drizzle-orm';
import { busPartners, busPartnerTransactions } from '../db/schema/bus-financials.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get all buses
router.get('/', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const results = await db.select({
      id: buses.id,
      busCode: buses.busCode,
      name: buses.name,
      plateNo: buses.plateNo,
      capacity: buses.capacity,
      defaultPricePerSeat: buses.defaultPricePerSeat,
      defaultCostPerSeat: buses.defaultCostPerSeat,
      ownerPartnerId: buses.ownerPartnerId,
      partnerName: busPartners.name,
      notes: buses.notes,
      createdAt: buses.createdAt,
    })
      .from(buses)
      .leftJoin(busPartners, eq(buses.ownerPartnerId, busPartners.id))
      .orderBy(desc(buses.createdAt))
      .all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get buses error:', error);
    res.status(500).json({ error: 'Failed to get buses' });
  }
});

// Create bus
router.post('/', authenticate, authorize('buses', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, plateNo, capacity, defaultPricePerSeat, defaultCostPerSeat, ownerPartnerId, notes } = req.body;

    const count = await db.select().from(buses).all();
    const busCode = `BUS-${(count.length + 1).toString().padStart(3, '0')}`;

    const newBus = await db.insert(buses).values({
      busCode,
      name,
      plateNo,
      capacity,
      defaultPricePerSeat,
      defaultCostPerSeat: defaultCostPerSeat || 0,
      ownerPartnerId,
      notes,
    }).returning();

    res.status(201).json({ success: true, data: newBus[0] });
  } catch (error) {
    console.error('Create bus error:', error);
    res.status(500).json({ error: 'Failed to create bus' });
  }
});

// Update bus
router.put('/:id', authenticate, authorize('buses', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, plateNo, capacity, defaultPricePerSeat, defaultCostPerSeat, ownerPartnerId, notes } = req.body;

    const updated = await db.update(buses)
      .set({
        name,
        plateNo,
        capacity,
        defaultPricePerSeat,
        defaultCostPerSeat: defaultCostPerSeat || 0,
        ownerPartnerId,
        notes
      })
      .where(eq(buses.id, parseInt(id)))
      .returning();

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update bus error:', error);
    res.status(500).json({ error: 'Failed to update bus' });
  }
});

// Delete bus
router.delete('/:id', authenticate, authorize('buses', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await db.delete(buses).where(eq(buses.id, parseInt(id)));
    res.json({ success: true, message: 'Bus deleted' });
  } catch (error) {
    console.error('Delete bus error:', error);
    res.status(500).json({ error: 'Failed to delete bus' });
  }
});

// Get all bus trips
router.get('/trips', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { upcoming = '', date = '' } = req.query;

    // Try with busPartners join, but handle gracefully if it fails
    let query;
    try {
      query = db.select({
        trip: busTrips,
        bus: buses,
        partnerName: busPartners.name,
      })
        .from(busTrips)
        .leftJoin(buses, eq(busTrips.busId, buses.id))
        .leftJoin(busPartners, eq(buses.ownerPartnerId, busPartners.id));
    } catch (err: any) {
      // If busPartners table doesn't exist, query without it
      console.log('⚠️ busPartners join failed, querying without it:', err.message);
      query = db.select({
        trip: busTrips,
        bus: buses,
        partnerName: sql<string | null>`NULL`.as('partnerName'),
      })
        .from(busTrips)
        .leftJoin(buses, eq(busTrips.busId, buses.id));
    }

    // Build where conditions
    const conditions = [];

    // Filter by specific date if provided
    if (date) {
      conditions.push(eq(busTrips.tripDate, date as string));
    } else if (upcoming === 'true') {
      // Filter by upcoming trips (from today onwards)
      const today = new Date().toISOString().split('T')[0];
      conditions.push(gte(busTrips.tripDate, today));
    }

    // Apply where conditions if any
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(busTrips.tripDate).all();

    console.log(`✅ Fetched ${results.length} bus trips${date ? ` for date ${date}` : upcoming === 'true' ? ' (upcoming)' : ''}`);

    res.json({ success: true, data: results });
  } catch (error: any) {
    console.error('Get bus trips error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
    });
    res.status(500).json({ 
      error: 'Failed to get bus trips',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// Create bus trip
router.post('/trips', authenticate, authorize('buses', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { busId, routeFrom, routeTo, tripDate, departureTime, arrivalTime, notes } = req.body;

    const newTrip = await db.insert(busTrips).values({
      busId,
      routeFrom,
      routeTo,
      tripDate,
      departureTime,
      arrivalTime,
      notes,
    }).returning();

    res.status(201).json({ success: true, data: newTrip[0] });
  } catch (error) {
    console.error('Create bus trip error:', error);
    res.status(500).json({ error: 'Failed to create bus trip' });
  }
});

// Get reserved seats for a trip
router.get('/trips/:tripId/seats', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tripId } = req.params;

    if (!tripId || isNaN(parseInt(tripId))) {
      res.status(400).json({ error: 'Invalid trip ID' });
      return;
    }

    const reservations = await db.select({
      id: busSeatReservations.id,
      seatNumber: busSeatReservations.seatNumber,
      customerId: busSeatReservations.customerId,
      customerName: customers.name,
      status: busSeatReservations.status,
      bookingType: busSeatReservations.bookingType,
      partnerId: busSeatReservations.partnerId,
      pricePerSeat: busSeatReservations.pricePerSeat,
      costPrice: busSeatReservations.costPrice,
      createdAt: busSeatReservations.createdAt,
    })
      .from(busSeatReservations)
      .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
      .where(and(
        eq(busSeatReservations.busTripId, parseInt(tripId)),
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    res.json({ success: true, data: reservations });
  } catch (error: any) {
    console.error('Get reserved seats error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
      tripId: req.params.tripId,
    });
    res.status(500).json({ 
      error: 'Failed to get reserved seats',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
});

// Get all seat reservations with full trip details (for customer bookings page)
router.get('/reservations/all', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type } = req.query; // 'internal' | 'external' | 'all'

    // Try to import B2B schemas dynamically
    let b2bTransportBookings: any = null;
    let companies: any = null;
    try {
      const b2bModule = await import('../db/schema/b2b-bookings.js');
      b2bTransportBookings = b2bModule.b2bTransportBookings;
      const companiesModule = await import('../db/schema/companies.js');
      companies = companiesModule.companies;
    } catch (importError) {
      console.warn('⚠️ B2B schemas not available:', importError);
    }

    let query = db.select({
      id: busSeatReservations.id,
      seatNumber: busSeatReservations.seatNumber,
      customerId: busSeatReservations.customerId,
      customerName: customers.name,
      customerPhone: customers.phone1,
      status: busSeatReservations.status,
      bookingType: busSeatReservations.bookingType,
      partnerId: busSeatReservations.partnerId,
      pricePerSeat: busSeatReservations.pricePerSeat,
      costPrice: busSeatReservations.costPrice,
      createdAt: busSeatReservations.createdAt,
      trip: busTrips,
      bus: buses,
      partnerName: busPartners.name,
    })
      .from(busSeatReservations)
      .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
      .leftJoin(busTrips, eq(busSeatReservations.busTripId, busTrips.id))
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .leftJoin(busPartners, eq(busSeatReservations.partnerId, busPartners.id));

    // Build where conditions
    const conditions = [eq(busSeatReservations.status, 'confirmed')];
    
    // Filter by type if specified
    if (type === 'internal') {
      conditions.push(eq(busSeatReservations.bookingType, 'internal'));
    } else if (type === 'external') {
      conditions.push(eq(busSeatReservations.bookingType, 'external_bus'));
    }

    query = query.where(and(...conditions)) as any;

    const reservations = await query.orderBy(desc(busSeatReservations.createdAt)).all();

    // Fetch B2B bookings for seats with customerId = 0
    const b2bBookingsMap = new Map<string, any>();
    if (b2bTransportBookings && companies) {
      try {
        const b2bSeatNumbers = reservations
          .filter(r => r.customerId === 0)
          .map(r => r.seatNumber);

        if (b2bSeatNumbers.length > 0) {
          const b2bBookings = await db
            .select({
              b2b: b2bTransportBookings,
              company: companies,
            })
            .from(b2bTransportBookings)
            .leftJoin(companies, eq(b2bTransportBookings.companyId, companies.id))
            .all();

          // Map B2B bookings by seat number
          b2bBookings.forEach((row: any) => {
            const b2b = row.b2b;
            let seatNumbers: string[] = [];
            
            // Parse seatNumbers JSON if exists
            if (b2b.seatNumbers) {
              try {
                const parsed = JSON.parse(b2b.seatNumbers);
                seatNumbers = Array.isArray(parsed) ? parsed.map((s: any) => String(s)) : [String(b2b.seatNumber)];
              } catch (e) {
                seatNumbers = b2b.seatNumber ? [String(b2b.seatNumber)] : [];
              }
            } else {
              seatNumbers = b2b.seatNumber ? [String(b2b.seatNumber)] : [];
            }

            // Map each seat to this B2B booking
            seatNumbers.forEach((seat: string) => {
              if (seat) {
                b2bBookingsMap.set(String(seat), {
                  ...b2b,
                  company: row.company,
                  passengers: b2b.passengers ? (() => {
                    try {
                      return JSON.parse(b2b.passengers);
                    } catch {
                      return null;
                    }
                  })() : null,
                });
              }
            });
          });
        }
      } catch (b2bError: any) {
        console.error('⚠️ Error fetching B2B bookings:', b2bError);
      }
    }

    res.json({
      success: true,
      data: reservations.map(r => {
        const b2bBooking = b2bBookingsMap.get(String(r.seatNumber));
        const isB2B = r.customerId === 0 && b2bBooking;
        
        return {
          id: r.id,
          seatNumber: r.seatNumber,
          customerId: r.customerId,
          customerName: isB2B ? b2bBooking.customerName : (r.customerName || null),
          customerPhone: isB2B ? b2bBooking.customerPhone : (r.customerPhone || null),
          status: r.status,
          bookingType: r.bookingType,
          isInternal: r.bookingType === 'internal',
          isExternal: r.bookingType === 'external_bus' || r.bookingType === 'agent_booking',
          partnerId: r.partnerId,
          partnerName: r.partnerName || (isB2B && b2bBooking.company ? b2bBooking.company.name : null),
          companyId: isB2B ? b2bBooking.companyId : null,
          companyName: isB2B && b2bBooking.company ? b2bBooking.company.name : null,
          isB2B: isB2B,
          b2bBookingId: isB2B ? b2bBooking.id : null,
          passengers: isB2B ? b2bBooking.passengers : null,
          pricePerSeat: r.pricePerSeat,
          costPrice: r.costPrice,
          tripId: r.trip?.id,
          tripDate: r.trip?.tripDate,
          routeFrom: r.trip?.routeFrom,
          routeTo: r.trip?.routeTo,
          departureTime: r.trip?.departureTime,
          arrivalTime: r.trip?.arrivalTime,
          busId: r.bus?.id,
          busName: r.bus?.name,
          busCode: r.bus?.busCode,
          busCapacity: r.bus?.capacity,
          createdAt: r.createdAt,
        };
      }),
    });
  } catch (error) {
    console.error('Get all reservations error:', error);
    res.status(500).json({ error: 'Failed to get reservations' });
  }
});

// Create bus seat booking
router.post('/bookings', authenticate, authorize('buses', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    let { customerId, customerName, customerPhone, busTripId, seats, pricePerSeat, bookingId, bookingSystem = 'new' } = req.body;

    console.log(`🚌 Bus Seat Booking Request:`, { customerId, customerName, customerPhone, busTripId, seats, bookingId, bookingSystem });

    // If customerId is not provided but customerName is, try to find or create customer
    if (!customerId && customerName) {
      // Try to find existing customer by name or phone
      if (customerPhone) {
        const existingCustomer = await db.select()
          .from(customers)
          .where(eq(customers.phone1, customerPhone))
          .get();
        if (existingCustomer) {
          customerId = existingCustomer.id;
          console.log(`✅ Found existing customer: ${existingCustomer.name} (ID: ${customerId})`);
        }
      }
      
      // If still not found, try by name
      if (!customerId) {
        const existingCustomerByName = await db.select()
          .from(customers)
          .where(eq(customers.name, customerName))
          .limit(1)
          .get();
        if (existingCustomerByName) {
          customerId = existingCustomerByName.id;
          console.log(`✅ Found existing customer by name: ${existingCustomerByName.name} (ID: ${customerId})`);
        }
      }

      // If still not found, create new customer
      if (!customerId) {
        const customerCount = await db.select().from(customers).all();
        const customerCode = `C-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(customerCount.length + 1).padStart(4, '0')}`;
        
        const [newCustomer] = await db.insert(customers).values({
          customerCode,
          name: customerName,
          phone1: customerPhone || '',
        }).returning();
        
        customerId = newCustomer.id;
        console.log(`✅ Created new customer: ${customerName} (ID: ${customerId})`);
      }
    }

    if (!customerId) {
      res.status(400).json({ error: 'العميل مطلوب' });
      return;
    }

    // Check if seats are available
    const existingReservations = await db.select()
      .from(busSeatReservations)
      .where(and(
        eq(busSeatReservations.busTripId, busTripId),
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    const reservedSeats = existingReservations.map(r => r.seatNumber);
    const conflictingSeats = seats.filter((seat: string) => reservedSeats.includes(seat));

    if (conflictingSeats.length > 0) {
      res.status(400).json({
        error: `المقاعد التالية محجوزة بالفعل: ${conflictingSeats.join(', ')}`
      });
      return;
    }

    // Get Trip and Bus Details
    const tripDetails = await db.select({
      trip: busTrips,
      bus: buses,
    })
      .from(busTrips)
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .where(eq(busTrips.id, busTripId))
      .get();

    if (!tripDetails) {
      res.status(404).json({ error: 'الرحلة غير موجودة' });
      return;
    }

    // 🔍 ذكاء: إذا لم يتم تمرير bookingId، ابحث عن حجز للعميل في نفس تاريخ الرحلة
    if (!bookingId && customerId && tripDetails.trip?.tripDate) {
      console.log(`🔍 Searching for booking: customerId=${customerId}, tripDate=${tripDetails.trip.tripDate}`);
      
      const customerBooking = await db.select()
        .from(bookings)
        .where(and(
          eq(bookings.customerId, customerId),
          eq(bookings.tripDate, tripDetails.trip.tripDate),
          sql`${bookings.status} != 'cancelled'`
        ))
        .get();
      
      if (customerBooking) {
        bookingId = customerBooking.id;
        console.log(`✅ Found matching booking: ID=${bookingId}, Code=${customerBooking.bookingCode}`);
      } else {
        console.log(`⚠️ No booking found for customer ${customerId} on ${tripDetails.trip.tripDate}`);
      }
    }

    const isExternalBus = tripDetails?.bus?.ownerPartnerId;
    const partnerId = tripDetails?.bus?.ownerPartnerId;
    const costPerSeat = tripDetails?.bus?.defaultCostPerSeat || 0;

    // Create reservations for each seat
    const reservations = await Promise.all(
      seats.map((seatNumber: string) =>
        db.insert(busSeatReservations).values({
          busTripId,
          customerId,
          seatNumber,
          pricePerSeat,
          bookingId: bookingId || null,
          status: 'confirmed',
          createdBy: req.user?.id,
          bookingSystem: bookingSystem,
          // Financial fields
          partnerId: isExternalBus ? partnerId : null,
          costPrice: isExternalBus ? costPerSeat : 0,
          bookingType: isExternalBus ? 'external_bus' : 'internal',
        }).returning()
      )
    );

    // ✅ تحديث الحجز بـ busTripId لربط النقل بالحجز
    if (bookingId) {
      try {
        await db.update(bookings)
          .set({ 
            busTripId: busTripId,
            updatedAt: new Date().toISOString()
          })
          .where(eq(bookings.id, bookingId));
        console.log(`✅ Updated booking ${bookingId} with busTripId ${busTripId}`);
      } catch (err) {
        console.error(`⚠️ Failed to update booking with busTripId:`, err);
      }
    }

    // If External Bus, Create Financial Transaction (We owe them money)
    if (isExternalBus && partnerId) {
      const totalCost = costPerSeat * seats.length;

      await db.insert(busPartnerTransactions).values({
        partnerId,
        transactionType: 'booking_out', // We booked with them
        amount: totalCost,
        credit: totalCost, // Increases our liability (We owe them)
        debit: 0,
        description: `حجز مقاعد (${seats.join(', ')}) على رحلة ${tripDetails?.trip?.routeFrom} - ${tripDetails?.trip?.routeTo}`,
        referenceType: 'booking',
        referenceId: reservations[0][0].id, // Link to first reservation ID as reference
        transactionDate: new Date().toISOString(),
        createdBy: req.user?.id,
      });

      // Update Partner Balance
      await updatePartnerBalance(partnerId);
    }

    res.status(201).json({
      success: true,
      data: reservations.map(r => r[0]),
      message: `تم حجز ${seats.length} مقعد بنجاح`
    });
  } catch (error) {
    console.error('Create bus booking error:', error);
    res.status(500).json({ error: 'Failed to create bus booking' });
  }
});

// Cancel bus seat booking
router.delete('/bookings/:id', authenticate, authorize('buses', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Get the reservation details first
    const reservation = await db.select()
      .from(busSeatReservations)
      .where(eq(busSeatReservations.id, parseInt(id)))
      .get();

    if (!reservation) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    if (reservation.status === 'cancelled') {
      res.status(400).json({ error: 'Booking is already cancelled' });
      return;
    }

    // Update status to cancelled
    await db.update(busSeatReservations)
      .set({ status: 'cancelled' })
      .where(eq(busSeatReservations.id, parseInt(id)));

    // If it was an external bus booking, reverse the financial transaction
    if (reservation.partnerId && reservation.costPrice && reservation.costPrice > 0) {
      const refundAmount = reservation.costPrice;

      await db.insert(busPartnerTransactions).values({
        partnerId: reservation.partnerId,
        transactionType: 'booking_in', // Reversal (Refund)
        amount: refundAmount,
        credit: 0,
        debit: refundAmount, // Reduces our liability (We owe them less)
        description: `إلغاء حجز مقعد (${reservation.seatNumber})`,
        referenceType: 'booking_cancellation',
        referenceId: reservation.id,
        createdBy: req.user?.id,
        transactionDate: new Date().toISOString()
      });

      // Update partner balance
      await updatePartnerBalance(reservation.partnerId);
    }

    res.json({ success: true, message: 'Booking cancelled successfully' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// Get passengers list for a trip
router.get('/trips/:tripId/passengers', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tripId } = req.params;

    const passengers = await db.select({
      id: busSeatReservations.id,
      seatNumber: busSeatReservations.seatNumber,
      customerId: busSeatReservations.customerId,
      customerName: customers.name,
      phone: customers.phone1,
      email: customers.email,
      pricePerSeat: busSeatReservations.pricePerSeat,
      status: busSeatReservations.status,
      bookingSystem: busSeatReservations.bookingSystem,
      bookingDate: busSeatReservations.createdAt,
    })
      .from(busSeatReservations)
      .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
      .where(and(
        eq(busSeatReservations.busTripId, parseInt(tripId)),
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    res.json({ success: true, data: passengers });
  } catch (error) {
    console.error('Get passengers list error:', error);
    res.status(500).json({ error: 'Failed to get passengers list' });
  }
});

// Get bus trip details with occupancy
router.get('/trips/:tripId/details', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tripId } = req.params;

    // Get trip details
    const tripData = await db.select({
      trip: busTrips,
      bus: buses,
    })
      .from(busTrips)
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .where(eq(busTrips.id, parseInt(tripId)))
      .all();

    if (tripData.length === 0) {
      res.status(404).json({ error: 'Trip not found' });
      return;
    }

    // Get reservation count
    const reservations = await db.select()
      .from(busSeatReservations)
      .where(and(
        eq(busSeatReservations.busTripId, parseInt(tripId)),
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    const result = {
      ...tripData[0],
      occupiedSeats: reservations.length,
      availableSeats: (tripData[0].bus?.capacity || 0) - reservations.length,
      occupancyRate: tripData[0].bus?.capacity
        ? Math.round((reservations.length / tripData[0].bus.capacity) * 100)
        : 0,
    };

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get trip details error:', error);
    res.status(500).json({ error: 'Failed to get trip details' });
  }
});

// ============================================
// Advanced Bus Layout System APIs
// ============================================

// Get all bus types
router.get('/types', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const types = await db.select().from(busTypes).where(eq(busTypes.isActive, true)).all();
    res.json({ success: true, data: types });
  } catch (error) {
    console.error('Get bus types error:', error);
    res.status(500).json({ error: 'Failed to get bus types' });
  }
});

// Get specific bus type details
router.get('/types/:id', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const busType = await db.select().from(busTypes).where(eq(busTypes.id, parseInt(id))).get();

    if (!busType) {
      res.status(404).json({ error: 'Bus type not found' });
      return;
    }

    res.json({ success: true, data: busType });
  } catch (error) {
    console.error('Get bus type error:', error);
    res.status(500).json({ error: 'Failed to get bus type' });
  }
});

// Get bus layout configuration
router.get('/:busId/layout', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { busId } = req.params;

    // Get bus details
    const bus = await db.select().from(buses).where(eq(buses.id, parseInt(busId))).get();

    if (!bus) {
      res.status(404).json({ error: 'Bus not found' });
      return;
    }

    // Get layout configuration
    let layoutConfig = await db.select().from(busLayoutConfigs).where(eq(busLayoutConfigs.busId, parseInt(busId))).get();

    // If no config exists, return null (will use default from bus type)
    res.json({
      success: true,
      data: {
        bus,
        layoutConfig: layoutConfig || null
      }
    });
  } catch (error) {
    console.error('Get bus layout error:', error);
    res.status(500).json({ error: 'Failed to get bus layout' });
  }
});

// Create or update bus layout configuration
router.put('/:busId/layout', authenticate, authorize('buses', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { busId } = req.params;
    const { busTypeId, totalSeats, customLayout, vipSeats, disabledSeats, wheelchairSeats, vipPriceMultiplier, notes } = req.body;

    // Check if bus exists
    const bus = await db.select().from(buses).where(eq(buses.id, parseInt(busId))).get();

    if (!bus) {
      res.status(404).json({ error: 'Bus not found' });
      return;
    }

    // Check if layout config exists
    const existing = await db.select().from(busLayoutConfigs).where(eq(busLayoutConfigs.busId, parseInt(busId))).get();

    if (existing) {
      // Update existing
      const updated = await db.update(busLayoutConfigs)
        .set({
          busTypeId: busTypeId || existing.busTypeId,
          totalSeats: totalSeats || existing.totalSeats,
          customLayout: customLayout ? JSON.stringify(customLayout) : existing.customLayout,
          vipSeats: vipSeats ? JSON.stringify(vipSeats) : existing.vipSeats,
          disabledSeats: disabledSeats ? JSON.stringify(disabledSeats) : existing.disabledSeats,
          wheelchairSeats: wheelchairSeats ? JSON.stringify(wheelchairSeats) : existing.wheelchairSeats,
          vipPriceMultiplier: vipPriceMultiplier || existing.vipPriceMultiplier,
          notes: notes !== undefined ? notes : existing.notes,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(busLayoutConfigs.id, existing.id))
        .returning();

      res.json({ success: true, data: updated[0], message: 'Layout updated successfully' });
    } else {
      // Create new
      const newConfig = await db.insert(busLayoutConfigs).values({
        busId: parseInt(busId),
        busTypeId: busTypeId,
        totalSeats: totalSeats,
        customLayout: customLayout ? JSON.stringify(customLayout) : null,
        vipSeats: vipSeats ? JSON.stringify(vipSeats) : null,
        disabledSeats: disabledSeats ? JSON.stringify(disabledSeats) : null,
        wheelchairSeats: wheelchairSeats ? JSON.stringify(wheelchairSeats) : null,
        vipPriceMultiplier: vipPriceMultiplier || 1.5,
        notes: notes || null,
      }).returning();

      res.status(201).json({ success: true, data: newConfig[0], message: 'Layout created successfully' });
    }
  } catch (error) {
    console.error('Update bus layout error:', error);
    res.status(500).json({ error: 'Failed to update bus layout' });
  }
});

// Set VIP seats for a bus
router.post('/:busId/vip-seats', authenticate, authorize('buses', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { busId } = req.params;
    const { vipSeats } = req.body; // Array of seat numbers

    if (!Array.isArray(vipSeats)) {
      res.status(400).json({ error: 'vipSeats must be an array' });
      return;
    }

    // Get or create layout config
    let layoutConfig = await db.select().from(busLayoutConfigs).where(eq(busLayoutConfigs.busId, parseInt(busId))).get();

    if (layoutConfig) {
      // Update existing
      const updated = await db.update(busLayoutConfigs)
        .set({
          vipSeats: JSON.stringify(vipSeats),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(busLayoutConfigs.id, layoutConfig.id))
        .returning();

      res.json({ success: true, data: updated[0], message: 'VIP seats updated successfully' });
    } else {
      // Need to create config first
      res.status(400).json({ error: 'Please create bus layout configuration first' });
    }
  } catch (error) {
    console.error('Set VIP seats error:', error);
    res.status(500).json({ error: 'Failed to set VIP seats' });
  }
});

// Get complete seat map for a trip (with status)
router.get('/trips/:tripId/seat-map', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tripId } = req.params;

    // Get trip details with bus info
    const tripData = await db.select({
      trip: busTrips,
      bus: buses,
    })
      .from(busTrips)
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .where(eq(busTrips.id, parseInt(tripId)))
      .get();

    if (!tripData || !tripData.bus) {
      res.status(404).json({ error: 'Trip or bus not found' });
      return;
    }

    const { trip, bus } = tripData;

    // Get layout configuration
    const layoutConfig = await db.select().from(busLayoutConfigs).where(eq(busLayoutConfigs.busId, bus.id)).get();

    // Get bus type (if layout config exists)
    let busType = null;
    if (layoutConfig) {
      busType = await db.select().from(busTypes).where(eq(busTypes.id, layoutConfig.busTypeId)).get();
    }

    // Get reserved seats for this trip
    const reservedSeats = await db.select({
      seatNumber: busSeatReservations.seatNumber,
      customerId: busSeatReservations.customerId,
      customerName: customers.name,
      status: busSeatReservations.status,
      pricePerSeat: busSeatReservations.pricePerSeat,
    })
      .from(busSeatReservations)
      .leftJoin(customers, eq(busSeatReservations.customerId, customers.id))
      .where(and(
        eq(busSeatReservations.busTripId, parseInt(tripId)),
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    // Parse VIP seats
    const vipSeats = layoutConfig?.vipSeats ? JSON.parse(layoutConfig.vipSeats) : [];
    const disabledSeats = layoutConfig?.disabledSeats ? JSON.parse(layoutConfig.disabledSeats) : [];

    // Build seat map with status
    const seatMap = {
      trip,
      bus,
      busType,
      layoutConfig,
      totalSeats: bus.capacity,
      reservedCount: reservedSeats.length,
      availableCount: bus.capacity - reservedSeats.length,
      seats: [] as any[],
    };

    // Generate all seats with their status
    if (busType) {
      const layoutData = JSON.parse(busType.layoutConfig);
      const seatingPattern = layoutData.seatingPattern;

      seatingPattern.forEach((row: any) => {
        row.seats.forEach((seatNumber: string) => {
          const reservation = reservedSeats.find(r => r.seatNumber === seatNumber);
          const isVip = vipSeats.includes(seatNumber);
          const isDisabled = disabledSeats.includes(seatNumber);

          seatMap.seats.push({
            seatNumber,
            status: reservation ? 'reserved' : (isDisabled ? 'disabled' : 'available'),
            isVip,
            isDisabled,
            reservation: reservation || null,
            price: isVip
              ? bus.defaultPricePerSeat * (layoutConfig?.vipPriceMultiplier || 1.5)
              : bus.defaultPricePerSeat,
          });
        });
      });
    }

    res.json({ success: true, data: seatMap });
  } catch (error) {
    console.error('Get seat map error:', error);
    res.status(500).json({ error: 'Failed to get seat map' });
  }
});

// Get seat availability summary for a trip
router.get('/trips/:tripId/seat-summary', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { tripId } = req.params;

    // Get trip with bus
    const tripData = await db.select({
      trip: busTrips,
      bus: buses,
    })
      .from(busTrips)
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .where(eq(busTrips.id, parseInt(tripId)))
      .get();

    if (!tripData || !tripData.bus) {
      res.status(404).json({ error: 'Trip or bus not found' });
      return;
    }

    const { trip, bus } = tripData;

    // Get layout config
    const layoutConfig = await db.select().from(busLayoutConfigs).where(eq(busLayoutConfigs.busId, bus.id)).get();

    // Get reserved seats count
    const reserved = await db.select()
      .from(busSeatReservations)
      .where(and(
        eq(busSeatReservations.busTripId, parseInt(tripId)),
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    const vipSeats = layoutConfig?.vipSeats ? JSON.parse(layoutConfig.vipSeats) : [];
    const reservedVipCount = reserved.filter(r => vipSeats.includes(r.seatNumber)).length;
    const reservedNormalCount = reserved.length - reservedVipCount;

    const summary = {
      trip,
      bus,
      total: {
        seats: bus.capacity,
        vipSeats: vipSeats.length,
        normalSeats: bus.capacity - vipSeats.length,
      },
      reserved: {
        total: reserved.length,
        vip: reservedVipCount,
        normal: reservedNormalCount,
      },
      available: {
        total: bus.capacity - reserved.length,
        vip: vipSeats.length - reservedVipCount,
        normal: (bus.capacity - vipSeats.length) - reservedNormalCount,
      },
      occupancyRate: Math.round((reserved.length / bus.capacity) * 100),
    };

    res.json({ success: true, data: summary });
  } catch (error) {
    console.error('Get seat summary error:', error);
    res.status(500).json({ error: 'Failed to get seat summary' });
  }
});

// 🔍 الحصول على معلومات النقل عن طريق ID الحجز
router.get('/booking/:bookingId/transport', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;

    // البحث عن حجز المقعد بناءً على bookingId
    const seatReservation = await db.select({
      id: busSeatReservations.id,
      seatNumber: busSeatReservations.seatNumber,
      busTripId: busSeatReservations.busTripId,
      bookingSystem: busSeatReservations.bookingSystem,
      status: busSeatReservations.status,
    })
      .from(busSeatReservations)
      .where(and(
        eq(busSeatReservations.bookingId, parseInt(bookingId)),
        eq(busSeatReservations.status, 'confirmed')
      ))
      .get();

    if (!seatReservation) {
      res.json({ success: true, data: null });
      return;
    }

    // جلب تفاصيل الرحلة
    const tripDetails = await db.select({
      trip: busTrips,
      bus: buses,
    })
      .from(busTrips)
      .leftJoin(buses, eq(busTrips.busId, buses.id))
      .where(eq(busTrips.id, seatReservation.busTripId))
      .get();

    res.json({
      success: true,
      data: {
        seatNumber: seatReservation.seatNumber,
        bookingSystem: seatReservation.bookingSystem,
        busTripId: seatReservation.busTripId,
        tripInfo: tripDetails ? {
          routeFrom: tripDetails.trip.routeFrom,
          routeTo: tripDetails.trip.routeTo,
          tripDate: tripDetails.trip.tripDate,
          busName: tripDetails.bus?.name,
        } : null
      }
    });
  } catch (error) {
    console.error('Get booking transport error:', error);
    res.status(500).json({ error: 'Failed to get booking transport' });
  }
});

// 🔧 إصلاح الحجوزات القديمة - ربط النقل بالحجوزات غير المربوطة (شامل)
router.post('/sync-bookings-transport', authenticate, authorize('buses', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🔧 Starting comprehensive sync...');
    
    let fixedBookingsCount = 0;
    let fixedSeatsCount = 0;
    const fixedItems: any[] = [];

    // 1️⃣ إصلاح حجوزات المقاعد التي لها bookingId ولكن الحجز غير مربوط
    const seatReservationsWithBooking = await db.select({
      id: busSeatReservations.id,
      bookingId: busSeatReservations.bookingId,
      busTripId: busSeatReservations.busTripId,
      customerId: busSeatReservations.customerId,
      seatNumber: busSeatReservations.seatNumber,
    })
      .from(busSeatReservations)
      .where(and(
        sql`${busSeatReservations.bookingId} IS NOT NULL`,
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    for (const reservation of seatReservationsWithBooking) {
      if (!reservation.bookingId) continue;

      const booking = await db.select()
        .from(bookings)
        .where(eq(bookings.id, reservation.bookingId))
        .get();

      if (booking && !booking.busTripId) {
        await db.update(bookings)
          .set({ 
            busTripId: reservation.busTripId,
            updatedAt: new Date().toISOString()
          })
          .where(eq(bookings.id, reservation.bookingId));
        
        fixedBookingsCount++;
        fixedItems.push({ type: 'booking_linked', bookingId: reservation.bookingId, busTripId: reservation.busTripId });
        console.log(`✅ Fixed booking ${reservation.bookingId} -> busTripId ${reservation.busTripId}`);
      }
    }

    // 2️⃣ إصلاح حجوزات المقاعد التي ليس لها bookingId ولكن يوجد حجز للعميل
    const seatReservationsWithoutBooking = await db.select({
      id: busSeatReservations.id,
      busTripId: busSeatReservations.busTripId,
      customerId: busSeatReservations.customerId,
      seatNumber: busSeatReservations.seatNumber,
    })
      .from(busSeatReservations)
      .where(and(
        sql`${busSeatReservations.bookingId} IS NULL`,
        eq(busSeatReservations.status, 'confirmed')
      ))
      .all();

    for (const reservation of seatReservationsWithoutBooking) {
      // جلب تاريخ الرحلة
      const trip = await db.select().from(busTrips).where(eq(busTrips.id, reservation.busTripId)).get();
      if (!trip) continue;

      // البحث عن حجز للعميل في نفس التاريخ
      const customerBooking = await db.select()
        .from(bookings)
        .where(and(
          eq(bookings.customerId, reservation.customerId),
          eq(bookings.tripDate, trip.tripDate),
          sql`${bookings.status} != 'cancelled'`
        ))
        .get();

      if (customerBooking) {
        // تحديث حجز المقعد بـ bookingId
        await db.update(busSeatReservations)
          .set({ bookingId: customerBooking.id })
          .where(eq(busSeatReservations.id, reservation.id));

        // تحديث الحجز بـ busTripId إذا لم يكن موجوداً
        if (!customerBooking.busTripId) {
          await db.update(bookings)
            .set({ 
              busTripId: reservation.busTripId,
              updatedAt: new Date().toISOString()
            })
            .where(eq(bookings.id, customerBooking.id));
          fixedBookingsCount++;
        }

        fixedSeatsCount++;
        fixedItems.push({ 
          type: 'seat_linked', 
          seatReservationId: reservation.id, 
          bookingId: customerBooking.id,
          seatNumber: reservation.seatNumber 
        });
        console.log(`✅ Linked seat ${reservation.seatNumber} to booking ${customerBooking.id}`);
      }
    }

    res.json({
      success: true,
      message: `تم إصلاح ${fixedBookingsCount} حجز و ${fixedSeatsCount} مقعد`,
      fixedBookingsCount,
      fixedSeatsCount,
      details: fixedItems,
    });
  } catch (error) {
    console.error('Sync bookings transport error:', error);
    res.status(500).json({ error: 'Failed to sync bookings transport' });
  }
});

// Get bus statistics
router.get('/stats', authenticate, authorize('buses', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = new Date().toISOString().split('T')[0];
    
    // Total buses
    const totalBuses = await db.select({ count: sql<number>`count(*)` })
      .from(buses)
      .get();

    // Total trips
    const totalTrips = await db.select({ count: sql<number>`count(*)` })
      .from(busTrips)
      .where(gte(busTrips.tripDate, today))
      .get();

    // Today's trips
    const todayTrips = await db.select({ count: sql<number>`count(*)` })
      .from(busTrips)
      .where(eq(busTrips.tripDate, today))
      .get();

    // Total seats and booked seats
    const busesList = await db.select({ capacity: buses.capacity })
      .from(buses)
      .all();

    const totalSeats = busesList.reduce((sum, bus) => sum + (bus.capacity || 0), 0);

    // Get all reservations
    const reservations = await db.select()
      .from(busSeatReservations)
      .where(eq(busSeatReservations.status, 'confirmed'))
      .all();

    const bookedSeats = reservations.length;
    const availableSeats = totalSeats - bookedSeats;
    const occupancyRate = totalSeats > 0 ? Math.round((bookedSeats / totalSeats) * 100) : 0;

    // Upcoming trips (next 7 days)
    const next7Days = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const upcomingTrips = await db.select({ count: sql<number>`count(*)` })
      .from(busTrips)
      .where(and(
        gte(busTrips.tripDate, today),
        sql`${busTrips.tripDate} <= ${next7Days}`
      ))
      .get();

    res.json({
      success: true,
      data: {
        totalBuses: totalBuses?.count || 0,
        totalTrips: totalTrips?.count || 0,
        totalSeats,
        bookedSeats,
        availableSeats,
        occupancyRate,
        todayTrips: todayTrips?.count || 0,
        upcomingTrips: upcomingTrips?.count || 0,
      },
    });
  } catch (error) {
    console.error('Get bus stats error:', error);
    res.status(500).json({ error: 'Failed to get bus statistics' });
  }
});

// Helper: Update Partner Balance
async function updatePartnerBalance(partnerId: number) {
  const result = await db
    .select({
      totalDebit: sql<number>`sum(${busPartnerTransactions.debit})`,
      totalCredit: sql<number>`sum(${busPartnerTransactions.credit})`
    })
    .from(busPartnerTransactions)
    .where(eq(busPartnerTransactions.partnerId, partnerId))
    .get();

  const totalDebit = result?.totalDebit || 0;
  const totalCredit = result?.totalCredit || 0;
  const currentBalance = totalCredit - totalDebit; // Positive = We owe them

  await db.update(busPartners)
    .set({
      totalDebit,
      totalCredit,
      currentBalance,
    })
    .where(eq(busPartners.id, partnerId));
}

export default router;
