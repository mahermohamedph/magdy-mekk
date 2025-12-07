import { Router, Response } from 'express';
import { db } from '../db/index.js';
import { roles, permissions, rolePermissions, users } from '../db/schema/index.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { eq, desc, and, sql } from 'drizzle-orm';
import { seedAllPermissions } from '../utils/permissions-seeder.js';

const router = Router();

// Seed permissions (Admin only - for initialization)
router.post('/seed-permissions', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🌱 POST /roles/seed-permissions - Starting permissions seeding...');

    // Only Admin can do this (roleId = 1)
    if (req.user?.roleId !== 1) {
      res.status(403).json({ error: 'Only Admin can seed permissions' });
      return;
    }

    await seedAllPermissions();

    console.log('✅ Permissions seeded successfully');
    res.json({
      success: true,
      message: 'Permissions seeded successfully. Please logout and login again to refresh permissions.'
    });
  } catch (error) {
    console.error('❌ Seed permissions error:', error);
    res.status(500).json({ error: 'Failed to seed permissions' });
  }
});

// Get all roles with permission counts
router.get('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('📊 GET /roles');

    const allRoles = await db.select().from(roles).orderBy(roles.name).all();

    // Enrich with permission counts and user counts
    const enrichedRoles = await Promise.all(
      allRoles.map(async (role) => {
        const permCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(rolePermissions)
          .where(eq(rolePermissions.roleId, role.id))
          .get();

        const userCount = await db
          .select({ count: sql<number>`count(*)` })
          .from(users)
          .where(eq(users.roleId, role.id))
          .get();

        return {
          ...role,
          permissionCount: permCount?.count || 0,
          userCount: userCount?.count || 0,
        };
      })
    );

    res.json({ success: true, data: enrichedRoles });
  } catch (error) {
    console.error('❌ Get roles error:', error);
    res.status(500).json({ error: 'Failed to get roles' });
  }
});

// Get single role with full permissions
router.get('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    console.log(`📊 GET /roles/${id}`);

    const role = await db.select().from(roles).where(eq(roles.id, Number(id))).get();

    if (!role) {
      res.status(404).json({ error: 'Role not found' });
      return;
    }

    // Get all permissions for this role
    const rolePerms = await db
      .select({
        permission: permissions,
      })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, Number(id)))
      .all();

    res.json({
      success: true,
      data: {
        ...role,
        permissions: rolePerms.map(rp => rp.permission),
      },
    });
  } catch (error) {
    console.error('❌ Get role error:', error);
    res.status(500).json({ error: 'Failed to get role' });
  }
});

// Get all available permissions
router.get('/permissions/all', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('📊 GET /roles/permissions/all');

    const allPermissions = await db.select().from(permissions).all();

    // Group by module
    const grouped: Record<string, any[]> = {};

    for (const perm of allPermissions) {
      if (!grouped[perm.module]) {
        grouped[perm.module] = [];
      }
      grouped[perm.module].push(perm);
    }

    res.json({ success: true, data: grouped });
  } catch (error) {
    console.error('❌ Get permissions error:', error);
    res.status(500).json({ error: 'Failed to get permissions' });
  }
});

// Update role permissions
router.put('/:id/permissions', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { permissionIds } = req.body;

    console.log(`✏️ PUT /roles/${id}/permissions`, { permissionIds });

    // Check if role exists
    const role = await db.select().from(roles).where(eq(roles.id, Number(id))).get();
    if (!role) {
      res.status(404).json({ error: 'Role not found' });
      return;
    }

    // Delete all existing permissions for this role
    await db.delete(rolePermissions).where(eq(rolePermissions.roleId, Number(id)));

    // Insert new permissions
    if (permissionIds && Array.isArray(permissionIds) && permissionIds.length > 0) {
      await db.insert(rolePermissions).values(
        permissionIds.map((permId: number) => ({
          roleId: Number(id),
          permissionId: permId,
        }))
      );
    }

    console.log(`✅ Updated permissions for role ${role.name}: ${permissionIds.length} permissions`);

    res.json({ success: true, message: 'Permissions updated' });
  } catch (error) {
    console.error('❌ Update role permissions error:', error);
    res.status(500).json({ error: 'Failed to update permissions' });
  }
});

// Create new role
router.post('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description } = req.body;

    console.log('📝 POST /roles', { name, description });

    if (!name) {
      res.status(400).json({ error: 'Role name is required' });
      return;
    }

    const newRole = await db
      .insert(roles)
      .values({
        name,
        description: description || '',
      })
      .returning();

    console.log(`✅ Role created: ${newRole[0].name}`);

    res.status(201).json({ success: true, data: newRole[0] });
  } catch (error) {
    console.error('❌ Create role error:', error);
    res.status(500).json({ error: 'Failed to create role' });
  }
});

// Update role
router.put('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    console.log(`✏️ PUT /roles/${id}`, { name, description });

    const updated = await db
      .update(roles)
      .set({ name, description })
      .where(eq(roles.id, Number(id)))
      .returning();

    if (!updated.length) {
      res.status(404).json({ error: 'Role not found' });
      return;
    }

    console.log(`✅ Role updated: ${updated[0].name}`);

    res.json({ success: true, data: updated[0] });
  } catch (error) {
    console.error('❌ Update role error:', error);
    res.status(500).json({ error: 'Failed to update role' });
  }
});

// Delete role
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    console.log(`🗑️ DELETE /roles/${id}`);

    // Check if role is Admin
    const role = await db.select().from(roles).where(eq(roles.id, Number(id))).get();

    if (role?.name === 'Admin') {
      res.status(400).json({ error: 'Cannot delete Admin role' });
      return;
    }

    // Check if any users have this role
    const usersWithRole = await db.select().from(users).where(eq(users.roleId, Number(id))).all();

    if (usersWithRole.length > 0) {
      res.status(400).json({
        error: `Cannot delete role: ${usersWithRole.length} users still have this role`
      });
      return;
    }

    // Delete role permissions first (cascade)
    await db.delete(rolePermissions).where(eq(rolePermissions.roleId, Number(id)));

    // Delete role
    await db.delete(roles).where(eq(roles.id, Number(id)));

    console.log(`✅ Role deleted: ${role?.name}`);

    res.json({ success: true, message: 'Role deleted' });
  } catch (error) {
    console.error('❌ Delete role error:', error);
    res.status(500).json({ error: 'Failed to delete role' });
  }
});

export default router;
