import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('🔧 Resetting hotel_id to NULL...\n');

const result = db.prepare(`
  UPDATE bookings
  SET hotel_id = NULL
  WHERE booking_code = 'B-202511-7578'
`).run();

console.log(`✅ Updated ${result.changes} booking(s)`);

// Verify
const booking = db.prepare(`
  SELECT booking_code, hotel_id, custom_hotel_name
  FROM bookings
  WHERE booking_code = 'B-202511-7578'
`).get();

console.log('\n📊 Updated booking:', booking);

db.close();
