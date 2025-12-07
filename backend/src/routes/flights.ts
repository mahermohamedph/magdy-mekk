import { Router, Request, Response } from 'express';
import { db } from '../db/index.js';
import {
  airlines, flights, flightBookings, flightPassengers,
  airlineTransactions, flightPayments
} from '../db/schema/flights.js';
import { eq, and, or, gte, lte, desc, asc, sql, like } from 'drizzle-orm';
import { authenticate, authorize } from '../middleware/auth.js';
import dayjs from 'dayjs';

const router = Router();

interface AuthRequest extends Request {
  user?: any;
}

// ============================================
// AIRLINES MANAGEMENT - إدارة شركات الطيران
// ============================================

/**
 * GET /airlines - Get all airlines
 * جلب جميع شركات الطيران
 */
router.get('/airlines', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { search, status, accountType } = req.query;

    const conditions = [];

    if (search) {
      conditions.push(
        or(
          like(airlines.nameAr, `%${search}%`),
          like(airlines.nameEn, `%${search}%`),
          like(airlines.code, `%${search}%`)
        )
      );
    }

    if (status === 'active') {
      conditions.push(eq(airlines.isActive, true));
    } else if (status === 'inactive') {
      conditions.push(eq(airlines.isActive, false));
    }

    if (accountType) {
      conditions.push(eq(airlines.accountType, accountType as string));
    }

    const airlinesList = await db.select()
      .from(airlines)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(airlines.createdAt))
      .all();

    res.json({
      success: true,
      data: airlinesList,
      count: airlinesList.length,
    });
  } catch (error) {
    console.error('Get airlines error:', error);
    res.status(500).json({ error: 'Failed to get airlines' });
  }
});

/**
 * GET /airlines/:id - Get single airline
 * جلب شركة طيران واحدة
 */
router.get('/airlines/:id', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const airlineId = Number(req.params.id);

    const airline = await db.select()
      .from(airlines)
      .where(eq(airlines.id, airlineId))
      .get();

    if (!airline) {
      res.status(404).json({ error: 'Airline not found' });
      return;
    }

    // Get transactions count
    const transactionsCount = await db.select({ count: sql<number>`count(*)` })
      .from(airlineTransactions)
      .where(eq(airlineTransactions.airlineId, airlineId))
      .get();

    // Get bookings count
    const bookingsCount = await db.select({ count: sql<number>`count(*)` })
      .from(flightBookings)
      .where(eq(flightBookings.airlineId, airlineId))
      .get();

    res.json({
      success: true,
      data: {
        ...airline,
        stats: {
          transactionsCount: transactionsCount?.count || 0,
          bookingsCount: bookingsCount?.count || 0,
        },
      },
    });
  } catch (error) {
    console.error('Get airline error:', error);
    res.status(500).json({ error: 'Failed to get airline' });
  }
});

/**
 * POST /airlines - Create new airline
 * إنشاء شركة طيران جديدة
 */
router.post('/airlines', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      code, nameAr, nameEn, country,
      phone, email, website, address,
      accountType, creditLimit, paymentTerms,
      notes,
    } = req.body;

    // Validation
    if (!code || !nameAr || !nameEn) {
      res.status(400).json({ error: 'Code, Arabic name, and English name are required' });
      return;
    }

    // Check if code already exists
    const existing = await db.select()
      .from(airlines)
      .where(eq(airlines.code, code))
      .get();

    if (existing) {
      res.status(400).json({ error: 'Airline code already exists' });
      return;
    }

    const newAirline = await db.insert(airlines)
      .values({
        code,
        nameAr,
        nameEn,
        country,
        phone,
        email,
        website,
        address,
        accountType: accountType || 'supplier',
        creditLimit: creditLimit || 0,
        paymentTerms,
        currentBalance: 0,
        totalDebit: 0,
        totalCredit: 0,
        isActive: true,
        notes,
        createdBy: req.user!.id,
        createdAt: new Date().toISOString(),
      })
      .returning()
      .get();

    res.status(201).json({
      success: true,
      data: newAirline,
      message: 'Airline created successfully',
    });
  } catch (error) {
    console.error('Create airline error:', error);
    res.status(500).json({ error: 'Failed to create airline' });
  }
});

