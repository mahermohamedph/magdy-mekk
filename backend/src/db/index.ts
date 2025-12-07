import Database, { type Database as DatabaseType } from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema/index.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure data directory exists
const dbPath = process.env.DATABASE_URL || './data/app.db';
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const sqlite: DatabaseType = new Database(dbPath);
console.log('Database initialized at:', path.resolve(dbPath));
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');

export const db = drizzle(sqlite, { schema });
export { sqlite }; // Export sqlite instance for raw SQL operations

// ============================================
// إنشاء كل الجداول الأساسية - Base Tables
// ============================================
try {
  sqlite.exec(`
    -- Roles table
    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Users table
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role_id INTEGER NOT NULL REFERENCES roles(id),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Employees table
    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id),
      national_id TEXT,
      hire_date TEXT,
      department TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Permissions table
    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      module TEXT NOT NULL,
      action TEXT NOT NULL,
      description TEXT
    );

    -- Role Permissions table
    CREATE TABLE IF NOT EXISTS role_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE
    );

    -- Customers table
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      phone1 TEXT NOT NULL,
      phone2 TEXT,
      email TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Partners table
    CREATE TABLE IF NOT EXISTS partners (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      phones TEXT,
      commission_type TEXT NOT NULL,
      commission_value REAL NOT NULL DEFAULT 0,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Suppliers table
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partner_id INTEGER NOT NULL REFERENCES partners(id),
      category TEXT NOT NULL,
      contact TEXT,
      terms TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Hotels table
    CREATE TABLE IF NOT EXISTS hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      stars INTEGER,
      supplier_partner_id INTEGER REFERENCES partners(id),
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Bus Partners table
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
    );

    -- Buses table
    CREATE TABLE IF NOT EXISTS buses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      plate_no TEXT,
      capacity INTEGER NOT NULL,
      default_price_per_seat REAL NOT NULL DEFAULT 0,
      default_cost_per_seat REAL DEFAULT 0,
      owner_partner_id INTEGER REFERENCES bus_partners(id),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Bus Trips table
    CREATE TABLE IF NOT EXISTS bus_trips (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_id INTEGER NOT NULL REFERENCES buses(id),
      route_from TEXT NOT NULL,
      route_to TEXT NOT NULL,
      trip_date TEXT NOT NULL,
      departure_time TEXT,
      arrival_time TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Bus Partner Transactions table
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
    );

    -- Bus Seat Reservations table
    CREATE TABLE IF NOT EXISTS bus_seat_reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_trip_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      seat_number TEXT NOT NULL,
      price_per_seat REAL NOT NULL,
      booking_id INTEGER,
      status TEXT NOT NULL DEFAULT 'confirmed',
      notes TEXT,
      partner_id INTEGER,
      cost_price REAL DEFAULT 0,
      booking_type TEXT DEFAULT 'internal',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER,
      booking_system TEXT NOT NULL DEFAULT 'old',
      UNIQUE(bus_trip_id, seat_number)
    );

    -- Bus Configurations table
    CREATE TABLE IF NOT EXISTS bus_configurations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_id INTEGER,
      bus_type TEXT NOT NULL,
      seat_layout TEXT NOT NULL,
      total_seats INTEGER NOT NULL,
      wheelchair_seats TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Bus Types table
    CREATE TABLE IF NOT EXISTS bus_types (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      seat_count INTEGER,
      default_price REAL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Packages table
    CREATE TABLE IF NOT EXISTS packages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      package_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      city TEXT NOT NULL,
      nights INTEGER NOT NULL,
      base_price_per_person REAL NOT NULL,
      hotel_id INTEGER REFERENCES hotels(id),
      includes TEXT,
      excludes TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Bookings table
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      customer_code TEXT NOT NULL,
      employee_id INTEGER NOT NULL REFERENCES users(id),
      partner_id INTEGER REFERENCES partners(id),
      package_id INTEGER REFERENCES packages(id),
      trip_date TEXT NOT NULL,
      location TEXT NOT NULL,
      hotel_id INTEGER REFERENCES hotels(id),
      custom_hotel_name TEXT,
      nights INTEGER NOT NULL,
      adults_count INTEGER NOT NULL,
      children_count INTEGER NOT NULL DEFAULT 0,
      base_price_pp REAL NOT NULL,
      child_price REAL NOT NULL DEFAULT 0,
      base_bus_seats INTEGER NOT NULL DEFAULT 0,
      base_bus_seat_price REAL NOT NULL DEFAULT 0,
      extra_bus_seats INTEGER NOT NULL DEFAULT 0,
      extra_bus_seat_price REAL NOT NULL DEFAULT 0,
      rooms_count INTEGER NOT NULL,
      total_price REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      discount_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL,
      payment_method_id INTEGER REFERENCES payment_methods(id),
      bus_collection REAL NOT NULL DEFAULT 0,
      expenses_total REAL NOT NULL DEFAULT 0,
      expenses_details TEXT,
      bus_trip_id INTEGER REFERENCES bus_trips(id),
      room_type TEXT,
      board_type TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      receipt_number TEXT,
      booking_system TEXT NOT NULL DEFAULT 'old',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Booking Items table
    CREATE TABLE IF NOT EXISTS booking_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      item_type TEXT NOT NULL,
      description TEXT,
      quantity INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      total_price REAL NOT NULL
    );

    -- Payments table
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      date TEXT NOT NULL,
      reference TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Expenses table
    CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER REFERENCES bookings(id),
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Petty Cash table
    CREATE TABLE IF NOT EXISTS petty_cash (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      txn_code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      date TEXT NOT NULL,
      reference TEXT,
      notes TEXT,
      employee_id INTEGER,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Commissions table
    CREATE TABLE IF NOT EXISTS commissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      partner_id INTEGER NOT NULL REFERENCES partners(id),
      mode TEXT NOT NULL,
      basis TEXT NOT NULL,
      rate REAL NOT NULL,
      amount REAL NOT NULL,
      is_settled INTEGER NOT NULL DEFAULT 0,
      settled_date TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Visas table
    CREATE TABLE IF NOT EXISTS visas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      type TEXT NOT NULL,
      passport_no TEXT NOT NULL,
      issue_date TEXT,
      expiry_date TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Notifications table
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      read INTEGER NOT NULL DEFAULT 0,
      user_id INTEGER REFERENCES users(id),
      related_booking_id INTEGER REFERENCES bookings(id),
      priority TEXT NOT NULL DEFAULT 'medium',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Booking Rooms table
    CREATE TABLE IF NOT EXISTS booking_rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      room_type TEXT NOT NULL,
      board_type TEXT NOT NULL,
      adults_count INTEGER NOT NULL DEFAULT 1,
      children_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Tasks table
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      due_date TEXT,
      assigned_to INTEGER REFERENCES users(id),
      related_booking_id INTEGER REFERENCES bookings(id),
      status TEXT NOT NULL DEFAULT 'pending',
      priority TEXT NOT NULL DEFAULT 'medium',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Settings table
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT NOT NULL UNIQUE,
      value TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Payment Methods table
    CREATE TABLE IF NOT EXISTS payment_methods (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      account_number TEXT,
      account_holder_name TEXT,
      bank_name TEXT,
      branch_name TEXT,
      iban TEXT,
      swift_code TEXT,
      initial_balance REAL DEFAULT 0,
      current_balance REAL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_primary INTEGER DEFAULT 0,
      allow_booking_payments INTEGER DEFAULT 1,
      allow_refunds INTEGER DEFAULT 1,
      description TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Account Transactions table
    CREATE TABLE IF NOT EXISTS account_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_code TEXT NOT NULL UNIQUE,
      payment_method_id INTEGER NOT NULL REFERENCES payment_methods(id),
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      balance_before REAL NOT NULL,
      balance_after REAL NOT NULL,
      reference_type TEXT NOT NULL,
      reference_id INTEGER,
      description TEXT NOT NULL,
      notes TEXT,
      transaction_date TEXT NOT NULL,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- License System table
    CREATE TABLE IF NOT EXISTS license_system (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hardware_id TEXT NOT NULL UNIQUE,
      license_key TEXT NOT NULL UNIQUE,
      activated_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      days_purchased INTEGER NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      machine_info TEXT,
      last_check TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- License Checks table
    CREATE TABLE IF NOT EXISTS license_checks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hardware_id TEXT NOT NULL,
      check_result TEXT NOT NULL,
      check_message TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- WhatsApp Session table
    CREATE TABLE IF NOT EXISTS whatsapp_session (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_data TEXT,
      qr_code TEXT,
      is_connected INTEGER NOT NULL DEFAULT 0,
      phone_number TEXT,
      connected_at TEXT,
      last_activity TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- WhatsApp Messages table
    CREATE TABLE IF NOT EXISTS whatsapp_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      to_number TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'text',
      status TEXT NOT NULL DEFAULT 'pending',
      related_type TEXT,
      related_id INTEGER,
      sent_at TEXT,
      delivered_at TEXT,
      error TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Leads table
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER REFERENCES customers(id),
      name TEXT NOT NULL,
      phone1 TEXT NOT NULL,
      phone2 TEXT,
      email TEXT,
      address TEXT,
      source TEXT,
      status TEXT NOT NULL DEFAULT 'new',
      priority TEXT DEFAULT 'medium',
      assigned_to INTEGER REFERENCES users(id),
      assigned_by INTEGER REFERENCES users(id),
      assigned_at TEXT,
      interested_in TEXT,
      budget INTEGER,
      estimated_value INTEGER,
      travel_date TEXT,
      number_of_people INTEGER,
      notes TEXT,
      last_contact_date TEXT,
      next_follow_up_date TEXT,
      next_follow_up_time TEXT,
      converted_to_customer_id INTEGER REFERENCES customers(id),
      converted_at TEXT,
      converted_by INTEGER REFERENCES users(id),
      lost_reason TEXT,
      lost_at TEXT,
      lost_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT,
      created_by INTEGER REFERENCES users(id)
    );

    -- Lead Activities table
    CREATE TABLE IF NOT EXISTS lead_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      call_duration INTEGER,
      call_outcome TEXT,
      previous_status TEXT,
      new_status TEXT,
      previous_assignee INTEGER REFERENCES users(id),
      new_assignee INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Lead Assignments table
    CREATE TABLE IF NOT EXISTS lead_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      assigned_from INTEGER REFERENCES users(id),
      assigned_to INTEGER NOT NULL REFERENCES users(id),
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Lead Follow-ups table
    CREATE TABLE IF NOT EXISTS lead_follow_ups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      assigned_to INTEGER NOT NULL REFERENCES users(id),
      scheduled_date TEXT NOT NULL,
      scheduled_time TEXT,
      type TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      completed_at TEXT,
      completed_by INTEGER REFERENCES users(id),
      outcome TEXT,
      reminder_sent INTEGER DEFAULT 0,
      reminder_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER NOT NULL REFERENCES users(id)
    );

    -- Lead Notes table
    CREATE TABLE IF NOT EXISTS lead_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      note TEXT NOT NULL,
      is_important INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Airlines table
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
      created_by INTEGER REFERENCES users(id),
      updated_at TEXT,
      updated_by INTEGER REFERENCES users(id)
    );

    -- Flights table
    CREATE TABLE IF NOT EXISTS flights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      flight_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      employee_id INTEGER NOT NULL REFERENCES users(id),
      flight_type TEXT NOT NULL,
      departure_city TEXT NOT NULL,
      arrival_city TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      return_date TEXT,
      airline TEXT,
      flight_number TEXT,
      flight_class TEXT,
      passengers_count INTEGER NOT NULL DEFAULT 1,
      ticket_price REAL NOT NULL,
      total_price REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Flight Passengers table
    CREATE TABLE IF NOT EXISTS flight_passengers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      flight_id INTEGER NOT NULL REFERENCES flights(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      passport_number TEXT,
      nationality TEXT,
      birth_date TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Flight Bookings table
    CREATE TABLE IF NOT EXISTS flight_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_reference TEXT NOT NULL UNIQUE,
      booking_date TEXT NOT NULL,
      airline_id INTEGER REFERENCES airlines(id),
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      employee_id INTEGER NOT NULL REFERENCES users(id),
      flight_type TEXT NOT NULL,
      departure_city TEXT NOT NULL,
      arrival_city TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      return_date TEXT,
      flight_number TEXT,
      flight_class TEXT,
      passengers_count INTEGER NOT NULL DEFAULT 1,
      ticket_price REAL NOT NULL,
      total_price REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Pilgrimage Groups table
    CREATE TABLE IF NOT EXISTS pilgrimage_groups (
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
      created_by INTEGER REFERENCES users(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Pilgrimage Suppliers table
    CREATE TABLE IF NOT EXISTS pilgrimage_suppliers (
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
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Rooms table (for pilgrimage groups)
    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES pilgrimage_groups(id) ON DELETE CASCADE,
      room_number TEXT NOT NULL,
      room_type TEXT NOT NULL,
      beds_count INTEGER NOT NULL,
      occupied_beds INTEGER DEFAULT 0,
      available_beds INTEGER,
      is_full INTEGER DEFAULT 0,
      floor_number INTEGER,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Pilgrim Bookings table
    CREATE TABLE IF NOT EXISTS pilgrim_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_reference TEXT NOT NULL UNIQUE,
      booking_date TEXT NOT NULL,
      type TEXT NOT NULL,
      group_id INTEGER NOT NULL REFERENCES pilgrimage_groups(id),
      room_id INTEGER REFERENCES rooms(id),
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
      payment_method_id INTEGER REFERENCES payment_methods(id),
      status TEXT DEFAULT 'confirmed',
      needs_wheelchair INTEGER DEFAULT 0,
      special_requests TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Supplier Transactions table
    CREATE TABLE IF NOT EXISTS supplier_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL REFERENCES pilgrimage_suppliers(id),
      transaction_type TEXT NOT NULL,
      transaction_date TEXT NOT NULL,
      reference_type TEXT,
      reference_id INTEGER,
      debit REAL DEFAULT 0,
      credit REAL DEFAULT 0,
      description TEXT,
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    -- Pilgrimage (Hajj/Umrah) table (legacy)
    CREATE TABLE IF NOT EXISTS pilgrimages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pilgrimage_code TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      employee_id INTEGER NOT NULL REFERENCES users(id),
      type TEXT NOT NULL,
      program_name TEXT,
      travel_date TEXT NOT NULL,
      return_date TEXT,
      duration_days INTEGER,
      hotel_makkah TEXT,
      hotel_madinah TEXT,
      transportation TEXT,
      total_price REAL NOT NULL,
      paid_amount REAL NOT NULL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Groups table
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      start_date TEXT,
      end_date TEXT,
      max_capacity INTEGER,
      current_count INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Group Members table
    CREATE TABLE IF NOT EXISTS group_members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      customer_id INTEGER NOT NULL REFERENCES customers(id),
      booking_id INTEGER REFERENCES bookings(id),
      joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Companies table (for B2B)
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_code TEXT UNIQUE,
      name TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'agent',
      owner_name TEXT,
      sales_rep_name TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      location TEXT,
      contact_person TEXT,
      current_balance REAL NOT NULL DEFAULT 0,
      credit_limit REAL DEFAULT 0,
      notes TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Company Bookings table
    CREATE TABLE IF NOT EXISTS company_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL REFERENCES companies(id),
      booking_code TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      booking_type TEXT NOT NULL,
      booking_details TEXT,
      total_amount REAL NOT NULL,
      cost_amount REAL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      receipt_number TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Accountant Transfers table
    CREATE TABLE IF NOT EXISTS accountant_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_type TEXT NOT NULL,
      source_id INTEGER NOT NULL,
      source_code TEXT,
      customer_name TEXT,
      employee_id INTEGER REFERENCES users(id),
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'EGP',
      suggested_payment_method_id INTEGER REFERENCES payment_methods(id),
      status TEXT NOT NULL DEFAULT 'pending',
      notes TEXT,
      accountant_notes TEXT,
      destination_payment_method_id INTEGER REFERENCES payment_methods(id),
      confirmed_amount REAL,
      confirmed_by INTEGER REFERENCES users(id),
      confirmed_at TEXT,
      returned_by INTEGER REFERENCES users(id),
      returned_at TEXT,
      return_reason TEXT,
      meta TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_by INTEGER REFERENCES users(id),
      updated_at TEXT
    );

    -- Treasury table
    CREATE TABLE IF NOT EXISTS treasury (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transaction_code TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'EGP',
      payment_method_id INTEGER REFERENCES payment_methods(id),
      reference_type TEXT,
      reference_id INTEGER,
      description TEXT,
      balance_before REAL,
      balance_after REAL,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Create indexes
    CREATE INDEX IF NOT EXISTS idx_bookings_customer ON bookings(customer_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_employee ON bookings(employee_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(trip_date);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id);
    CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);
    CREATE INDEX IF NOT EXISTS idx_leads_assigned ON leads(assigned_to);
    CREATE INDEX IF NOT EXISTS idx_flights_customer ON flights(customer_id);
    CREATE INDEX IF NOT EXISTS idx_pilgrimages_customer ON pilgrimages(customer_id);
    CREATE INDEX IF NOT EXISTS idx_bus_trips_date ON bus_trips(trip_date);
    CREATE INDEX IF NOT EXISTS idx_bus_seat_reservations_trip ON bus_seat_reservations(bus_trip_id);
    CREATE INDEX IF NOT EXISTS idx_accountant_transfers_source ON accountant_transfers(source_type, source_id);
    CREATE INDEX IF NOT EXISTS idx_accountant_transfers_status ON accountant_transfers(status);
    CREATE INDEX IF NOT EXISTS idx_whatsapp_messages_status ON whatsapp_messages(status);
  `);
  console.log('✅ Base tables created/verified successfully');
} catch (error: any) {
  console.error('❌ Base tables creation error:', error.message);
}

