/**
 * Manual Migration: Create Pilgrimage Tables
 * تطبيق يدوي لجداول الحج والعمرة
 */

import Database from 'better-sqlite3';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = resolve(__dirname, '../data/app.db');
const db = new Database(dbPath);

console.log('📊 Creating Pilgrimage Management Tables...\n');

try {
    // Drop existing tables (if any)
    console.log('🗑️  Dropping existing tables...');
    const dropTables = [
        'DROP TABLE IF EXISTS pilgrim_payments',
        'DROP TABLE IF EXISTS supplier_transactions',
        'DROP TABLE IF EXISTS pilgrim_bookings',
        'DROP TABLE IF EXISTS rooms',
        'DROP TABLE IF EXISTS visa_applications',
        'DROP TABLE IF EXISTS visa_types',
        'DROP TABLE IF EXISTS pilgrimage_groups',
        'DROP TABLE IF EXISTS pilgrimage_suppliers',
    ];

    dropTables.forEach(sql => db.exec(sql));
    console.log('✅ Old tables dropped\n');

    // Create new tables
    console.log('📝 Creating new tables...\n');

    // 1. Pilgrimage Suppliers
    db.exec(`
    CREATE TABLE pilgrimage_suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_en TEXT,
      type TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      license_number TEXT,
      total_debit REAL DEFAULT 0,
      total_credit REAL DEFAULT 0,
      current_balance REAL DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      notes TEXT,
      created_at TEXT,
      updated_at TEXT
    )
  `);
    console.log('  ✅ pilgrimage_suppliers created');

    // 2. Pilgrimage Groups
    db.exec(`
    CREATE TABLE pilgrimage_groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_name TEXT NOT NULL,
      group_code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      trip_type TEXT NOT NULL,
      departure_date TEXT,
      return_date TEXT,
      duration_days INTEGER,
      total_capacity INTEGER NOT NULL,
      booked_count INTEGER DEFAULT 0,
      remaining_capacity INTEGER,
      total_rooms INTEGER,
      package_price REAL,
      supplier_cost REAL,
      profit_margin REAL,
      supplier_id INTEGER,
      supplier_name TEXT,
      status TEXT DEFAULT 'active',
      notes TEXT,
      created_by INTEGER,
      created_at TEXT,
      updated_at TEXT
    )
  `);
    console.log('  ✅ pilgrimage_groups created');

    // 3. Rooms
    db.exec(`
    CREATE TABLE rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL,
      room_number TEXT NOT NULL,
      room_type TEXT NOT NULL,
      beds_count INTEGER NOT NULL,
      occupied_beds INTEGER DEFAULT 0,
      available_beds INTEGER,
      is_full INTEGER DEFAULT 0,
      floor_number INTEGER,
      notes TEXT,
      created_at TEXT
    )
  `);
    console.log('  ✅ rooms created');

    // 4. Pilgrim Bookings
    db.exec(`
    CREATE TABLE pilgrim_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_reference TEXT NOT NULL UNIQUE,
      booking_date TEXT NOT NULL,
      type TEXT NOT NULL,
      group_id INTEGER NOT NULL,
      room_id INTEGER,
      pilgrim_name TEXT NOT NULL,
      gender TEXT NOT NULL,
      age INTEGER,
      date_of_birth TEXT,
      nationality TEXT,
      passport_number TEXT NOT NULL,
      passport_expiry TEXT,
      national_id TEXT,
      phone TEXT NOT NULL,
      alternative_phone TEXT,
      email TEXT,
      address TEXT,
      city TEXT,
      emergency_contact_name TEXT,
      emergency_contact_phone TEXT,
      blood_type TEXT,
      medical_conditions TEXT,
      package_price REAL,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL,
      payment_status TEXT DEFAULT 'unpaid',
      payment_method_id INTEGER,
      status TEXT DEFAULT 'confirmed',
      needs_wheelchair INTEGER DEFAULT 0,
      special_requests TEXT,
      created_by INTEGER,
      created_at TEXT,
      updated_at TEXT
    )
  `);
    console.log('  ✅ pilgrim_bookings created');

    // 5. Visa Types
    db.exec(`
    CREATE TABLE visa_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      name_en TEXT,
      country TEXT NOT NULL,
      duration_days INTEGER,
      processing_days INTEGER,
      selling_price REAL,
      supplier_cost REAL,
      profit REAL,
      required_documents TEXT,
      notes TEXT,
      is_active INTEGER DEFAULT 1,
      created_at TEXT
    )
  `);
    console.log('  ✅ visa_types created');

    // 6. Visa Applications
    db.exec(`
    CREATE TABLE visa_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      application_number TEXT NOT NULL UNIQUE,
      application_date TEXT NOT NULL,
      visa_type_id INTEGER NOT NULL,
      applicant_name TEXT NOT NULL,
      gender TEXT,
      date_of_birth TEXT,
      nationality TEXT,
      passport_number TEXT NOT NULL,
      passport_expiry TEXT,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT,
      travel_purpose TEXT,
      intended_arrival TEXT,
      intended_departure TEXT,
      selling_price REAL,
      supplier_cost REAL,
      profit REAL,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL,
      payment_status TEXT DEFAULT 'unpaid',
      payment_method_id INTEGER,
      supplier_id INTEGER,
      supplier_name TEXT,
      status TEXT DEFAULT 'pending',
      notes TEXT,
      created_by INTEGER,
      created_at TEXT,
      updated_at TEXT
    )
  `);
    console.log('  ✅ visa_applications created');

    // 7. Supplier Transactions
    db.exec(`
    CREATE TABLE supplier_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      transaction_type TEXT NOT NULL,
      transaction_date TEXT NOT NULL,
      reference_type TEXT,
      reference_id INTEGER,
      debit REAL DEFAULT 0,
      credit REAL DEFAULT 0,
      description TEXT,
      notes TEXT,
      created_by INTEGER,
      created_at TEXT
    )
  `);
    console.log('  ✅ supplier_transactions created');

    // 8. Pilgrim Payments
    db.exec(`
    CREATE TABLE pilgrim_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      booking_type TEXT NOT NULL,
      payment_date TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method_id INTEGER,
      reference_number TEXT,
      notes TEXT,
      created_by INTEGER,
      created_at TEXT
    )
  `);
    console.log('  ✅ pilgrim_payments created\n');

    console.log('🎉 All tables created successfully!\n');

    // Insert sample data
    console.log('📦 Inserting sample data...\n');

    // Sample Supplier
    db.exec(`
    INSERT OR IGNORE INTO pilgrimage_suppliers (id, name, name_en, type, phone, is_active, created_at)
    VALUES (1, 'شركة الحرمين للحج والعمرة', 'Al-Haramain Hajj & Umrah', 'both', '0123456789', 1, datetime('now'))
  `);

    // Sample Visa Type
    db.exec(`
    INSERT OR IGNORE INTO visa_types (id, name, country, duration_days, processing_days, selling_price, supplier_cost, profit, is_active, created_at)
    VALUES (1, 'تأشيرة عمرة', 'السعودية', 30, 5, 1500, 1000, 500, 1, datetime('now'))
  `);

    console.log('✅ Sample data inserted\n');
    console.log('🚀 Migration completed successfully!');

} catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
} finally {
    db.close();
}
