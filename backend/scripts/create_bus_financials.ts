import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('Running bus financials migration...');

try {
  // 1. Create bus_partners table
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
  console.log('Created bus_partners table');

  // 2. Create bus_partner_transactions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS bus_partner_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL REFERENCES bus_partners(id),
      transaction_type TEXT NOT NULL,
      amount REAL NOT NULL,
      debit REAL DEFAULT 0,
      credit REAL DEFAULT 0,
      description TEXT,
      reference_type TEXT,
      reference_id INTEGER,
      transaction_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      notes TEXT,
      created_by INTEGER
    )
  `);
  console.log('Created bus_partner_transactions table');

  // 3. Add columns to bus_seat_reservations if they don't exist
  const columns = db.pragma('table_info(bus_seat_reservations)');
  const hasPartnerId = columns.some((col: any) => col.name === 'partner_id');
  const hasCostPrice = columns.some((col: any) => col.name === 'cost_price');
  const hasBookingType = columns.some((col: any) => col.name === 'booking_type');

  if (!hasPartnerId) {
    db.exec(`ALTER TABLE bus_seat_reservations ADD COLUMN partner_id INTEGER`);
    console.log('Added partner_id to bus_seat_reservations');
  }

  if (!hasCostPrice) {
    db.exec(`ALTER TABLE bus_seat_reservations ADD COLUMN cost_price REAL DEFAULT 0`);
    console.log('Added cost_price to bus_seat_reservations');
  }

  if (!hasBookingType) {
    db.exec(`ALTER TABLE bus_seat_reservations ADD COLUMN booking_type TEXT DEFAULT 'internal'`);
    console.log('Added booking_type to bus_seat_reservations');
  }

  console.log('Migration completed successfully!');
} catch (error) {
  console.error('Migration failed:', error);
}