// ============================================
// جداول الإيصالات و B2B الجديدة
// ============================================
try {
  const migrationSQL = fs.readFileSync(
    path.join(__dirname, './migrations/0013_create_receipts_and_b2b_tables.sql'),
    'utf-8'
  );
  const statements = migrationSQL.split(';').filter(s => s.trim().length > 0);
  for (const statement of statements) {
    try {
      sqlite.exec(statement.trim() + ';');
    } catch (err: any) {
      if (!err.message?.includes('already exists') &&
        !err.message?.includes('duplicate column')) {
        // Only log non-duplicate errors
      }
    }
  }
  console.log('✅ B2B tables migration applied');
} catch (error: any) {
  if (!error.message?.includes('ENOENT')) {
    console.log('⚠️ B2B migration note:', error.message);
  }
}

// ============================================
// جداول إدارة الفنادق الجديدة
// ============================================
try {
  sqlite.exec(`
    -- Hotel Management Companies table
    CREATE TABLE IF NOT EXISTS hotel_management_companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      type TEXT NOT NULL DEFAULT 'management',
      contact_person TEXT,
      phone TEXT,
      email TEXT,
      address TEXT,
      notes TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Managed Hotels table
    CREATE TABLE IF NOT EXISTS managed_hotels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      management_company_id INTEGER NOT NULL REFERENCES hotel_management_companies(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      country TEXT DEFAULT 'مصر',
      stars INTEGER,
      address TEXT,
      phone TEXT,
      email TEXT,
      website TEXT,
      room_count INTEGER,
      sea_view_rooms INTEGER DEFAULT 0,
      garden_view_rooms INTEGER DEFAULT 0,
      net_price_per_night REAL,
      selling_price_per_night REAL,
      facilities TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Hotel Pricing table
    CREATE TABLE IF NOT EXISTS hotel_pricing (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL REFERENCES managed_hotels(id) ON DELETE CASCADE,
      room_type TEXT NOT NULL,
      board_type TEXT NOT NULL,
      price_per_night INTEGER NOT NULL,
      currency TEXT DEFAULT 'EGP',
      season TEXT,
      start_date TEXT,
      end_date TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Hotel Room Allocations table (for company allocations)
    CREATE TABLE IF NOT EXISTS hotel_room_allocations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      hotel_id INTEGER NOT NULL REFERENCES managed_hotels(id) ON DELETE CASCADE,
      company_id INTEGER REFERENCES companies(id),
      room_type TEXT,
      allocated_rooms INTEGER NOT NULL,
      occupied_rooms INTEGER DEFAULT 0,
      start_date TEXT,
      end_date TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );
  `);
  console.log('✅ Hotel management tables created/verified');
} catch (error: any) {
  console.error('❌ Hotel management tables error:', error.message);
}

