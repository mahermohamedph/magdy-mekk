import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.resolve('data/app.db');
const db = new Database(dbPath);

console.log('Running companies migration...');

try {
    db.exec(`
        CREATE TABLE IF NOT EXISTS companies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            type TEXT NOT NULL DEFAULT 'agent',
            owner_name TEXT,
            sales_rep_name TEXT,
            phone TEXT,
            email TEXT,
            address TEXT,
            location TEXT,
            current_balance REAL NOT NULL DEFAULT 0,
            notes TEXT,
            is_active INTEGER DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS company_bookings (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            company_id INTEGER NOT NULL REFERENCES companies(id),
            customer_name TEXT NOT NULL,
            customer_phone TEXT,
            hotel_name TEXT,
            room_type TEXT,
            board_type TEXT,
            travel_date TEXT,
            nights INTEGER DEFAULT 1,
            adults INTEGER DEFAULT 0,
            children INTEGER DEFAULT 0,
            main_seats INTEGER DEFAULT 0,
            extra_seats INTEGER DEFAULT 0,
            adult_price REAL DEFAULT 0,
            child_price REAL DEFAULT 0,
            total_amount REAL NOT NULL DEFAULT 0,
            cost_amount REAL DEFAULT 0,
            paid_amount REAL DEFAULT 0,
            remaining_amount REAL DEFAULT 0,
            payment_method TEXT,
            booking_type TEXT NOT NULL DEFAULT 'we_sell',
            status TEXT DEFAULT 'confirmed',
            notes TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            created_by INTEGER
        );

        CREATE TABLE IF NOT EXISTS company_transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            company_id INTEGER NOT NULL REFERENCES companies(id),
            booking_id INTEGER REFERENCES company_bookings(id),
            transaction_type TEXT NOT NULL,
            amount REAL NOT NULL,
            debit REAL DEFAULT 0,
            credit REAL DEFAULT 0,
            description TEXT,
            transaction_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            created_by INTEGER
        );
    `);
    console.log('Companies tables created successfully!');
} catch (error) {
    console.error('Migration failed:', error);
}
