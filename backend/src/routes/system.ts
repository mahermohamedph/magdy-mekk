import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { users } from '../db/schema/index.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { desc } from 'drizzle-orm';

const router = Router();

// Get all users (for dropdowns)
router.get('/users', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const allUsers = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        roleId: users.roleId,
        isActive: users.isActive,
      })
      .from(users)
      .orderBy(desc(users.name))
      .all();

    res.json({ success: true, data: allUsers });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
});

export default router;


