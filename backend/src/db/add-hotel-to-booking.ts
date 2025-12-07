import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('🏨 Checking hotels...\n');

// Get first hotel
const hotel = db.prepare(`
  SELECT id, name FROM hotels LIMIT 1
`).get();

if (hotel) {
  console.log('Found hotel:', hotel);
  
  // Update booking
  const result = db.prepare(`
    UPDATE bookings
    SET hotel_id = ?
    WHERE booking_code = 'B-202511-7578'
  `).run((hotel as any).id);
  
  console.log(`\n✅ Updated ${result.changes} booking(s) with hotel`);
  
  // Verify
  const updated = db.prepare(`
    SELECT b.booking_code, b.hotel_id, h.name as hotel_name
    FROM bookings b
    LEFT JOIN hotels h ON b.hotel_id = h.id
    WHERE b.booking_code = 'B-202511-7578'
  `).get();
  
  console.log('\n📊 Updated booking:', updated);
} else {
  console.log('⚠️  No hotels found in database');
}

db.close();
