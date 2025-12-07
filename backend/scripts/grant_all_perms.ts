import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data/app.db');
const db = new Database(dbPath);

console.log('Granting ALL permissions to Admin (Role 25)...');

try {
    const roleId = 25;

    // Get all permissions
    const allPerms = db.prepare("SELECT id FROM permissions").all() as any[];

    const insertRolePerm = db.prepare("INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)");

    db.transaction(() => {
        for (const p of allPerms) {
            insertRolePerm.run(roleId, p.id);
        }
    })();

    console.log(`Granted ${allPerms.length} permissions to Role ${roleId}`);
} catch (error) {
    console.error('Failed:', error);
}
