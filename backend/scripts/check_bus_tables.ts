import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data.db');
const db = new Database(dbPath);

try {
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'bus_%'").all();
    console.log('Bus Tables:', tables);

    const partners = db.prepare("SELECT * FROM bus_partners LIMIT 1").all();
    console.log('Partners query test:', partners);
} catch (error) {
    console.error('Database check failed:', error);
}
