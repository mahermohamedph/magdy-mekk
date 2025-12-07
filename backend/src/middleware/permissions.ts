import { Request, Response, NextFunction } from 'express';
import { db } from '../db/index.js';
import { permissions, rolePermissions } from '../db/schema/index.js';
import { eq, and } from 'drizzle-orm';

interface AuthRequest extends Request {
    user?: {
        id: number;
        roleId: number;
        role?: string;
    };
}

/**
 * Middleware للتحقق من صلاحيات المستخدم
 * @param module - اسم الـ Module (مثل: customers, bookings, etc.)
 * @param action - نوع العملية (read, create, update, delete)
 */
export function authorize(module: string, action: string) {
    return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
        try {
            const user = req.user;

            if (!user) {
                res.status(401).json({ error: 'Unauthorized - No user found' });
                return;
            }

            // Admin has all permissions
            if (user.role === 'Admin') {
                next();
                return;
            }

            // Check if user has the required permission
            const userPermissions = await db
                .select({
                    module: permissions.module,
                    action: permissions.action,
                })
                .from(rolePermissions)
                .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
                .where(eq(rolePermissions.roleId, user.roleId))
                .all();

            const hasPermission = userPermissions.some(
                (p) => p.module === module && p.action === action
            );

            if (!hasPermission) {
                res.status(403).json({
                    error: 'Forbidden - Insufficient permissions',
                    required: `${module}:${action}`,
                });
                return;
            }

            next();
        } catch (error) {
            console.error('Authorization error:', error);
            res.status(500).json({ error: 'Authorization check failed' });
        }
    };
}

/**
 * Check if user has any of the specified permissions
 */
export function authorizeAny(permissionPairs: Array<{ module: string; action: string }>) {
    return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
        try {
            const user = req.user;

            if (!user) {
                res.status(401).json({ error: 'Unauthorized - No user found' });
                return;
            }

            // Admin has all permissions
            if (user.role === 'Admin') {
                next();
                return;
            }

            // Check if user has any of the required permissions
            const userPermissions = await db
                .select({
                    module: permissions.module,
                    action: permissions.action,
                })
                .from(rolePermissions)
                .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
                .where(eq(rolePermissions.roleId, user.roleId))
                .all();

            const hasAnyPermission = permissionPairs.some((required) =>
                userPermissions.some(
                    (p) => p.module === required.module && p.action === required.action
                )
            );

            if (!hasAnyPermission) {
                res.status(403).json({
                    error: 'Forbidden - Insufficient permissions',
                    required: permissionPairs.map(p => `${p.module}:${p.action}`).join(' OR '),
                });
                return;
            }

            next();
        } catch (error) {
            console.error('Authorization error:', error);
            res.status(500).json({ error: 'Authorization check failed' });
        }
    };
}
