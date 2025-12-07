import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { packages as packagesSchema, hotels } from '../db/schema/index.js';
import { eq, desc } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get all packages
router.get('/', authenticate, authorize('packages', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { active = '' } = req.query;

    let query = db.select({
      package: packagesSchema,
      hotel: hotels,
    })
      .from(packagesSchema)
      .leftJoin(hotels, eq(packagesSchema.hotelId, hotels.id));

    if (active === 'true') {
      query = query.where(eq(packagesSchema.isActive, true)) as any;
    }

    const results = await query.orderBy(desc(packagesSchema.createdAt)).all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get packages error:', error);
    res.status(500).json({ error: 'Failed to get packages' });
  }
});

// Get package by ID
router.get('/:id', authenticate, authorize('packages', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const result = await db.select({
      package: packagesSchema,
      hotel: hotels,
    })
      .from(packagesSchema)
      .leftJoin(hotels, eq(packagesSchema.hotelId, hotels.id))
      .where(eq(packagesSchema.id, parseInt(id)))
      .get();

    if (!result) {
      res.status(404).json({ error: 'Package not found' });
      return;
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get package error:', error);
    res.status(500).json({ error: 'Failed to get package' });
  }
});

// Create package
router.post('/', authenticate, authorize('packages', 'create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, city, nights, basePricePerPerson, hotelId, includes, excludes, isActive } = req.body;

    // Generate package code
    const count = await db.select().from(packagesSchema).all();
    const packageCode = `PKG-${(count.length + 1).toString().padStart(3, '0')}`;

    const newPackage = await db.insert(packagesSchema).values({
      packageCode,
      title,
      city,
      nights,
      basePricePerPerson,
      hotelId,
      includes,
      excludes,
      isActive: isActive ?? true,
    }).returning();

    res.status(201).json({ success: true, data: newPackage[0] });
  } catch (error) {
    console.error('Create package error:', error);
    res.status(500).json({ error: 'Failed to create package' });
  }
});

// Update package
router.put('/:id', authenticate, authorize('packages', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, city, nights, basePricePerPerson, hotelId, includes, excludes, isActive } = req.body;

    const updated = await db.update(packagesSchema)
      .set({
        title,
        city,
        nights,
        basePricePerPerson,
        hotelId,
        includes,
        excludes,
        isActive,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(packagesSchema.id, parseInt(id)))
      .returning();

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update package error:', error);
    res.status(500).json({ error: 'Failed to update package' });
  }
});

// Delete package
router.delete('/:id', authenticate, authorize('packages', 'delete'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await db.delete(packagesSchema).where(eq(packagesSchema.id, parseInt(id)));
    res.json({ success: true, message: 'Package deleted' });
  } catch (error) {
    console.error('Delete package error:', error);
    res.status(500).json({ error: 'Failed to delete package' });
  }
});

export default router;