/**
 * PUT /airlines/:id - Update airline
 * تحديث شركة طيران
 */
router.put('/airlines/:id', authenticate, authorize('customers', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const airlineId = Number(req.params.id);
    const {
      code, nameAr, nameEn, country,
      phone, email, website, address,
      accountType, creditLimit, paymentTerms,
      isActive, notes,
    } = req.body;

    const existing = await db.select()
      .from(airlines)
      .where(eq(airlines.id, airlineId))
      .get();

    if (!existing) {
      res.status(404).json({ error: 'Airline not found' });
      return;
    }

    // Check if code is being changed and if it already exists
    if (code && code !== existing.code) {
      const codeExists = await db.select()
        .from(airlines)
        .where(eq(airlines.code, code))
        .get();

      if (codeExists) {
        res.status(400).json({ error: 'Airline code already exists' });
        return;
      }
    }

    const updated = await db.update(airlines)
      .set({
        ...(code && { code }),
        ...(nameAr && { nameAr }),
        ...(nameEn && { nameEn }),
        ...(country !== undefined && { country }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(website !== undefined && { website }),
        ...(address !== undefined && { address }),
        ...(accountType && { accountType }),
        ...(creditLimit !== undefined && { creditLimit }),
        ...(paymentTerms !== undefined && { paymentTerms }),
        ...(isActive !== undefined && { isActive }),
        ...(notes !== undefined && { notes }),
        updatedBy: req.user!.id,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(airlines.id, airlineId))
      .returning()
      .get();

    res.json({
      success: true,
      data: updated,
      message: 'Airline updated successfully',
    });
  } catch (error) {
    console.error('Update airline error:', error);
    res.status(500).json({ error: 'Failed to update airline' });
  }
});

/**
 * DELETE /airlines/:id - Delete airline
 * حذف شركة طيران (soft delete)
 */
router.delete('/airlines/:id', authenticate, authorize('customers', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const airlineId = Number(req.params.id);

    // Check if airline has bookings
    const bookingsCount = await db.select({ count: sql<number>`count(*)` })
      .from(flightBookings)
      .where(eq(flightBookings.airlineId, airlineId))
      .get();

    if (bookingsCount && bookingsCount.count > 0) {
      res.status(400).json({ error: 'Cannot delete airline with existing bookings. Deactivate instead.' });
      return;
    }

    await db.update(airlines)
      .set({
        isActive: false,
        updatedBy: req.user!.id,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(airlines.id, airlineId));

    res.json({
      success: true,
      message: 'Airline deactivated successfully',
    });
  } catch (error) {
    console.error('Delete airline error:', error);
    res.status(500).json({ error: 'Failed to delete airline' });
  }
});

/**
 * GET /airlines/:id/statement - Get airline account statement
 * كشف حساب شركة الطيران
 */
router.get('/airlines/:id/statement', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const airlineId = Number(req.params.id);
    const { from, to } = req.query;

    const airline = await db.select()
      .from(airlines)
      .where(eq(airlines.id, airlineId))
      .get();

    if (!airline) {
      res.status(404).json({ error: 'Airline not found' });
      return;
    }

    const conditions = [eq(airlineTransactions.airlineId, airlineId)];

    if (from) {
      conditions.push(gte(airlineTransactions.transactionDate, from as string));
    }
    if (to) {
      conditions.push(lte(airlineTransactions.transactionDate, to as string));
    }

    const transactions = await db.select()
      .from(airlineTransactions)
      .where(and(...conditions))
      .orderBy(asc(airlineTransactions.transactionDate), asc(airlineTransactions.id))
      .all();

    // Calculate summary
    const summary = transactions.reduce((acc, t) => ({
      totalDebit: acc.totalDebit + (t.debit || 0),
      totalCredit: acc.totalCredit + (t.credit || 0),
    }), { totalDebit: 0, totalCredit: 0 });

    const balance = summary.totalCredit - summary.totalDebit; // موجب = لنا، سالب = علينا

    res.json({
      success: true,
      data: {
        airline: {
          id: airline.id,
          code: airline.code,
          nameAr: airline.nameAr,
          nameEn: airline.nameEn,
          currentBalance: airline.currentBalance,
        },
        transactions,
        summary: {
          ...summary,
          balance,
          balanceLabel: balance > 0 ? 'لنا عندهم' : balance < 0 ? 'لهم علينا' : 'متوازن',
        },
      },
    });
  } catch (error) {
    console.error('Get airline statement error:', error);
    res.status(500).json({ error: 'Failed to get airline statement' });
  }
});

