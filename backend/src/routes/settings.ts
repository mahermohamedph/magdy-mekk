import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { settings } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get all settings
router.get('/', authenticate, authorize('settings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category = '' } = req.query;

    let query = db.select().from(settings);

    if (category) {
      query = query.where(eq(settings.category, category as string)) as any;
    }

    const results = await query.all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

// Update setting
router.put('/:key', authenticate, authorize('settings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    const updated = await db.update(settings)
      .set({
        value,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(settings.key, key))
      .returning();

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ error: 'Failed to update setting' });
  }
});

export default router;



