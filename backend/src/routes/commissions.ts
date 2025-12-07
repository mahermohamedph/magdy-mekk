import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { commissions, bookings, partners } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, gte, lte, sql, desc } from 'drizzle-orm';

const router = Router();

// Get all commissions
router.get('/', authenticate, authorize('partners', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to, partnerId, mode } = req.query;

    let query = db
      .select({
        commission: commissions,
        booking: bookings,
        partner: partners,
      })
      .from(commissions)
      .leftJoin(bookings, eq(commissions.bookingId, bookings.id))
      .leftJoin(partners, eq(commissions.partnerId, partners.id));

    const conditions = [];
    if (from) conditions.push(gte(commissions.createdAt, from as string));
    if (to) conditions.push(lte(commissions.createdAt, to as string));
    if (partnerId) conditions.push(eq(commissions.partnerId, Number(partnerId)));
    if (mode) conditions.push(eq(commissions.mode, mode as any));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(commissions.createdAt)).all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get commissions error:', error);
    res.status(500).json({ error: 'Failed to get commissions' });
  }
});

// Get commissions summary
router.get('/summary', authenticate, authorize('partners', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    const inConditions = [eq(commissions.mode, 'in')];
    const outConditions = [eq(commissions.mode, 'out')];

    if (from && to) {
      inConditions.push(
        gte(commissions.createdAt, from as string),
        lte(commissions.createdAt, to as string)
      );
      outConditions.push(
        gte(commissions.createdAt, from as string),
        lte(commissions.createdAt, to as string)
      );
    }

    const inQuery = db.select({ total: sql<number>`COALESCE(SUM(${commissions.amount}), 0)` })
      .from(commissions)
      .where(and(...inConditions));

    const outQuery = db.select({ total: sql<number>`COALESCE(SUM(${commissions.amount}), 0)` })
      .from(commissions)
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
    console.error('Get commissions summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

// Create commission
router.post('/', authenticate, authorize('partners', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { bookingId, partnerId, mode, basis, rate, amount, isSettled, settledDate, notes } = req.body;

    const newCommission = await db.insert(commissions).values({
      bookingId,
      partnerId,
      mode,
      basis,
      rate,
      amount,
      isSettled: isSettled || false,
      settledDate,
      notes,
    }).returning();

    res.status(201).json({ success: true, data: newCommission[0] });
  } catch (error) {
    console.error('Create commission error:', error);
    res.status(500).json({ error: 'Failed to create commission' });
  }
});

// Update commission
router.put('/:id', authenticate, authorize('partners', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { isSettled, settledDate, notes } = req.body;

    const updated = await db
      .update(commissions)
      .set({
        isSettled,
        settledDate,
        notes,
      })
      .where(eq(commissions.id, Number(id)))
      .returning();

    if (!updated.length) {
      res.status(404).json({ error: 'Commission not found' });
      return;
    }

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update commission error:', error);
    res.status(500).json({ error: 'Failed to update commission' });
  }
});

// Delete commission
router.delete('/:id', authenticate, authorize('partners', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await db.delete(commissions).where(eq(commissions.id, Number(id)));

    res.json({ success: true, message: 'Commission deleted' });
  } catch (error) {
    console.error('Delete commission error:', error);
    res.status(500).json({ error: 'Failed to delete commission' });
  }
});

export default router;


