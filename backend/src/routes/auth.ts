import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db/index.js';
import { users, roles, rolePermissions, permissions } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { validate } from '../middleware/validation.js';
import { loginSchema, refreshTokenSchema } from '../validations/auth.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

// Login
router.post('/login', validate(loginSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await db.select().from(users).where(eq(users.email, email)).get();

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    const validPassword = await bcrypt.compare(password, user.passwordHash);

    if (!validPassword) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    // Get role and permissions
    const role = await db.select().from(roles).where(eq(roles.id, user.roleId)).get();
    
    const userPermissions = await db
      .select({
        id: permissions.id,
        module: permissions.module,
        action: permissions.action,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, user.roleId))
      .all();

    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      roleId: user.roleId,
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
      email: user.email,
      roleId: user.roleId,
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          code: user.code,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: role?.name,
          roleId: user.roleId,
          permissions: userPermissions,
          isActive: user.isActive,
        },
        accessToken,
        refreshToken,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Refresh Token
router.post('/refresh', validate(refreshTokenSchema), async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken } = req.body;

    const decoded = verifyRefreshToken(refreshToken);

    const user = await db.select().from(users).where(eq(users.id, decoded.userId)).get();

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Invalid user' });
      return;
    }

    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      roleId: user.roleId,
    });

    res.json({
      success: true,
      data: { accessToken },
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid refresh token' });
  }
});

// Get Current User
router.get('/me', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await db.select().from(users).where(eq(users.id, req.user!.id)).get();
    const role = await db.select().from(roles).where(eq(roles.id, user!.roleId)).get();
    
    const userPermissions = await db
      .select({
        id: permissions.id,
        module: permissions.module,
        action: permissions.action,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, user!.roleId))
      .all();

    res.json({
      success: true,
      data: {
        id: user!.id,
        code: user!.code,
        name: user!.name,
        email: user!.email,
        phone: user!.phone,
        role: role?.name,
        roleId: user!.roleId,
        permissions: userPermissions,
        isActive: user!.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get user' });
  }
});

export default router;



