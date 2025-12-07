import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { notifications } from '../db/schema/index.js';
import { eq, desc, sql, and } from 'drizzle-orm';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get user notifications
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.user || !req.user.id) {
      res.status(401).json({ error: 'User not authenticated' });
      return;
    }

    const { unread = '' } = req.query;

    // Build WHERE conditions properly
    const conditions = [eq(notifications.userId, req.user.id)];
    
    if (unread === 'true') {
      conditions.push(eq(notifications.read, false));
    }

    const results = await db.select()
      .from(notifications)
      .where(and(...conditions))
      .orderBy(desc(notifications.createdAt))
      .limit(50)
      .all();

    res.json({ success: true, data: results });
  } catch (error: any) {
    console.error('Get notifications error:', error);
    res.status(500).json({ 
      error: 'Failed to get notifications',
      message: error.message || 'Unknown error'
    });
  }
});

// Mark notification as read
router.put('/:id/read', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, parseInt(id)));

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark notification read error:', error);
    res.status(500).json({ error: 'Failed to mark notification as read' });
  }
});

// Mark all as read
router.put('/read-all', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.userId, req.user!.id));

    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark all read error:', error);
    res.status(500).json({ error: 'Failed to mark all as read' });
  }
});

// Delete notification
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await db.delete(notifications)
      .where(eq(notifications.id, parseInt(id)));

    res.json({ success: true, message: 'Notification deleted' });
  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({ error: 'Failed to delete notification' });
  }
});

// Get unread count
router.get('/count/unread', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const count = await db.select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(
        eq(notifications.userId, req.user!.id),
        eq(notifications.read, false)
      ))
      .get();

    res.json({ success: true, data: { count: count?.count || 0 } });
  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({ error: 'Failed to get unread count' });
  }
});

// Create notification (internal use)
export const createNotification = async (data: {
  type: string;
  title: string;
  body: string;
  userId?: number;
  relatedBookingId?: number;
  priority?: 'low' | 'medium' | 'high';
}) => {
  try {
    await db.insert(notifications).values({
      ...data,
      priority: data.priority || 'medium',
    });
  } catch (error) {
    console.error('Create notification error:', error);
  }
};

// Mark all as read
router.put('/mark-all-read', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await db.update(notifications)
      .set({ read: true, updatedAt: new Date().toISOString() })
      .where(
        and(
          eq(notifications.userId, req.user!.id),
          eq(notifications.read, false)
        )
      );

    res.json({ success: true, message: 'تم تعليم جميع الإشعارات كمقروءة' });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({ error: 'Failed to mark all as read' });
  }
});

export default router;