// ============================================
// تحديث الأعمدة الناقصة في الجداول الموجودة
// ============================================
try {
  // Add columns to bookings if missing
  const bookingColumns = sqlite.pragma('table_info(bookings)') as any[];
  const bookingColumnNames = bookingColumns.map((c: any) => c.name);

  if (!bookingColumnNames.includes('receipt_number')) {
    sqlite.exec('ALTER TABLE bookings ADD COLUMN receipt_number TEXT');
  }
  if (!bookingColumnNames.includes('custom_hotel_name')) {
    sqlite.exec('ALTER TABLE bookings ADD COLUMN custom_hotel_name TEXT');
  }
  if (!bookingColumnNames.includes('payment_method_id')) {
    sqlite.exec('ALTER TABLE bookings ADD COLUMN payment_method_id INTEGER REFERENCES payment_methods(id)');
  }
  if (!bookingColumnNames.includes('booking_system')) {
    sqlite.exec("ALTER TABLE bookings ADD COLUMN booking_system TEXT NOT NULL DEFAULT 'old'");
  }
  if (!bookingColumnNames.includes('bus_trip_id')) {
    sqlite.exec('ALTER TABLE bookings ADD COLUMN bus_trip_id INTEGER REFERENCES bus_trips(id)');
  }
  if (!bookingColumnNames.includes('room_type')) {
    sqlite.exec('ALTER TABLE bookings ADD COLUMN room_type TEXT');
  }
  if (!bookingColumnNames.includes('board_type')) {
    sqlite.exec('ALTER TABLE bookings ADD COLUMN board_type TEXT');
  }

  // Add columns to company_bookings if missing
  const companyBookingColumns = sqlite.pragma('table_info(company_bookings)') as any[];
  const companyBookingColumnNames = companyBookingColumns.map((c: any) => c.name);

  if (!companyBookingColumnNames.includes('receipt_number')) {
    sqlite.exec('ALTER TABLE company_bookings ADD COLUMN receipt_number TEXT');
  }

  // Add columns to buses if missing
  const busColumns = sqlite.pragma('table_info(buses)') as any[];
  const busColumnNames = busColumns.map((c: any) => c.name);

  if (!busColumnNames.includes('default_cost_per_seat')) {
    sqlite.exec('ALTER TABLE buses ADD COLUMN default_cost_per_seat REAL DEFAULT 0');
  }

  // Add columns to bus_seat_reservations if missing
  const seatColumns = sqlite.pragma('table_info(bus_seat_reservations)') as any[];
  const seatColumnNames = seatColumns.map((c: any) => c.name);

  if (!seatColumnNames.includes('partner_id')) {
    sqlite.exec('ALTER TABLE bus_seat_reservations ADD COLUMN partner_id INTEGER');
  }
  if (!seatColumnNames.includes('cost_price')) {
    sqlite.exec('ALTER TABLE bus_seat_reservations ADD COLUMN cost_price REAL DEFAULT 0');
  }
  if (!seatColumnNames.includes('booking_type')) {
    sqlite.exec("ALTER TABLE bus_seat_reservations ADD COLUMN booking_type TEXT DEFAULT 'internal'");
  }
  if (!seatColumnNames.includes('booking_system')) {
    sqlite.exec("ALTER TABLE bus_seat_reservations ADD COLUMN booking_system TEXT NOT NULL DEFAULT 'old'");
  }

  // Add columns to notifications if missing
  try {
    const notificationColumns = sqlite.pragma('table_info(notifications)') as any[];
    const notificationColumnNames = notificationColumns.map((c: any) => c.name);

    if (!notificationColumnNames.includes('priority')) {
      sqlite.exec("ALTER TABLE notifications ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium'");
    }
    if (!notificationColumnNames.includes('updated_at')) {
      sqlite.exec('ALTER TABLE notifications ADD COLUMN updated_at TEXT');
    }
  } catch (err: any) {
    // Ignore if table doesn't exist yet
    if (!err.message?.includes('no such table')) {
      console.log('⚠️ Notifications column update warning:', err.message);
    }
  }

  // Add columns to payment_methods if missing
  try {
    const paymentMethodColumns = sqlite.pragma('table_info(payment_methods)') as any[];
    const paymentMethodColumnNames = paymentMethodColumns.map((c: any) => c.name);

    if (!paymentMethodColumnNames.includes('account_number')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN account_number TEXT');
    }
    if (!paymentMethodColumnNames.includes('account_holder_name')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN account_holder_name TEXT');
    }
    if (!paymentMethodColumnNames.includes('bank_name')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN bank_name TEXT');
    }
    if (!paymentMethodColumnNames.includes('branch_name')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN branch_name TEXT');
    }
    if (!paymentMethodColumnNames.includes('iban')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN iban TEXT');
    }
    if (!paymentMethodColumnNames.includes('swift_code')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN swift_code TEXT');
    }
    if (!paymentMethodColumnNames.includes('initial_balance')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN initial_balance REAL DEFAULT 0');
    }
    if (!paymentMethodColumnNames.includes('current_balance')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN current_balance REAL DEFAULT 0');
    }
    if (!paymentMethodColumnNames.includes('is_primary')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN is_primary INTEGER DEFAULT 0');
    }
    if (!paymentMethodColumnNames.includes('allow_booking_payments')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN allow_booking_payments INTEGER DEFAULT 1');
    }
    if (!paymentMethodColumnNames.includes('allow_refunds')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN allow_refunds INTEGER DEFAULT 1');
    }
    if (!paymentMethodColumnNames.includes('description')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN description TEXT');
    }
    if (!paymentMethodColumnNames.includes('notes')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN notes TEXT');
    }
    if (!paymentMethodColumnNames.includes('updated_at')) {
      sqlite.exec('ALTER TABLE payment_methods ADD COLUMN updated_at TEXT');
    }
  } catch (err: any) {
    // Ignore if table doesn't exist yet
    if (!err.message?.includes('no such table')) {
      console.log('⚠️ Payment methods column update warning:', err.message);
    }
  }

  // Add columns to companies if missing
  try {
    const companyColumns = sqlite.pragma('table_info(companies)') as any[];
    const companyColumnNames = companyColumns.map((c: any) => c.name);

    if (!companyColumnNames.includes('owner_name')) {
      sqlite.exec('ALTER TABLE companies ADD COLUMN owner_name TEXT');
    }
    if (!companyColumnNames.includes('sales_rep_name')) {
      sqlite.exec('ALTER TABLE companies ADD COLUMN sales_rep_name TEXT');
    }
    if (!companyColumnNames.includes('location')) {
      sqlite.exec('ALTER TABLE companies ADD COLUMN location TEXT');
    }
    if (!companyColumnNames.includes('company_code')) {
      sqlite.exec('ALTER TABLE companies ADD COLUMN company_code TEXT');
    }
  } catch (err: any) {
    // Ignore if table doesn't exist yet
    if (!err.message?.includes('no such table')) {
      console.log('⚠️ Companies column update warning:', err.message);
    }
  }

  console.log('✅ Column updates applied successfully');
} catch (error: any) {
  console.error('❌ Column updates error:', error.message);
}

