import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('📂 Database path:', dbPath);

try {
  // Create bus_seat_reservations table if not exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS bus_seat_reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_trip_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      seat_number TEXT NOT NULL,
      price_per_seat REAL NOT NULL,
      booking_id INTEGER,
      status TEXT NOT NULL DEFAULT 'confirmed',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      created_by INTEGER,
      booking_system TEXT DEFAULT 'old' CHECK (booking_system IN ('old', 'new')),
      UNIQUE(bus_trip_id, seat_number)
    );
  `);

  // Create bus_configurations table if not exists
  db.exec(`
    CREATE TABLE IF NOT EXISTS bus_configurations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bus_id INTEGER,
      bus_type TEXT NOT NULL,
      seat_layout TEXT NOT NULL,
      total_seats INTEGER NOT NULL,
      wheelchair_seats TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('✅ Bus tables created successfully!');
  
  // Check if tables exist
  const tables = db.prepare(`
    SELECT name FROM sqlite_master 
    WHERE type='table' AND name IN ('bus_seat_reservations', 'bus_configurations')
  `).all();
  
  console.log('📋 Created tables:', tables.map((t: any) => t.name));
  
} catch (error) {
  console.error('❌ Error creating tables:', error);
} finally {
  db.close();
}
