import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data/app.db');
const db = new Database(dbPath);

const roleId = 25;
const perms = db.prepare(`
    SELECT p.module, p.action 
    FROM role_permissions rp
    JOIN permissions p ON rp.permission_id = p.id
    WHERE rp.role_id = ?
`).all(roleId);

console.log(`Permissions for Role ${roleId}:`, perms);
