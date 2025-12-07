import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data/app.db');
const db = new Database(dbPath);

console.log('Seeding companies permissions...');

try {
    // 1. Ensure Admin Role Exists (ID 25 based on user data)
    db.prepare("INSERT OR IGNORE INTO roles (id, name, description) VALUES (25, 'Admin', 'Administrator')").run();

    const adminRoleId = 25;

    // 2. Define Permissions
    const permissions = [
        { module: 'companies', action: 'read', description: 'View companies' },
        { module: 'companies', action: 'create', description: 'Create companies' },
        { module: 'companies', action: 'update', description: 'Update companies' },
        { module: 'companies', action: 'delete', description: 'Delete companies' },
    ];

    const insertPerm = db.prepare("INSERT OR IGNORE INTO permissions (module, action, description) VALUES (?, ?, ?)");
    const getPermId = db.prepare("SELECT id FROM permissions WHERE module = ? AND action = ?");
    const insertRolePerm = db.prepare("INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)");

    db.transaction(() => {
        for (const p of permissions) {
            insertPerm.run(p.module, p.action, p.description);
            const perm = getPermId.get(p.module, p.action) as any;
            if (perm) {
                insertRolePerm.run(adminRoleId, perm.id);
                console.log(`Added ${p.module}:${p.action} to Admin`);
            }
        }
    })();

    console.log('Companies permissions seeded successfully!');
} catch (error) {
    console.error('Seeding failed:', error);
}
