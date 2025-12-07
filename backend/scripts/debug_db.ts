import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = path.join(process.cwd(), 'data', 'app.db');
console.log('Database path:', dbPath);
console.log('File exists:', fs.existsSync(dbPath));

const db = new Database(dbPath);

try {
    // Check tables
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'bus_%'").all();
    console.log('Existing Bus Tables:', tables);

    // Create if not exists
    db.exec(`
    CREATE TABLE IF NOT EXISTS bus_partners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      type TEXT NOT NULL DEFAULT 'external',
      current_balance REAL NOT NULL DEFAULT 0,
      total_debit REAL DEFAULT 0,
      total_credit REAL DEFAULT 0,
      notes TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
    console.log('Created/Verified bus_partners table');

    // Verify again
    const tablesAfter = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'bus_%'").all();
    console.log('Bus Tables After:', tablesAfter);

} catch (error) {
    console.error('Error:', error);
}
