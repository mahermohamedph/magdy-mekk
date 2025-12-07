import { db } from './db/index.js';
import { users, roles } from './db/schema/index.js';
import { eq } from 'drizzle-orm';

async function fixAdminRole() {
    console.log('🔧 Fixing Admin User Role...');

    try {
        // 1. Get the correct Admin Role ID
        const adminRole = await db.select().from(roles).where(eq(roles.name, 'Admin')).get();

        if (!adminRole) {
            console.error('❌ Admin role not found!');
            process.exit(1);
        }

        console.log(`✅ Found Admin Role: ID = ${adminRole.id}`);

        // 2. Get the Admin User (usually ID 1)
        const adminUser = await db.select().from(users).where(eq(users.id, 1)).get();

        if (!adminUser) {
            console.error('❌ Admin user (ID 1) not found!');
            // Try finding by email
            const adminByEmail = await db.select().from(users).where(eq(users.email, 'admin@example.com')).get();
            if (adminByEmail) {
                console.log(`✅ Found Admin by email: ID = ${adminByEmail.id}`);
                await updateUserRole(adminByEmail.id, adminRole.id);
            } else {
                console.error('❌ Admin user not found by ID or Email!');
            }
        } else {
            console.log(`✅ Found Admin User: ID = ${adminUser.id}, Current Role ID = ${adminUser.roleId}`);
            await updateUserRole(adminUser.id, adminRole.id);
        }

    } catch (error) {
        console.error('❌ Error:', error);
    }
}

async function updateUserRole(userId: number, roleId: number) {
    if (roleId === 1) {
        console.log('⚠️ Admin Role ID is already 1. No update needed if user has role 1.');
        // But we force update just in case
    }

    await db.update(users)
        .set({ roleId: roleId })
        .where(eq(users.id, userId))
        .execute();

    console.log(`🎉 Successfully updated User ${userId} to Role ${roleId}`);
}

fixAdminRole();