// ============================================
// FLIGHTS MANAGEMENT - إدارة الرحلات
// ============================================

/**
 * GET /flights/search - Search for flights
 * البحث عن رحلات
 */
router.get('/flights/search', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      from, to, date, departureCity, arrivalCity,
      airlineId, flightClass, maxPrice
    } = req.query;

    const conditions = [];

    if (date) {
      conditions.push(eq(flights.departureDate, date as string));
    }

    if (from) {
      conditions.push(gte(flights.departureDate, from as string));
    }

    if (to) {
      conditions.push(lte(flights.departureDate, to as string));
    }

    if (departureCity) {
      conditions.push(like(flights.departureCity, `%${departureCity}%`));
    }

    if (arrivalCity) {
      conditions.push(like(flights.arrivalCity, `%${arrivalCity}%`));
    }

    if (airlineId) {
      conditions.push(eq(flights.airlineId, Number(airlineId)));
    }

    if (flightClass) {
      conditions.push(eq(flights.flightClass, flightClass as string));
    }

    if (maxPrice) {
      conditions.push(lte(flights.basePrice, Number(maxPrice)));
    }

    conditions.push(eq(flights.status, 'scheduled'));

    const flightsList = await db.select({
      flight: flights,
      airline: airlines,
    })
      .from(flights)
      .leftJoin(airlines, eq(flights.airlineId, airlines.id))
      .where(and(...conditions))
      .orderBy(asc(flights.departureDate), asc(flights.departureTime))
      .all();

    res.json({
      success: true,
      data: flightsList,
      count: flightsList.length,
    });
  } catch (error) {
    console.error('Search flights error:', error);
    res.status(500).json({ error: 'Failed to search flights' });
  }
});

/**
 * POST /flights - Create new flight
 * إضافة رحلة جديدة
 */
router.post('/flights', authenticate, authorize('customers', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const {
      flightNumber, airlineId,
      departureAirport, departureCity, departureCountry,
      arrivalAirport, arrivalCity, arrivalCountry,
      departureDate, departureTime, arrivalDate, arrivalTime,
      duration, aircraft, stops, flightClass,
      totalSeats, basePrice, tax, fees,
    } = req.body;

    if (!flightNumber || !airlineId || !departureAirport || !arrivalAirport ||
      !departureDate || !departureTime || !arrivalDate || !arrivalTime || !basePrice) {
      res.status(400).json({ error: 'Required fields missing' });
      return;
    }

    const newFlight = await db.insert(flights)
      .values({
        flightNumber,
        airlineId,
        departureAirport,
        departureCity,
        departureCountry,
        arrivalAirport,
        arrivalCity,
        arrivalCountry,
        departureDate,
        departureTime,
        arrivalDate,
        arrivalTime,
        duration,
        aircraft,
        stops: stops || 0,
        flightClass,
        totalSeats,
        availableSeats: totalSeats,
        basePrice,
        tax: tax || 0,
        fees: fees || 0,
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      })
      .returning()
      .get();

    res.status(201).json({
      success: true,
      data: newFlight,
      message: 'Flight created successfully',
    });
  } catch (error) {
    console.error('Create flight error:', error);
    res.status(500).json({ error: 'Failed to create flight' });
  }
});

/**
 * PUT /flights/:id - Update flight
 */
