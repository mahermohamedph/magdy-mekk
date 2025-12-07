import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { partners } from '../db/schema/index.js';
import { eq, desc, sql } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { generatePartnerCode } from '../utils/code-generator.js';

const router = Router();

// Get all partners
router.get('/', authenticate, authorize('partners', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type = '' } = req.query;

    let query = db.select().from(partners);

    if (type) {
      query = query.where(eq(partners.type, type as any)) as any;
    }

    const results = await query.orderBy(desc(partners.createdAt)).all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get partners error:', error);
    res.status(500).json({ error: 'Failed to get partners' });
  }
});

// Get partner by ID
router.get('/:id', authenticate, authorize('partners', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const partner = await db.select().from(partners).where(eq(partners.id, parseInt(id))).get();

    if (!partner) {
      res.status(404).json({ error: 'Partner not found' });
      return;
    }

    res.json({ success: true, data: partner });
  } catch (error) {
    console.error('Get partner error:', error);
    res.status(500).json({ error: 'Failed to get partner' });
  }
});

// Create partner
router.post('/', authenticate, authorize('partners', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type, name, phones, commissionType, commissionValue, notes } = req.body;

    const partnerCode = generatePartnerCode();

    const newPartner = await db.insert(partners).values({
      partnerCode,
      type,
      name,
      phones,
      commissionType,
      commissionValue,
      notes,
    }).returning();

    res.status(201).json({ success: true, data: newPartner[0] });
  } catch (error) {
    console.error('Create partner error:', error);
    res.status(500).json({ error: 'Failed to create partner' });
  }
});

// Update partner
router.put('/:id', authenticate, authorize('partners', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { type, name, phones, commissionType, commissionValue, notes } = req.body;

    const updated = await db.update(partners)
      .set({
        type,
        name,
        phones,
        commissionType,
        commissionValue,
        notes,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(partners.id, parseInt(id)))
      .returning();

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update partner error:', error);
    res.status(500).json({ error: 'Failed to update partner' });
  }
});

// Delete partner
router.delete('/:id', authenticate, authorize('partners', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await db.delete(partners).where(eq(partners.id, parseInt(id)));
    res.json({ success: true, message: 'Partner deleted' });
  } catch (error) {
    console.error('Delete partner error:', error);
    res.status(500).json({ error: 'Failed to delete partner' });
  }
});

export default router;



