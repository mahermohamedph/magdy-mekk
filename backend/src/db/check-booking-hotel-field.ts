import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('🔍 Checking booking fields...\n');

// Get all columns from bookings table
const tableInfo = db.prepare(`PRAGMA table_info(bookings)`).all();

console.log('📋 Bookings table columns:');
tableInfo.forEach((col: any) => {
  console.log(`  - ${col.name} (${col.type})`);
});

// Get the specific booking
const booking = db.prepare(`
  SELECT * FROM bookings WHERE booking_code = 'B-202511-7578'
`).get();

console.log('\n📊 Booking B-202511-7578:');
console.log(JSON.stringify(booking, null, 2));

db.close();