router.put('/flights/:id', authenticate, authorize('customers', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const flightId = Number(req.params.id);
    const updated = await db.update(flights)
      .set({ ...req.body, updatedAt: new Date().toISOString() })
      .where(eq(flights.id, flightId))
      .returning()
      .get();

    res.json({ success: true, data: updated, message: 'Flight updated successfully' });
  } catch (error) {
    console.error('Update flight error:', error);
    res.status(500).json({ error: 'Failed to update flight' });
  }
});

/**
 * POST /airlines/:id/transactions - Add transaction to airline account
 * إضافة معاملة لحساب شركة الطيران (دفعة أو تسوية)
 */
router.post('/airlines/:id/transactions', authenticate, authorize('payments', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const airlineId = Number(req.params.id);
    const { transactionType, amount, paymentMethod, referenceNumber, description, notes, isDebit } = req.body;

    if (!transactionType || !amount) {
      res.status(400).json({ error: 'Transaction type and amount are required' });
      return;
    }

    const airline = await db.select().from(airlines).where(eq(airlines.id, airlineId)).get();
    if (!airline) {
      res.status(404).json({ error: 'Airline not found' });
      return;
    }

    const debit = isDebit ? amount : 0;
    const credit = !isDebit ? amount : 0;
    const newBalance = airline.currentBalance + credit - debit;

    const newTransaction = await db.insert(airlineTransactions)
      .values({
        transactionDate: new Date().toISOString().split('T')[0],
        transactionType,
        airlineId,
        referenceNumber,
        debit,
        credit,
        balance: newBalance,
        paymentMethod,
        description,
        notes,
        createdBy: req.user!.id,
        createdAt: new Date().toISOString(),
      })
      .returning()
      .get();

    await db.update(airlines)
      .set({
        currentBalance: newBalance,
        totalDebit: airline.totalDebit + debit,
        totalCredit: airline.totalCredit + credit,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(airlines.id, airlineId))
      .run();

    res.status(201).json({
      success: true,
      message: 'تم إضافة المعاملة بنجاح',
      data: newTransaction,
      balance: newBalance
    });
  } catch (error) {
    console.error('Add transaction error:', error);
    res.status(500).json({ error: 'Failed to add transaction' });
  }
});

/**
 * GET /airlines/:id/transactions - Get airline transactions
 * جلب معاملات شركة الطيران
 */
