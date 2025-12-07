import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('🔧 Fixing booking_system values...\n');

// Update the specific reservation to 'new'
const result = db.prepare(`
  UPDATE bus_seat_reservations
  SET booking_system = 'new'
  WHERE id = 3
`).run();

console.log(`✅ Updated ${result.changes} reservation(s) to 'new' system`);

// Verify
const updated = db.prepare(`
  SELECT id, seat_number, booking_system
  FROM bus_seat_reservations
  WHERE id = 3
`).get();

console.log('\n📊 Updated reservation:', updated);

db.close();
