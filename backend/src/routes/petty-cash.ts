import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { pettyCash } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';

const router = Router();

// Generate petty cash code
const generatePettyCashCode = (): string => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const random = String(Math.floor(Math.random() * 10000)).padStart(4, '0');
  return `PC-${year}${month}-${random}`;
};

// Get petty cash transactions
router.get('/', authenticate, authorize('payments', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to, type } = req.query;

    let query = db.select().from(pettyCash);

    const conditions = [];
    if (from) conditions.push(gte(pettyCash.date, from as string));
    if (to) conditions.push(lte(pettyCash.date, to as string));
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

// Get petty cash summary
router.get('/summary', authenticate, authorize('payments', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    const inConditions = [eq(pettyCash.type, 'in')];
    const outConditions = [eq(pettyCash.type, 'out')];

    if (from && to) {
      inConditions.push(
        gte(pettyCash.date, from as string),
        lte(pettyCash.date, to as string)
      );
      outConditions.push(
        gte(pettyCash.date, from as string),
        lte(pettyCash.date, to as string)
      );
    }

    const inQuery = db.select({ total: sql<number>`COALESCE(SUM(${pettyCash.amount}), 0)` })
      .from(pettyCash)
      .where(and(...inConditions));

    const outQuery = db.select({ total: sql<number>`COALESCE(SUM(${pettyCash.amount}), 0)` })
      .from(pettyCash)
      .where(and(...outConditions));

    const inTotal = await inQuery.get();
    const outTotal = await outQuery.get();

    const totalIn = inTotal?.total || 0;
    const totalOut = outTotal?.total || 0;
    const net = totalIn - totalOut;

    res.json({
      success: true,
      data: {
        totalIn,
        totalOut,
        net,
      },
    });
  } catch (error) {
    console.error('Get petty cash summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

// Create petty cash transaction
router.post('/', authenticate, authorize('payments', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type, amount, date, ref, notes, employeeId } = req.body;

    const txnCode = generatePettyCashCode();

    const newTxn = await db.insert(pettyCash).values({
      txnCode,
      type,
      amount,
      date,
      reference: ref,
      notes,
      employeeId,
    }).returning();

    res.status(201).json({ success: true, data: newTxn[0] });
  } catch (error) {
    console.error('Create petty cash error:', error);
    res.status(500).json({ error: 'Failed to create petty cash transaction' });
  }
});

// Delete petty cash transaction
router.delete('/:id', authenticate, authorize('payments', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await db.delete(pettyCash).where(eq(pettyCash.id, Number(id)));

    res.json({ success: true, message: 'Transaction deleted' });
  } catch (error) {
    console.error('Delete petty cash error:', error);
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
});

export default router;


