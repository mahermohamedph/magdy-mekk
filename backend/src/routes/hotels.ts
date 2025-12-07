import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { hotels, partners } from '../db/schema/index.js';
import { eq, desc, sql } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get all hotels
router.get('/', authenticate, authorize('hotels', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { city = '' } = req.query;

    let query = db.select({
      hotel: hotels,
      supplier: partners,
    })
      .from(hotels)
      .leftJoin(partners, eq(hotels.supplierPartnerId, partners.id));

    if (city) {
      query = query.where(eq(hotels.city, city as string)) as any;
    }

    const results = await query.orderBy(desc(hotels.createdAt)).all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get hotels error:', error);
    res.status(500).json({ error: 'Failed to get hotels' });
  }
});

// Get hotel by ID
router.get('/:id', authenticate, authorize('hotels', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const hotel = await db.select().from(hotels).where(eq(hotels.id, parseInt(id))).get();

    if (!hotel) {
      res.status(404).json({ error: 'Hotel not found' });
      return;
    }

    res.json({ success: true, data: hotel });
  } catch (error) {
    console.error('Get hotel error:', error);
    res.status(500).json({ error: 'Failed to get hotel' });
  }
});

// Create hotel
router.post('/', authenticate, authorize('hotels', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, city, stars, supplierPartnerId, address, notes } = req.body;

    const newHotel = await db.insert(hotels).values({
      name,
      city,
      stars,
      supplierPartnerId,
      address,
      notes,
    }).returning();

    res.status(201).json({ success: true, data: newHotel[0] });
  } catch (error) {
    console.error('Create hotel error:', error);
    res.status(500).json({ error: 'Failed to create hotel' });
  }
});

// Update hotel
router.put('/:id', authenticate, authorize('hotels', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, city, stars, supplierPartnerId, address, notes } = req.body;

    const updated = await db.update(hotels)
      .set({ name, city, stars, supplierPartnerId, address, notes })
      .where(eq(hotels.id, parseInt(id)))
      .returning();

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update hotel error:', error);
    res.status(500).json({ error: 'Failed to update hotel' });
  }
});

// Delete hotel
router.delete('/:id', authenticate, authorize('hotels', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await db.delete(hotels).where(eq(hotels.id, parseInt(id)));
    res.json({ success: true, message: 'Hotel deleted' });
  } catch (error) {
    console.error('Delete hotel error:', error);
    res.status(500).json({ error: 'Failed to delete hotel' });
  }
});

export default router;