router.get('/airlines/:id/transactions', authenticate, authorize('customers', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const airlineId = Number(req.params.id);
    const { from, to } = req.query;

    const conditions = [eq(airlineTransactions.airlineId, airlineId)];
    if (from) conditions.push(gte(airlineTransactions.transactionDate, from as string));
    if (to) conditions.push(lte(airlineTransactions.transactionDate, to as string));

    const transactions = await db.select()
      .from(airlineTransactions)
      .where(and(...conditions))
      .orderBy(asc(airlineTransactions.transactionDate))
      .all();

    res.json({ success: true, data: transactions });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

/**
 * GET /reports/summary - Get flights system summary
 * ملخص نظام الطيران الكامل
 */
router.get('/reports/summary', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;
    const conditions = [];

    if (from) conditions.push(gte(flightBookings.bookingDate, from as string));
    if (to) conditions.push(lte(flightBookings.bookingDate, to as string));

    // Bookings summary
    const bookingsSummary = await db.select({
      totalBookings: sql<number>`count(*)`,
      confirmedBookings: sql<number>`sum(case when ${flightBookings.status} = 'confirmed' then 1 else 0 end)`,
      cancelledBookings: sql<number>`sum(case when ${flightBookings.status} = 'cancelled' then 1 else 0 end)`,
      totalAmount: sql<number>`sum(${flightBookings.totalAmount})`,
      paidAmount: sql<number>`sum(${flightBookings.paidAmount})`,
      remainingAmount: sql<number>`sum(${flightBookings.remainingAmount})`,
      totalProfit: sql<number>`sum(${flightBookings.profit})`,
      totalPassengers: sql<number>`sum(${flightBookings.totalPassengers})`,
    })
      .from(flightBookings)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .get();

    // By airline
    const byAirline = await db.select({
      airlineId: airlines.id,
      airlineName: airlines.nameAr,
      airlineCode: airlines.code,
      bookingsCount: sql<number>`count(*)`,
      totalAmount: sql<number>`sum(${flightBookings.totalAmount})`,
      paidAmount: sql<number>`sum(${flightBookings.paidAmount})`,
      profit: sql<number>`sum(${flightBookings.profit})`,
    })
      .from(flightBookings)
      .leftJoin(airlines, eq(flightBookings.airlineId, airlines.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(airlines.id)
      .all();

    // Airlines balances
    const airlinesBalances = await db.select({
      id: airlines.id,
      name: airlines.nameAr,
      code: airlines.code,
      currentBalance: airlines.currentBalance,
      totalDebit: airlines.totalDebit,
      totalCredit: airlines.totalCredit,
    })
      .from(airlines)
      .where(eq(airlines.isActive, true))
      .all();

    const totalBalances = airlinesBalances.reduce((acc, a) => ({
      totalDebit: acc.totalDebit + (a.totalDebit || 0),
      totalCredit: acc.totalCredit + (a.totalCredit || 0),
      netBalance: acc.netBalance + (a.currentBalance || 0),
    }), { totalDebit: 0, totalCredit: 0, netBalance: 0 });

    res.json({
      success: true,
      data: {
        bookingsSummary,
        byAirline,
        airlinesBalances: {
          airlines: airlinesBalances,
          totals: totalBalances,
        },
      },
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

/**
 * GET /reports/airlines-balances - Get detailed airlines balances report
 * تقرير أرصدة شركات الطيران المفصل
 */
router.get('/reports/airlines-balances', authenticate, authorize('reports', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const airlinesList = await db.select({
      id: airlines.id,
      code: airlines.code,
      nameAr: airlines.nameAr,
      nameEn: airlines.nameEn,
      accountType: airlines.accountType,
      currentBalance: airlines.currentBalance,
      totalDebit: airlines.totalDebit,
      totalCredit: airlines.totalCredit,
      creditLimit: airlines.creditLimit,
    })
      .from(airlines)
      .where(eq(airlines.isActive, true))
      .orderBy(desc(sql`abs(${airlines.currentBalance})`))
      .all();

    // Get bookings count for each airline
    const airlinesWithStats = await Promise.all(
      airlinesList.map(async (airline) => {
        const bookingsCount = await db.select({ count: sql<number>`count(*)` })
          .from(flightBookings)
          .where(eq(flightBookings.airlineId, airline.id))
          .get();

        const transactionsCount = await db.select({ count: sql<number>`count(*)` })
          .from(airlineTransactions)
          .where(eq(airlineTransactions.airlineId, airline.id))
          .get();

        return {
          ...airline,
          bookingsCount: bookingsCount?.count || 0,
          transactionsCount: transactionsCount?.count || 0,
          balanceStatus: (airline.currentBalance || 0) > 0 ? 'credit' : (airline.currentBalance || 0) < 0 ? 'debit' : 'balanced',
          balanceLabel: (airline.currentBalance || 0) > 0 ? 'لنا عندهم' : (airline.currentBalance || 0) < 0 ? 'لهم علينا' : 'متوازن',
        };
      })
    );

    const totals = airlinesWithStats.reduce((acc, a) => ({
      totalDebit: acc.totalDebit + (a.totalDebit || 0),
      totalCredit: acc.totalCredit + (a.totalCredit || 0),
      netBalance: acc.netBalance + (a.currentBalance || 0),
      totalBookings: acc.totalBookings + a.bookingsCount,
    }), { totalDebit: 0, totalCredit: 0, netBalance: 0, totalBookings: 0 });

    res.json({
      success: true,
      data: {
        airlines: airlinesWithStats,
        totals,
        summary: {
          totalAirlines: airlinesWithStats.length,
          airlinesInCredit: airlinesWithStats.filter(a => (a.currentBalance || 0) > 0).length,
          airlinesInDebit: airlinesWithStats.filter(a => (a.currentBalance || 0) < 0).length,
        },
      },
    });
  } catch (error) {
    console.error('Get airlines balances error:', error);
    res.status(500).json({ error: 'Failed to get airlines balances' });
  }
});

export default router;
