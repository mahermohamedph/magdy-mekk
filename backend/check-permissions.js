import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, 'data', 'app.db');
const db = new Database(dbPath);

console.log('Checking permissions for Role 34 (B2B_Manager)...');

const permissions = db.prepare(`
    SELECT p.module, p.action 
    FROM permissions p
    JOIN role_permissions rp ON p.id = rp.permission_id
    WHERE rp.role_id = 34
`).all();

console.table(permissions);

console.log('\nChecking if "bookings.view" permission exists in permissions table...');
const bookingView = db.prepare(`SELECT * FROM permissions WHERE module = 'bookings' AND action = 'view'`).get();
console.log(bookingView);

if (bookingView) {
    console.log('\nChecking if Role 34 has this permission...');
    const hasIt = db.prepare(`SELECT * FROM role_permissions WHERE role_id = 34 AND permission_id = ?`).get(bookingView.id);
    console.log(hasIt ? 'YES' : 'NO');
}

db.close();
