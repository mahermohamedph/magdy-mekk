import { Router, Request, Response } from 'express';
import { db } from '../db/index.js';
import {
  airlines, flights, flightBookings, flightPassengers,
  airlineTransactions, flightPayments
} from '../db/schema/flights.js';
import { eq, and, or, gte, lte, desc, asc, sql, like } from 'drizzle-orm';
import { authenticate, authorize } from '../middleware/auth.js';

const router = Router();

interface AuthRequest extends Request {
  user?: any;
}

/**
 * ============================================
 * FLIGHT BOOKINGS - حجوزات الطيران
 * APIs كاملة لإدارة حجوزات الطيران
 * ============================================
 */

// GET /bookings/stats - Get bookings statistics (MUST BE BEFORE /:id)
router.get('/stats', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to, airlineId } = req.query;
    const conditions = [];

    if (from) conditions.push(gte(flightBookings.bookingDate, from as string));
    if (to) conditions.push(lte(flightBookings.bookingDate, to as string));
    if (airlineId) conditions.push(eq(flightBookings.airlineId, Number(airlineId)));
    // Exclude cancelled bookings from stats
    conditions.push(sql`${flightBookings.status} != 'cancelled'`);

    const stats = await db.select({
      totalBookings: sql<number>`count(*)`,
      totalAmount: sql<number>`COALESCE(sum(${flightBookings.totalAmount}), 0)`,
      totalCost: sql<number>`COALESCE(sum(${flightBookings.supplierCost} * ${flightBookings.totalPassengers}), 0)`,
      totalProfit: sql<number>`COALESCE(sum(${flightBookings.netProfit}), 0)`,
      paidAmount: sql<number>`COALESCE(sum(${flightBookings.paidAmount}), 0)`,
      remainingAmount: sql<number>`COALESCE(sum(${flightBookings.remainingAmount}), 0)`,
    })
      .from(flightBookings)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .get();

    res.json({
      success: true,
      data: {
        totalBookings: stats?.totalBookings || 0,
        totalAmount: stats?.totalAmount || 0,
        totalCost: stats?.totalCost || 0,
        totalProfit: stats?.totalProfit || 0,
        paidAmount: stats?.paidAmount || 0,
        remainingAmount: stats?.remainingAmount || 0,
      }
    });
  } catch (error) {
    console.error('Get flight stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

// GET /bookings - List all bookings
router.get('/', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, from, to, airlineId, search } = req.query;
    const conditions = [];

    if (status) conditions.push(eq(flightBookings.status, status as string));
    if (from) conditions.push(gte(flightBookings.bookingDate, from as string));
    if (to) conditions.push(lte(flightBookings.bookingDate, to as string));
    if (airlineId) conditions.push(eq(flightBookings.airlineId, Number(airlineId)));
    if (search) conditions.push(or(
      like(flightBookings.bookingReference, `%${search}%`),
      like(flightBookings.customerName, `%${search}%`)
    ));

    // Get bookings with joins - handle cases where tables might not exist
    let bookingsList: any[] = [];
    
    // First, check if flight_bookings table exists
    try {
      const testQuery = await db.select().from(flightBookings).limit(1).all();
      console.log('✅ flight_bookings table exists');
    } catch (tableError: any) {
      console.error('❌ flight_bookings table error:', tableError.message);
      res.status(500).json({ 
        error: 'جدول حجوزات الطيران غير موجود',
        details: process.env.NODE_ENV === 'development' ? tableError.message : undefined
      });
      return;
    }

    // Try to get bookings with joins - handle null flightId gracefully
    try {
      // Build base query with joins
      const baseQuery = db.select({
        booking: flightBookings,
        airline: airlines,
        flight: flights,
      })
        .from(flightBookings)
        .leftJoin(airlines, eq(flightBookings.airlineId, airlines.id))
        .leftJoin(flights, eq(flightBookings.flightId, flights.id));
      
      // Apply conditions if any
      const finalQuery = conditions.length > 0 
        ? baseQuery.where(and(...conditions))
        : baseQuery;
      
      // Execute query with ordering
      bookingsList = await finalQuery
        .orderBy(desc(flightBookings.bookingDate))
        .all();
      
      console.log(`✅ Retrieved ${bookingsList.length} flight bookings with joins`);
    } catch (joinError: any) {
      console.warn('⚠️ Join error, trying without joins:', joinError.message);
      console.warn('Join error stack:', joinError.stack);
      
      // Fallback: get bookings without joins if joins fail
      try {
        const baseFallbackQuery = db.select().from(flightBookings);
        const finalFallbackQuery = conditions.length > 0 
          ? baseFallbackQuery.where(and(...conditions))
          : baseFallbackQuery;
        
        const bookings = await finalFallbackQuery
          .orderBy(desc(flightBookings.bookingDate))
          .all();
        
        bookingsList = bookings.map((booking: any) => ({
          booking,
          airline: null,
          flight: null,
        }));
        
        console.log(`✅ Retrieved ${bookingsList.length} flight bookings without joins`);
      } catch (fallbackError: any) {
        console.error('❌ Fallback query also failed:', fallbackError.message);
        console.error('Fallback error stack:', fallbackError.stack);
        // Return empty array instead of throwing to prevent 500 error
        bookingsList = [];
      }
    }

    res.json({ success: true, data: bookingsList });
  } catch (error: any) {
    console.error('Get bookings error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
    });
    res.status(500).json({ 
      error: 'Failed to get bookings',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /bookings/:id - Get single booking with details
router.get('/:id', authenticate, authorize('bookings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookingId = Number(req.params.id);

    const booking = await db.select({
      booking: flightBookings,
      airline: airlines,
      flight: flights,
    })
      .from(flightBookings)
      .leftJoin(airlines, eq(flightBookings.airlineId, airlines.id))
      .leftJoin(flights, eq(flightBookings.flightId, flights.id))
      .where(eq(flightBookings.id, bookingId))
      .get();

    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    const passengers = await db.select().from(flightPassengers).where(eq(flightPassengers.bookingId, bookingId)).all();
    const payments = await db.select().from(flightPayments).where(eq(flightPayments.bookingId, bookingId)).all();

    res.json({ success: true, data: { ...booking, passengers, payments } });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Failed to get booking' });
  }
});

// POST /bookings - Create new booking
router.post('/', authenticate, authorize('bookings', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const data = req.body;
    const bookingReference = `FLT${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`;

    // 🧮 Smart Financial Calculations
    const supplierCost = data.supplierCost || data.costPrice || 0;
    const totalPassengers = data.totalPassengers || 1;
    const agentCommission = data.agentCommission || 0;

    // Calculate smart pricing if selling price provided
    let financials;
    if (data.sellingPrice) {
      const ticketPrice = data.sellingPrice;
      const totalAmount = ticketPrice * totalPassengers;
      const totalCost = (supplierCost * totalPassengers) + agentCommission;
      const netProfit = totalAmount - totalCost;
      const profitPercentage = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;

      financials = {
        supplierCost,
        ticketPrice,
        totalAmount,
        netProfit,
        profitPercentage,
        agentCommission,
      };
    } else {
      // Use default 15% profit margin
      const totalCost = (supplierCost * totalPassengers) + agentCommission;
      const profitMargin = 15;
      const desiredProfit = totalCost * (profitMargin / 100);
      const totalAmount = totalCost + desiredProfit;
      const ticketPrice = totalAmount / totalPassengers;

      financials = {
        supplierCost,
        ticketPrice,
        totalAmount,
        netProfit: desiredProfit,
        profitPercentage: profitMargin,
        agentCommission,
      };
    }

    // Calculate airline payment status
    const airlinePaidAmount = data.airlinePaidAmount || 0;
    const airlineTotalDue = supplierCost * totalPassengers;
    const airlineRemainingAmount = airlineTotalDue - airlinePaidAmount;

    let airlinePaymentStatus: 'pending' | 'partial' | 'paid' = 'pending';
    if (airlinePaidAmount >= airlineTotalDue) {
      airlinePaymentStatus = 'paid';
    } else if (airlinePaidAmount > 0) {
      airlinePaymentStatus = 'partial';
    }

    // Customer payment status
    const paidAmount = data.paidAmount || 0;
    const remainingAmount = financials.totalAmount - paidAmount;
    const paymentStatus = paidAmount >= financials.totalAmount ? 'paid' :
      paidAmount > 0 ? 'partial' : 'unpaid';

    // ✅ Define transaction date BEFORE using it
    const transactionDate = data.bookingDate
      ? new Date(data.bookingDate).toISOString()
      : new Date().toISOString();

    // Create booking with smart calculations
    const newBooking = await db.insert(flightBookings).values({
      bookingReference,
      bookingDate: new Date().toISOString().split('T')[0],

      // Original data
      airlineId: data.airlineId,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerEmail: data.customerEmail,
      customerId: data.customerId,
      bookingType: data.bookingType || 'individual',

      // Flight info
      flightId: data.flightId,
      manualFlightNumber: data.manualFlightNumber || data.flightNumber,
      manualRoute: data.manualRoute || data.route,
      manualDepartureDate: data.manualDepartureDate || data.departureDate,
      manualDepartureTime: data.manualDepartureTime,

      // Smart financials
      totalPassengers,
      ticketPrice: financials.ticketPrice,
      totalAmount: financials.totalAmount,
      paidAmount,
      remainingAmount,
      paymentMethodId: data.paymentMethodId,

      // Advanced fields
      supplierCost: financials.supplierCost,
      agentCommission: financials.agentCommission,
      netProfit: financials.netProfit,
      profitPercentage: financials.profitPercentage,
      status: data.status || 'confirmed',

      // Airline payment tracking
      airlinePaymentStatus,
      airlinePaidAmount,
      airlineRemainingAmount,

      // Source tracking
      bookingSource: data.bookingSource || 'direct',
      sourceDetails: data.sourceDetails,
      relatedBookingId: data.relatedBookingId,
      bookingChannel: data.bookingChannel || 'website',
      agentId: data.agentId || req.user!.id,

      // Other
      isExternalBooking: data.isExternalBooking || false,
      externalAirlineId: data.externalAirlineId,
      packageId: data.packageId,

      notes: data.notes,
      createdBy: req.user!.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
      .returning()
      .get();

    console.log(`✅ Booking created: ${bookingReference} (ID: ${newBooking.id})`);

    // ✈️ Create Airline Transaction FIRST (for debt tracking)
    try {
      const { createAirlineTransaction } = await import('../services/booking-financial.js');
      const totalSupplierCost = financials.supplierCost * totalPassengers;

      if (totalSupplierCost > 0) {
        await createAirlineTransaction({
          airlineId: data.airlineId,
          bookingId: newBooking.id,
          transactionType: 'booking',
          debit: totalSupplierCost,
          credit: 0,
          description: `حجز ${bookingReference} - ${data.customerName || 'عميل'}`,
          transactionDate: transactionDate,
          createdBy: req.user!.id
        });
        console.log(`✅ Airline transaction created: Debit ${totalSupplierCost} ج.م`);
      }
    } catch (err) {
      console.error('⚠️ Failed to create airline transaction:', err);
      // Don't rollback booking, just log the error
    }

    if (paidAmount > 0) {
      console.log(`🧾 Flight booking ${bookingReference} contains upfront payment (${paidAmount} ج). Awaiting accountant transfer.`);
    }

    res.status(201).json({
      success: true,
      data: newBooking,
      message: 'تم إنشاء الحجز بنجاح ✅',
      financials: {
        totalAmount: financials.totalAmount,
        netProfit: financials.netProfit,
        profitPercentage: financials.profitPercentage.toFixed(2) + '%',
      }
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

// PUT /bookings/:id - Update booking
router.put('/:id', authenticate, authorize('bookings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookingId = Number(req.params.id);
    const data = req.body;

    // Get existing booking
    const booking = await db.select().from(flightBookings).where(eq(flightBookings.id, bookingId)).get();
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    // 🧮 Smart Financial Recalculations
    let updateData: any = { ...data };

    if (data.supplierCost !== undefined || data.ticketPrice !== undefined || data.agentCommission !== undefined) {
      const supplierCost = data.supplierCost !== undefined ? data.supplierCost : (booking.supplierCost || 0);
      const ticketPrice = data.ticketPrice !== undefined ? data.ticketPrice : (booking.ticketPrice || 0);
      const agentCommission = data.agentCommission !== undefined ? data.agentCommission : (booking.agentCommission || 0);
      const totalPassengers = booking.totalPassengers || 1;

      const totalAmount = ticketPrice * totalPassengers;
      const totalCost = (supplierCost * totalPassengers) + agentCommission;
      const netProfit = totalAmount - totalCost;
      const profitPercentage = totalCost > 0 ? (netProfit / totalCost) * 100 : 0;

      updateData = {
        ...updateData,
        supplierCost,
        ticketPrice,
        agentCommission,
        totalAmount,
        netProfit,
        profitPercentage,
        // Update remaining amount if total amount changed
        remainingAmount: totalAmount - (booking.paidAmount || 0),
        paymentStatus: (booking.paidAmount || 0) >= totalAmount ? 'paid' : (booking.paidAmount || 0) > 0 ? 'partial' : 'unpaid'
      };
    }

    const updated = await db.update(flightBookings)
      .set({ ...updateData, updatedBy: req.user!.id, updatedAt: new Date().toISOString() })
      .where(eq(flightBookings.id, bookingId))
      .returning()
      .get();

    // ✈️ Handle Airline Financial Adjustments
    if (data.supplierCost !== undefined && booking.airlineId) {
      try {
        const { createAirlineTransaction } = await import('../services/booking-financial.js');

        const oldCost = (booking.supplierCost || 0) * (booking.totalPassengers || 1);
        const newCost = (data.supplierCost || 0) * (booking.totalPassengers || 1);
        const diff = newCost - oldCost;

        // ✅ Check if this is a commission (airline pays us) or cost (we pay airline)
        const isCommission = data.isCommissionFromAirline === true;

        if (diff !== 0) {
          // ✅ CORRECT Accounting Logic:
          // COST (we buy from airline): We OWE them → CREDIT (دائن)
          // COMMISSION (airline pays us): They OWE us → DEBIT (مدين)

          const debit = isCommission
            ? (diff > 0 ? diff : 0)            // Commission UP → They owe us MORE (Debit+)
            : (diff < 0 ? Math.abs(diff) : 0); // Cost DOWN → They owe us LESS debt (Debit-)

          const credit = isCommission
            ? (diff < 0 ? Math.abs(diff) : 0)  // Commission DOWN → We owe less (Credit-)
            : (diff > 0 ? diff : 0);           // Cost UP → We OWE them MORE (Credit+)

          await createAirlineTransaction({
            airlineId: booking.airlineId,
            bookingId: booking.id,
            transactionType: isCommission ? 'commission' : 'cost_adjustment',
            debit,
            credit,
            description: isCommission
              ? `عمولة من حجز ${booking.bookingReference} (${newCost} ج.م)`
              : `تعديل تكلفة حجز ${booking.bookingReference} (${newCost} ج.م)`,
            transactionDate: new Date().toISOString(),
            createdBy: req.user!.id
          });
          console.log(`✅ ${isCommission ? 'عمولة' : 'تعديل تكلفة'}: مدين ${debit} / دائن ${credit}`);
        }
      } catch (err) {
        console.error('⚠️ Failed to update airline financials:', err);
        // Don't fail the whole update, just log the error
      }
    }

    res.json({ success: true, data: updated, message: 'تم تحديث الحجز بنجاح' });
  } catch (error: any) {
    console.error('❌ Update booking error:', error);
    res.status(500).json({
      error: 'فشل تحديث الحجز',
      message: error.message,
      details: error.stack
    });
  }
});

// PUT /bookings/:id/cancel - Cancel booking
router.put('/:id/cancel', authenticate, authorize('bookings', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookingId = Number(req.params.id);
    const { cancellationReason } = req.body;

    await db.update(flightBookings)
      .set({
        status: 'cancelled',
        cancellationReason,
        cancelledBy: req.user!.id,
        cancelledAt: new Date().toISOString(),
      })
      .where(eq(flightBookings.id, bookingId))
      .run();

    res.json({ success: true, message: 'Booking cancelled successfully' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Failed to cancel booking' });
  }
});

// POST /bookings/:id/passengers - Add passenger
router.post('/:id/passengers', authenticate, authorize('bookings', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookingId = Number(req.params.id);
    const passenger = await db.insert(flightPassengers)
      .values({ bookingId, ...req.body, createdAt: new Date().toISOString() })
      .returning()
      .get();

    res.status(201).json({ success: true, data: passenger, message: 'Passenger added successfully' });
  } catch (error) {
    console.error('Add passenger error:', error);
    res.status(500).json({ error: 'Failed to add passenger' });
  }
});

// PUT /passengers/:id - Update passenger
router.put('/passengers/:id', authenticate, authorize('bookings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const passengerId = Number(req.params.id);
    const updated = await db.update(flightPassengers)
      .set({ ...req.body, updatedAt: new Date().toISOString() })
      .where(eq(flightPassengers.id, passengerId))
      .returning()
      .get();

    res.json({ success: true, data: updated, message: 'Passenger updated successfully' });
  } catch (error) {
    console.error('Update passenger error:', error);
    res.status(500).json({ error: 'Failed to update passenger' });
  }
});

// POST /bookings/:id/payments - Add payment
router.post('/:id/payments', authenticate, authorize('bookings', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookingId = Number(req.params.id);
    const { amount, paymentMethod, referenceNumber, notes } = req.body;

    if (!amount || !paymentMethod) {
      res.status(400).json({ error: 'Amount and payment method are required' });
      return;
    }

    const booking = await db.select().from(flightBookings).where(eq(flightBookings.id, bookingId)).get();
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }

    const payment = await db.insert(flightPayments)
      .values({
        bookingId,
        paymentDate: new Date().toISOString().split('T')[0],
        amount,
        paymentMethod,
        referenceNumber,
        notes,
        createdBy: req.user!.id,
      })
      .returning()
      .get();

    const newPaid = (booking.paidAmount || 0) + amount;
    const newRemaining = (booking.totalAmount || 0) - newPaid;

    await db.update(flightBookings)
      .set({
        paidAmount: newPaid,
        remainingAmount: newRemaining,
        paymentStatus: newPaid >= (booking.totalAmount || 0) ? 'paid' : 'partial',
        updatedAt: new Date().toISOString(),
      })
      .where(eq(flightBookings.id, bookingId))
      .run();

    res.status(201).json({ success: true, data: payment, message: 'Payment added successfully' });
  } catch (error) {
    console.error('Add payment error:', error);
    res.status(500).json({ error: 'Failed to add payment' });
  }
});

// NOTE: /stats route moved to top (before /:id) to prevent route conflict

// POST /cancel-with-refund - Cancel booking with optional money refund
router.post('/cancel-with-refund/:id', authenticate, authorize('bookings', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const bookingId = Number(req.params.id);
    const { shouldRefund, refundAmount, refundMethodId, reason } = req.body;

    console.log(`🚫 Canceling booking #${bookingId} with refund option...`);

    // Get booking details
    const booking = await db.select().from(flightBookings).where(eq(flightBookings.id, bookingId)).get();

    if (!booking) {
      res.status(404).json({ error: 'الحجز غير موجود' });
      return;
    }

    if (booking.status === 'cancelled') {
      res.status(400).json({ error: 'الحجز ملغي بالفعل' });
      return;
    }

    // Validate refund amount
    if (shouldRefund && refundAmount > (booking.paidAmount || 0)) {
      res.status(400).json({ error: 'مبلغ الاسترداد أكبر من المبلغ المدفوع' });
      return;
    }

    // Start transaction for refund if needed
    if (shouldRefund && refundAmount > 0 && refundMethodId) {
      console.log(`💸 Processing refund: ${refundAmount} from method #${refundMethodId}`);

      // Import treasury function
      const { createTransaction } = await import('../services/booking-financial.js');

      // Create withdrawal transaction (OUT from treasury)
      await createTransaction({
        paymentMethodId: refundMethodId,
        type: 'out',
        amount: refundAmount,
        referenceType: 'cancellation',
        referenceId: bookingId,
        description: `رد أموال حجز رقم ${booking.bookingReference} - ${booking.customerName}`,
        notes: `سبب الإلغاء: ${reason}`,
        createdBy: req.user?.id,
      });

      console.log(`✅ Refund transaction created successfully`);
    }

    // Update booking status to cancelled
    await db.update(flightBookings)
      .set({
        status: 'cancelled',
        notes: booking.notes
          ? `${booking.notes}\n\n[ملغي بتاريخ ${new Date().toISOString()}]\nالسبب: ${reason}\nبواسطة: ${req.user?.name || 'مستخدم'}`
          : `[ملغي بتاريخ ${new Date().toISOString()}]\nالسبب: ${reason}\nبواسطة: ${req.user?.name || 'مستخدم'}`,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(flightBookings.id, bookingId));

    console.log(`✅ Booking #${bookingId} cancelled successfully`);

    res.json({
      success: true,
      message: 'تم إلغاء الحجز بنجاح' + (shouldRefund ? ' وتم رد المبلغ' : ''),
      data: {
        bookingId,
        refunded: shouldRefund,
        refundAmount: shouldRefund ? refundAmount : 0,
        cancelledBy: req.user?.name || 'مستخدم',
        cancelledAt: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('❌ Cancel with refund error:', error);
    res.status(500).json({
      error: 'فشل إلغاء الحجز',
      message: error.message
    });
  }
});

export default router;
