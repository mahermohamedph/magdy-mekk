import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { users, roles } from '../db/schema/index.js';
import { authenticate, authorize, AuthRequest } from '../middleware/auth.js';
import { eq, desc } from 'drizzle-orm';
import bcrypt from 'bcryptjs';

const router = Router();

// Get all users
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('📊 GET /users - User ID:', req.user?.id, 'Role:', req.user?.roleId);

    // Get all users
    const allUsers = await db.select().from(users).orderBy(desc(users.createdAt)).all();

    // Enrich with roles
    const results = await Promise.all(
      allUsers.map(async (user) => {
        const role = await db.select().from(roles).where(eq(roles.id, user.roleId)).get();
        return { user, role };
      })
    );

    console.log(`✅ Returned ${results.length} users`);
    res.json({ success: true, data: results });
  } catch (error) {
    console.error('❌ Get users error:', error);
    console.error('Error details:', error);
    res.status(500).json({
      error: 'Failed to get users',
      details: (error as Error).message,
      stack: process.env.NODE_ENV === 'development' ? (error as Error).stack : undefined
    });
  }
});

// Get single user
router.get('/:id', authenticate, authorize('settings', 'view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await db
      .select({
        user: users,
        role: roles,
      })
      .from(users)
      .leftJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, Number(id)))
      .get();

    if (!result) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// Create user
// Create user
router.post('/', authenticate, authorize('settings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {

    console.log('📝 POST /users - Request Body:', JSON.stringify(req.body, null, 2));
    const { name, email, password, roleId, phone, isActive } = req.body;

    // Validate required fields
    if (!name || !email || !password || !roleId) {
      console.error('❌ Missing required fields');
      res.status(400).json({ error: 'Missing required fields: name, email, password, roleId' });
      return;
    }

    // Check if email exists
    const existingUser = await db.select().from(users).where(eq(users.email, email)).get();
    if (existingUser) {
      console.error('❌ Email already exists:', email);
      res.status(400).json({ error: 'Email already exists' });
      return;
    }

    // Validate role exists
    const roleIdNum = Number(roleId);
    if (isNaN(roleIdNum)) {
      console.error('❌ Invalid roleId (NaN):', roleId);
      res.status(400).json({ error: 'Invalid role ID format' });
      return;
    }

    const roleExists = await db.select().from(roles).where(eq(roles.id, roleIdNum)).get();
    if (!roleExists) {
      console.error('❌ Role not found:', roleIdNum);
      res.status(400).json({ error: 'Invalid role ID' });
      return;
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const passwordHash = await bcrypt.hash(password, 10);

    // Generate user code (Find last code and increment)
    console.log('🔍 Generating user code...');
    const lastUser = await db.select().from(users).orderBy(desc(users.code)).limit(1).get();

    let nextCodeNum = 1;
    if (lastUser && lastUser.code && lastUser.code.startsWith('U-')) {
      const parts = lastUser.code.split('-');
      if (parts.length === 2) {
        const lastNum = parseInt(parts[1]);
        if (!isNaN(lastNum)) {
          nextCodeNum = lastNum + 1;
        }
      }
    }
    const code = `U-${String(nextCodeNum).padStart(3, '0')}`;
    console.log('✅ New code generated:', code);

    // Prepare values
    const isActiveBool = isActive === true || isActive === 'true' || isActive === 1;

    console.log('💾 Inserting user into DB...', {
      code, name, email, roleId: roleIdNum, isActive: isActiveBool
    });

    const newUser = await db
      .insert(users)
      .values({
        code,
        name,
        email,
        passwordHash,
        roleId: roleIdNum,
        phone: phone || null,
        isActive: isActiveBool,
      })
      .returning();

    if (!newUser || newUser.length === 0) {
      throw new Error('Database insert returned no result');
    }

    console.log('✅ User inserted successfully');

    // Remove password from response
    const { passwordHash: _, ...userWithoutPassword } = newUser[0];

    console.log('✅ User created successfully:', userWithoutPassword.code);
    res.status(201).json({ success: true, data: userWithoutPassword });
  } catch (error) {
    console.error('❌ Create user error:', error);

    // Write error to file
    try {
      const fs = await import('fs');
      const path = await import('path');
      const logPath = path.join(process.cwd(), 'error_log.txt');
      const errorLog = `
--------------------------------------------------
Date: ${new Date().toISOString()}
Error: ${(error as Error).message}
Stack: ${(error as Error).stack}
Request Body: ${JSON.stringify(req.body, null, 2)}
--------------------------------------------------
`;
      fs.appendFileSync(logPath, errorLog);
      console.log('🔥 Error logged to error_log.txt');
    } catch (logError) {
      console.error('Failed to write to error log:', logError);
    }

    res.status(500).json({
      error: 'Failed to create user',
      details: (error as Error).message,
      stack: process.env.NODE_ENV === 'development' ? (error as Error).stack : undefined
    });
  }
});

// Update user
router.put('/:id', authenticate, authorize('settings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('✏️ PUT /users/:id - Updating user:', req.params.id, req.body);
    const { id } = req.params;
    const { name, email, password, roleId, phone, isActive } = req.body;

    const updateData: any = {
      name,
      email,
      roleId: roleId ? Number(roleId) : undefined,
      phone,
      isActive,
      updatedAt: new Date().toISOString(),
    };

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    // If password provided, hash it
    if (password && password.trim() !== '') {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    const updated = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, Number(id)))
      .returning();

    if (!updated.length) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const { passwordHash: _, ...userWithoutPassword } = updated[0];

    console.log('✅ User updated successfully:', userWithoutPassword.code);
    res.json({ success: true, data: userWithoutPassword });
  } catch (error) {
    console.error('❌ Update user error:', error);
    console.error('Error details:', error);
    res.status(500).json({
      error: 'Failed to update user',
      details: (error as Error).message
    });
  }
});

// Delete user
router.delete('/:id', authenticate, authorize('settings', 'update'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Prevent deleting own account
    if (req.user?.id === Number(id)) {
      res.status(400).json({ error: 'Cannot delete your own account' });
      return;
    }

    await db.delete(users).where(eq(users.id, Number(id)));

    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

// Toggle user status
router.patch('/:id/toggle-status', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await db.select().from(users).where(eq(users.id, Number(id))).get();

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    const updated = await db
      .update(users)
      .set({ isActive: !user.isActive })
      .where(eq(users.id, Number(id)))
      .returning();

    const { passwordHash: _, ...userWithoutPassword } = updated[0];

    res.json({ success: true, data: userWithoutPassword });
  } catch (error) {
    console.error('Toggle user status error:', error);
    res.status(500).json({ error: 'Failed to toggle user status' });
  }
});

export default router;