// ============================================
// جداول B2B المتقدمة
// ============================================
try {
  sqlite.exec(`
    -- Receipts table
    CREATE TABLE IF NOT EXISTS receipts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT NOT NULL UNIQUE,
      source_type TEXT NOT NULL,
      source_id INTEGER NOT NULL,
      company_id INTEGER REFERENCES companies(id),
      customer_name TEXT,
      amount REAL NOT NULL,
      booking_details TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- B2B Transport Bookings table
    CREATE TABLE IF NOT EXISTS b2b_transport_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT,
      company_id INTEGER NOT NULL REFERENCES companies(id),
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      bus_trip_id INTEGER REFERENCES bus_trips(id),
      seat_number TEXT NOT NULL,
      seat_numbers TEXT,
      seats_count INTEGER NOT NULL DEFAULT 1,
      selling_price REAL NOT NULL,
      cost_price REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- B2B Hajj/Umrah/Visa Bookings table
    CREATE TABLE IF NOT EXISTS b2b_hajj_umrah_visa_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT,
      company_id INTEGER NOT NULL REFERENCES companies(id),
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      booking_type TEXT NOT NULL,
      travel_date TEXT,
      return_date TEXT,
      package_name TEXT,
      hotel_details TEXT,
      selling_price REAL NOT NULL,
      cost_price REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- B2B Flight Bookings table
    CREATE TABLE IF NOT EXISTS b2b_flight_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT,
      company_id INTEGER NOT NULL REFERENCES companies(id),
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      departure_city TEXT NOT NULL,
      arrival_city TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      return_date TEXT,
      airline TEXT,
      flight_number TEXT,
      flight_class TEXT,
      passengers_count INTEGER NOT NULL DEFAULT 1,
      selling_price REAL NOT NULL,
      cost_price REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- B2B Room Bookings table
    CREATE TABLE IF NOT EXISTS b2b_room_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT,
      company_id INTEGER NOT NULL REFERENCES companies(id),
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      transaction_type TEXT NOT NULL DEFAULT 'we_sell',
      hotel_name TEXT NOT NULL,
      hotel_city TEXT,
      room_type TEXT,
      board_type TEXT,
      check_in_date TEXT NOT NULL,
      check_out_date TEXT NOT NULL,
      nights_count INTEGER NOT NULL,
      rooms_count INTEGER NOT NULL DEFAULT 1,
      pax_count INTEGER NOT NULL DEFAULT 2,
      selling_price REAL NOT NULL,
      cost_price REAL DEFAULT 0,
      paid_amount REAL DEFAULT 0,
      remaining_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'confirmed',
      notes TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    -- Create B2B indexes
    CREATE INDEX IF NOT EXISTS idx_b2b_transport_company ON b2b_transport_bookings(company_id);
    CREATE INDEX IF NOT EXISTS idx_b2b_hajj_company ON b2b_hajj_umrah_visa_bookings(company_id);
    CREATE INDEX IF NOT EXISTS idx_b2b_flight_company ON b2b_flight_bookings(company_id);
    CREATE INDEX IF NOT EXISTS idx_b2b_room_company ON b2b_room_bookings(company_id);
    CREATE INDEX IF NOT EXISTS idx_receipts_source ON receipts(source_type, source_id);

    -- System Audit Log table
    CREATE TABLE IF NOT EXISTS system_audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id INTEGER,
      description TEXT NOT NULL,
      details TEXT,
      old_values TEXT,
      new_values TEXT,
      user_id INTEGER NOT NULL,
      user_name TEXT NOT NULL,
      user_role TEXT,
      method TEXT,
      endpoint TEXT,
      ip_address TEXT,
      user_agent TEXT,
      status TEXT DEFAULT 'success',
      error_message TEXT,
      timestamp TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_audit_user ON system_audit_log(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_entity ON system_audit_log(entity_type, entity_id);
    CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON system_audit_log(timestamp);
    CREATE INDEX IF NOT EXISTS idx_audit_action ON system_audit_log(action);

    -- Department Transfers table (التحويلات بين الإدارات)
    CREATE TABLE IF NOT EXISTS department_transfers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_department TEXT NOT NULL,
      source_type TEXT NOT NULL,
      source_id INTEGER NOT NULL,
      source_code TEXT,
      customer_name TEXT,
      customer_id INTEGER,
      target_department TEXT NOT NULL,
      target_type TEXT,
      amount REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'EGP',
      notes TEXT,
      transfer_reason TEXT,
      priority TEXT DEFAULT 'normal',
      deadline TEXT,
      deadline_reminder_sent INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending',
      reviewed_at TEXT,
      reviewed_by INTEGER REFERENCES users(id),
      review_notes TEXT,
      forwarded_to_accountant INTEGER DEFAULT 0,
      accountant_transfer_id INTEGER,
      returned_at TEXT,
      returned_by INTEGER REFERENCES users(id),
      return_reason TEXT,
      cancelled_at TEXT,
      cancelled_by INTEGER REFERENCES users(id),
      cancellation_reason TEXT,
      meta TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_by INTEGER REFERENCES users(id),
      updated_at TEXT
    );

    CREATE TABLE IF NOT EXISTS department_transfer_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      transfer_id INTEGER NOT NULL REFERENCES department_transfers(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      comment TEXT NOT NULL,
      mentioned_user_ids TEXT,
      attachments TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_transfer_comments_transfer ON department_transfer_comments(transfer_id);
    CREATE INDEX IF NOT EXISTS idx_transfer_comments_user ON department_transfer_comments(user_id);

    CREATE INDEX IF NOT EXISTS idx_dept_transfers_source ON department_transfers(source_department, source_type, source_id);
    CREATE INDEX IF NOT EXISTS idx_dept_transfers_target ON department_transfers(target_department, status);
    CREATE INDEX IF NOT EXISTS idx_dept_transfers_status ON department_transfers(status);
    CREATE INDEX IF NOT EXISTS idx_dept_transfers_created ON department_transfers(created_at);
  `);

  // تحديث الأعمدة الجديدة إذا لم تكن موجودة (للجداول القديمة)
  try {
    const tableInfo = sqlite.prepare("PRAGMA table_info(department_transfers)").all();
    const columns = tableInfo.map((col: any) => col.name);

    if (!columns.includes('priority')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN priority TEXT DEFAULT 'normal'");
      sqlite.exec("UPDATE department_transfers SET priority = 'normal' WHERE priority IS NULL");
    }
    if (!columns.includes('deadline')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN deadline TEXT");
    }
    if (!columns.includes('deadline_reminder_sent')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN deadline_reminder_sent INTEGER DEFAULT 0");
    }
    if (!columns.includes('cancelled_at')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN cancelled_at TEXT");
    }
    if (!columns.includes('cancelled_by')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN cancelled_by INTEGER REFERENCES users(id)");
    }
    if (!columns.includes('cancellation_reason')) {
      sqlite.exec("ALTER TABLE department_transfers ADD COLUMN cancellation_reason TEXT");
    }
  } catch (e) {
    // Columns might already exist
  }

  // إنشاء الـ indexes بعد التأكد من وجود الأعمدة
  try {
    sqlite.exec("CREATE INDEX IF NOT EXISTS idx_dept_transfers_priority ON department_transfers(priority)");
    sqlite.exec("CREATE INDEX IF NOT EXISTS idx_dept_transfers_deadline ON department_transfers(deadline)");
  } catch (e) {
    // Indexes might already exist or columns missing
  }

  console.log('✅ Advanced B2B tables created/verified');
  console.log('✅ System audit log table created/verified');
  console.log('✅ Department transfers table created/verified');
  console.log('✅ Department transfer comments table created/verified');
} catch (error: any) {
  console.error('❌ Advanced B2B tables error:', error.message);
}

export { schema };
