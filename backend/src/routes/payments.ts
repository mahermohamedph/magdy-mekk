import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { payments, bookings, expenses, pettyCash } from '../db/schema/index.js';
import { eq, desc, sql, and, gte, lte } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { generatePettyCashCode } from '../utils/code-generator.js';

const router = Router();

// Get all payments (with optional filters)
router.get('/', authenticate, authorize('payments', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to, bookingId, customerId } = req.query;

    let query = db
      .select({
        payment: payments,
        booking: bookings,
      })
      .from(payments)
      .leftJoin(bookings, eq(payments.bookingId, bookings.id));

    const conditions = [];
    if (from) conditions.push(gte(payments.date, from as string));
    if (to) conditions.push(lte(payments.date, to as string));
    if (bookingId) conditions.push(eq(payments.bookingId, Number(bookingId)));
    if (customerId) conditions.push(eq(bookings.customerId, Number(customerId)));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(payments.createdAt)).all();

    res.json({ success: true, data: results.map(r => r.payment) });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ error: 'Failed to get payments' });
  }
});

// Get payments summary
router.get('/summary', authenticate, authorize('payments', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    let query = db.select().from(payments);

    const conditions = [];
    if (from) conditions.push(gte(payments.date, from as string));
    if (to) conditions.push(lte(payments.date, to as string));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.all();

    const totalAmount = results.reduce((sum, p) => sum + (p.amount || 0), 0);
    const count = results.length;

    res.json({
      success: true,
      data: {
        totalAmount,
        count,
      },
    });
  } catch (error) {
    console.error('Get payments summary error:', error);
    res.status(500).json({ error: 'Failed to get payments summary' });
  }
});

// Get payments for a booking
router.get('/booking/:bookingId', authenticate, authorize('payments', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId } = req.params;
    const results = await db.select()
      .from(payments)
      .where(eq(payments.bookingId, parseInt(bookingId)))
      .orderBy(desc(payments.createdAt))
      .all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({ error: 'Failed to get payments' });
  }
});

// Create payment
router.post('/', authenticate, authorize('payments', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId, amount, method, date, reference, notes } = req.body;

    const newPayment = await db.insert(payments).values({
      bookingId,
      amount,
      method,
      date,
      reference,
      notes,
    }).returning();

    // Update booking paid amount
    const booking = await db.select().from(bookings).where(eq(bookings.id, bookingId)).get();
    if (booking) {
      const newPaidAmount = booking.paidAmount + amount;
      const newRemainingAmount = booking.totalPrice - newPaidAmount;

      let newStatus = booking.status;
      if (newRemainingAmount <= 0) {
        newStatus = 'paid';
      } else if (newPaidAmount > 0) {
        newStatus = 'partially_paid';
      }

      await db.update(bookings)
        .set({
          paidAmount: newPaidAmount,
          remainingAmount: newRemainingAmount,
          status: newStatus,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(bookings.id, bookingId));
    }

    res.status(201).json({ success: true, data: newPayment[0] });
  } catch (error) {
    console.error('Create payment error:', error);
    res.status(500).json({ error: 'Failed to create payment' });
  }
});

// Get all expenses ✅ (No authorization - accessible by all authenticated users)
router.get('/expenses', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { fromDate = '', toDate = '' } = req.query;

    console.log(`📊 GET /expenses - fromDate: ${fromDate}, toDate: ${toDate}`);

    let query = db.select().from(expenses);

    const conditions = [];
    // ✅ Date filtering (expenses.date is already YYYY-MM-DD format without time)
    if (fromDate) {
      conditions.push(gte(expenses.date, fromDate as string));
      console.log(`📅 Expenses filter from: ${fromDate}`);
    }
    if (toDate) {
      conditions.push(lte(expenses.date, toDate as string));
      console.log(`📅 Expenses filter to: ${toDate}`);
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(expenses.createdAt)).all();

    console.log(`✅ Found ${results.length} expenses`);

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({ error: 'Failed to get expenses' });
  }
});

// Create expense ✅ (No authorization - accessible by all authenticated users)
router.post('/expenses', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId, category, amount, date, notes } = req.body;

    const newExpense = await db.insert(expenses).values({
      bookingId,
      category,
      amount,
      date,
      notes,
    }).returning();

    res.status(201).json({ success: true, data: newExpense[0] });
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({ error: 'Failed to create expense' });
  }
});

// Get petty cash transactions
router.get('/petty-cash', authenticate, authorize('payments', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { fromDate = '', toDate = '', type = '' } = req.query;

    let query = db.select().from(pettyCash);

    const conditions = [];
    if (fromDate) conditions.push(gte(pettyCash.date, fromDate as string));
    if (toDate) conditions.push(lte(pettyCash.date, toDate as string));
    if (type) conditions.push(eq(pettyCash.type, type as any));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(pettyCash.createdAt)).all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get petty cash error:', error);
    res.status(500).json({ error: 'Failed to get petty cash' });
  }
});

// Create petty cash transaction
router.post('/petty-cash', authenticate, authorize('payments', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type, amount, date, reference, notes, employeeId } = req.body;

    const txnCode = generatePettyCashCode();

    const newTxn = await db.insert(pettyCash).values({
      txnCode,
      type,
      amount,
      date,
      reference,
      notes,
      employeeId,
    }).returning();

    res.status(201).json({ success: true, data: newTxn[0] });
  } catch (error) {
    console.error('Create petty cash error:', error);
    res.status(500).json({ error: 'Failed to create petty cash transaction' });
  }
});

// Get petty cash balance
router.get('/petty-cash/balance', authenticate, authorize('payments', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const inTotal = await db.select({ total: sql<number>`COALESCE(SUM(${pettyCash.amount}), 0)` })
      .from(pettyCash)
      .where(eq(pettyCash.type, 'in'))
      .get();

    const outTotal = await db.select({ total: sql<number>`COALESCE(SUM(${pettyCash.amount}), 0)` })
      .from(pettyCash)
      .where(eq(pettyCash.type, 'out'))
      .get();

    const balance = (inTotal?.total || 0) - (outTotal?.total || 0);

    res.json({
      success: true,
      data: {
        totalIn: inTotal?.total || 0,
        totalOut: outTotal?.total || 0,
        balance,
      },
    });
  } catch (error) {
    console.error('Get petty cash balance error:', error);
    res.status(500).json({ error: 'Failed to get balance' });
  }
});

export default router;


