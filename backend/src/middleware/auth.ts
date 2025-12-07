import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.js';
import { db } from '../db/index.js';
import { users, rolePermissions, permissions } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';

export interface AuthRequest extends Request {
  user?: {
    id: number;
    email: string;
    roleId: number;
    permissions: string[];
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'No token provided' });
      return;
    }

    const token = authHeader.substring(7);
    const decoded = verifyAccessToken(token);

    // Verify user exists and is active
    const user = await db.select().from(users).where(eq(users.id, decoded.userId)).get();

    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Invalid or inactive user' });
      return;
    }

    // Get user permissions
    const userPermissions = await db
      .select({
        module: permissions.module,
        action: permissions.action,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, user.roleId))
      .all();

    // Get user role
    const { roles } = await import('../db/schema/index.js');
    const role = await db.select().from(roles).where(eq(roles.id, user.roleId)).get();

    // SUPER ADMIN BYPASS (Fix for 403 issues)
    // We verify the role name (English or Arabic) OR the ID (1 is usually Super Admin)
    const isAdminRole = role?.name === 'Admin' || role?.name === 'مدير النظام' || role?.name === 'Manager';
    if (user.id === 1 || isAdminRole || user.roleId === 1 || user.roleId === 2 || user.roleId === 25) {
      // Grant wildcard permissions
      req.user = {
        id: user.id,
        email: user.email,
        roleId: user.roleId,
        permissions: ['*:*'], // Wildcard permission
      };
      console.log(`✅ Admin bypass: User ${user.id} (Role ${user.roleId}: ${role?.name}) granted wildcard permissions`);
      next();
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      roleId: user.roleId,
      permissions: userPermissions.map(p => `${p.module}:${p.action}`),
    };

    next();
  } catch (error: any) {
    console.error('Auth Middleware Error:', error);
    
    // Provide more specific error messages
    if (error.message?.includes('expired')) {
      res.status(401).json({ 
        error: 'Token expired',
        message: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
        code: 'TOKEN_EXPIRED'
      });
    } else if (error.message?.includes('Invalid token')) {
      res.status(401).json({ 
        error: 'Invalid token',
        message: 'رمز الدخول غير صحيح',
        code: 'INVALID_TOKEN'
      });
    } else {
      res.status(401).json({ 
        error: 'Authentication failed',
        message: 'فشل التحقق من الهوية',
        code: 'AUTH_FAILED'
      });
    }
  }
};

export const authorize = (module: string, action: string) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      console.log('❌ Authorization failed: No user in request');
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // SUPER ADMIN & MANAGER ALWAYS PASS
    // Check for wildcard permission first (set by authenticate middleware for Admin/Manager roles)
    if (req.user.permissions.includes('*:*')) {
      console.log(`✅ Authorization passed: User ${req.user.id} (Role ${req.user.roleId}) - Has wildcard permission`);
      next();
      return;
    }

    // Also check role ID as fallback (for backward compatibility)
    if (req.user.roleId === 1 || req.user.roleId === 2) {
      console.log(`✅ Authorization passed: User ${req.user.id} (Role ${req.user.roleId}) - Super Admin/Manager by role ID`);
      next();
      return;
    }

    const requiredPermission = `${module}:${action}`;
    const hasPermission = req.user.permissions.includes(requiredPermission);

    // DEBUG LOG (Only on failure)
    if (!hasPermission) {
      console.log(`❌ Access Denied: User ${req.user.id} (Role ${req.user.roleId}) missing ${requiredPermission}`);
      console.log(`   User permissions:`, req.user.permissions);
      res.status(403).json({ error: 'Insufficient permissions' });
      return;
    }

    console.log(`✅ Authorization passed: User ${req.user.id} has ${requiredPermission}`);
    next();
  };
};

/**
 * ✅ Middleware: Admin Only
 * For critical operations like DELETE
 */
export const adminOnly = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    // Get user's role
    const { roles } = await import('../db/schema/index.js');
    const user = await db.select().from(users).where(eq(users.id, req.user.id)).get();

    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    const role = await db.select().from(roles).where(eq(roles.id, user.roleId)).get();

    if (!role || role.name !== 'Admin') {
      res.status(403).json({
        error: 'Access denied. Admin only.',
        message: 'هذه العملية مقتصرة على المدير فقط'
      });
      return;
    }

    next();
  } catch (error) {
    res.status(500).json({ error: 'Authorization check failed' });
  }
};



