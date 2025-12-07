import { db } from './db/index.js';
import { roles, permissions, rolePermissions, users } from './db/schema/index.js';
import { eq, inArray, sql } from 'drizzle-orm';
import { seedAllPermissions } from './utils/permissions-seeder.js';

async function fixDatabase() {
    console.log('🔧 Starting Database Fix & Cleanup...');

    try {
        // Disable FKs temporarily
        await db.run(sql`PRAGMA foreign_keys = OFF`);

        // 1. Clean Permissions & RolePermissions
        console.log('🧹 Cleaning permissions tables...');
        await db.delete(rolePermissions).execute();
        await db.delete(permissions).execute();
        console.log('✅ Permissions tables cleared.');

        // 2. Fix Duplicate Roles
        console.log('🧹 Fixing duplicate roles...');
        const allRoles = await db.select().from(roles).all();

        // Group roles by name
        const rolesByName: Record<string, typeof allRoles> = {};
        for (const role of allRoles) {
            if (!rolesByName[role.name]) {
                rolesByName[role.name] = [];
            }
            rolesByName[role.name].push(role);
        }

        for (const [name, roleList] of Object.entries(rolesByName)) {
            if (roleList.length > 1) {
                console.log(`⚠️ Found ${roleList.length} duplicates for role: ${name}`);

                // Keep the first one (or the one with ID 1 if exists)
                const keepRole = roleList.find(r => r.id === 1) || roleList[0];
                const rolesToDelete = roleList.filter(r => r.id !== keepRole.id);

                console.log(`   ✅ Keeping ID: ${keepRole.id}, Deleting IDs: ${rolesToDelete.map(r => r.id).join(', ')}`);

                // Update users to point to the kept role
                for (const deleteRole of rolesToDelete) {
                    await db.update(users)
                        .set({ roleId: keepRole.id })
                        .where(eq(users.roleId, deleteRole.id))
                        .execute();
                }

                // Delete duplicate roles
                for (const deleteRole of rolesToDelete) {
                    await db.delete(roles)
                        .where(eq(roles.id, deleteRole.id))
                        .execute();
                }
            }
        }
        console.log('✅ Roles deduplicated.');

        // 3. Ensure Standard Roles Exist
        const standardRoles = [
            { name: 'Admin', description: 'مدير النظام - صلاحيات كاملة' },
            { name: 'Manager', description: 'مدير - صلاحيات إدارية' },
            { name: 'Accountant', description: 'محاسب - إدارة المالية' },
            { name: 'Sales', description: 'موظف مبيعات' },
            { name: 'Operations', description: 'موظف عمليات' },
            { name: 'Partner', description: 'شريك' },
            { name: 'Sales_Manager', description: 'مدير المبيعات' },
            { name: 'B2B_Specialist', description: 'متخصص حجوزات الشركات' },
            { name: 'B2B_Manager', description: 'مدير حجوزات الشركات' },
        ];

        for (const roleDef of standardRoles) {
            const existing = await db.select().from(roles).where(eq(roles.name, roleDef.name)).get();
            if (!existing) {
                console.log(`➕ Creating missing role: ${roleDef.name}`);
                await db.insert(roles).values(roleDef).execute();
            }
        }

        // 4. Seed Permissions
        console.log('🚀 Seeding permissions...');
        await seedAllPermissions();

        // Re-enable FKs
        await db.run(sql`PRAGMA foreign_keys = ON`);

        console.log('✨ Database fixed and permissions updated successfully!');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error fixing database:', error);
        process.exit(1);
    }
}

fixDatabase();
