import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { tasks, users } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, and, like, desc } from 'drizzle-orm';

const router = Router();

// Get all tasks
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, search } = req.query;

    let query = db
      .select({
        task: tasks,
        assignedUser: users,
      })
      .from(tasks)
      .leftJoin(users, eq(tasks.assignedTo, users.id));

    const conditions = [];
    if (status) conditions.push(eq(tasks.status, status as any));
    if (search) conditions.push(like(tasks.title, `%${search}%`));

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    const results = await query.orderBy(desc(tasks.createdAt)).all();

    res.json({ success: true, data: results });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({ error: 'Failed to get tasks' });
  }
});

// Get single task
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await db
      .select({
        task: tasks,
        assignedUser: users,
      })
      .from(tasks)
      .leftJoin(users, eq(tasks.assignedTo, users.id))
      .where(eq(tasks.id, Number(id)))
      .get();

    if (!result) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({ error: 'Failed to get task' });
  }
});

// Create task
router.post('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, dueDate, assignedTo, relatedBookingId, status } = req.body;

    const newTask = await db.insert(tasks).values({
      title,
      description,
      dueDate,
      assignedTo: assignedTo || null,
      relatedBookingId: relatedBookingId || null,
      status: status || 'pending',
    }).returning();

    res.status(201).json({ success: true, data: newTask[0] });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Update task
router.put('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, dueDate, assignedTo, relatedBookingId, status } = req.body;

    const updated = await db
      .update(tasks)
      .set({
        title,
        description,
        dueDate,
        assignedTo,
        relatedBookingId,
        status,
      })
      .where(eq(tasks.id, Number(id)))
      .returning();

    if (!updated.length) {
      res.status(404).json({ error: 'Task not found' });
      return;
    }

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Delete task
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    await db.delete(tasks).where(eq(tasks.id, Number(id)));

    res.json({ success: true, message: 'Task deleted' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

export default router;


