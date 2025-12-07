import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('📂 Database path:', dbPath);
console.log('\n✈️ Creating Flight System tables...\n');

try {
  // Create airlines table
  db.exec(`
    CREATE TABLE IF NOT EXISTS airlines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name_ar TEXT NOT NULL,
      name_en TEXT NOT NULL,
      country TEXT,
      phone TEXT,
      email TEXT,
      website TEXT,
      address TEXT,
      account_type TEXT NOT NULL DEFAULT 'supplier',
      credit_limit REAL DEFAULT 0,
      payment_terms TEXT,
      current_balance REAL DEFAULT 0,
      total_debit REAL DEFAULT 0,
      total_credit REAL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER,
      updated_at TEXT,
      updated_by INTEGER
    )
  `);
  console.log('✅ Created airlines table');

  // Create flights table
  db.exec(`
    CREATE TABLE IF NOT EXISTS flights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      flight_number TEXT NOT NULL,
      airline_id INTEGER NOT NULL REFERENCES airlines(id),
      departure_airport TEXT NOT NULL,
      departure_city TEXT NOT NULL,
      departure_country TEXT NOT NULL,
      arrival_airport TEXT NOT NULL,
      arrival_city TEXT NOT NULL,
      arrival_country TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      departure_time TEXT NOT NULL,
      arrival_date TEXT NOT NULL,
      arrival_time TEXT NOT NULL,
      duration TEXT,
      aircraft TEXT,
      stops INTEGER DEFAULT 0,
      flight_class TEXT,
      total_seats INTEGER,
      available_seats INTEGER,
      base_price REAL NOT NULL,
      tax REAL DEFAULT 0,
      fees REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'scheduled',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    )
  `);
  console.log('✅ Created flights table');

  // Create flight_bookings table
  db.exec(`
    CREATE TABLE IF NOT EXISTS flight_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_reference TEXT NOT NULL UNIQUE,
      booking_date TEXT NOT NULL,
      flight_id INTEGER REFERENCES flights(id),
      airline_id INTEGER NOT NULL REFERENCES airlines(id),
      manual_flight_number TEXT,
      manual_route TEXT,
      manual_departure_date TEXT,
      manual_departure_time TEXT,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      customer_email TEXT,
      booking_type TEXT NOT NULL,
      is_direct_booking INTEGER DEFAULT 1,
      total_passengers INTEGER NOT NULL DEFAULT 1,
      ticket_price REAL NOT NULL,
      total_amount REAL NOT NULL,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL DEFAULT 0,
      cost_price REAL,
      selling_price REAL,
      profit REAL,
      commission REAL,
      is_external_booking INTEGER DEFAULT 0,
      external_airline_id INTEGER REFERENCES airlines(id),
      package_id INTEGER,
      status TEXT NOT NULL DEFAULT 'pending',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      notes TEXT,
      cancellation_reason TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER,
      updated_at TEXT,
      updated_by INTEGER,
      cancelled_at TEXT,
      cancelled_by INTEGER
    )
  `);
  console.log('✅ Created flight_bookings table');

  // Create flight_passengers table
  db.exec(`
    CREATE TABLE IF NOT EXISTS flight_passengers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES flight_bookings(id),
      title TEXT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      date_of_birth TEXT,
      gender TEXT,
      nationality TEXT,
      passport_number TEXT,
      passport_issue_date TEXT,
      passport_expiry_date TEXT,
      passport_country TEXT,
      phone TEXT,
      email TEXT,
      ticket_number TEXT,
      seat_number TEXT,
      ticket_class TEXT,
      meal_preference TEXT,
      special_requests TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    )
  `);
  console.log('✅ Created flight_passengers table');

  // Create airline_transactions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS airline_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_date TEXT NOT NULL,
      transaction_type TEXT NOT NULL,
      airline_id INTEGER NOT NULL REFERENCES airlines(id),
      booking_id INTEGER REFERENCES flight_bookings(id),
      reference_number TEXT,
      debit REAL DEFAULT 0,
      credit REAL DEFAULT 0,
      balance REAL,
      payment_method TEXT,
      payment_reference TEXT,
      description TEXT,
      notes TEXT,
      journal_entry_id INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER
    )
  `);
  console.log('✅ Created airline_transactions table');

  // Create flight_payments table
  db.exec(`
    CREATE TABLE IF NOT EXISTS flight_payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES flight_bookings(id),
      payment_date TEXT NOT NULL,
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL,
      reference_number TEXT,
      notes TEXT,
      treasury_transaction_id INTEGER,
      journal_entry_id INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER
    )
  `);
  console.log('✅ Created flight_payments table');

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_airlines_code ON airlines(code);
    CREATE INDEX IF NOT EXISTS idx_airlines_active ON airlines(is_active);
    
    CREATE INDEX IF NOT EXISTS idx_flights_airline ON flights(airline_id);
    CREATE INDEX IF NOT EXISTS idx_flights_date ON flights(departure_date);
    CREATE INDEX IF NOT EXISTS idx_flights_route ON flights(departure_city, arrival_city);
    
    CREATE INDEX IF NOT EXISTS idx_bookings_ref ON flight_bookings(booking_reference);
    CREATE INDEX IF NOT EXISTS idx_bookings_customer ON flight_bookings(customer_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_airline ON flight_bookings(airline_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON flight_bookings(status);
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON flight_bookings(booking_date);
    
    CREATE INDEX IF NOT EXISTS idx_passengers_booking ON flight_passengers(booking_id);
    
    CREATE INDEX IF NOT EXISTS idx_airline_trans_airline ON airline_transactions(airline_id);
    CREATE INDEX IF NOT EXISTS idx_airline_trans_booking ON airline_transactions(booking_id);
    CREATE INDEX IF NOT EXISTS idx_airline_trans_date ON airline_transactions(transaction_date);
    
    CREATE INDEX IF NOT EXISTS idx_flight_payments_booking ON flight_payments(booking_id);
  `);
  console.log('✅ Created indexes');

  const tables = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name LIKE '%flight%' OR name LIKE '%airline%'
    ORDER BY name
  `).all();

  console.log('\n📋 Created tables:', tables.map((t: any) => t.name));
  console.log('\n🎉 Flight System tables created successfully!');

  db.close();
} catch (error) {
  console.error('❌ Error creating tables:', error);
  db.close();
  process.exit(1);
}
