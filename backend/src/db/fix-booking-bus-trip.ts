import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('📂 Database path:', dbPath);
console.log('\n🔧 Fixing bookings with missing bus_trip_id...\n');

// Find seat reservations and update corresponding bookings
const seatsWithoutBookingLink = db.prepare(`
  SELECT 
    bsr.customer_id,
    bsr.bus_trip_id,
    bsr.booking_id,
    b.id as booking_id_from_table,
    b.booking_code,
    b.bus_trip_id as current_bus_trip_id
  FROM bus_seat_reservations bsr
  LEFT JOIN bookings b ON b.customer_id = bsr.customer_id 
    AND b.trip_date = (SELECT trip_date FROM bus_trips WHERE id = bsr.bus_trip_id)
  WHERE b.bus_trip_id IS NULL
  AND bsr.status = 'confirmed'
`).all();

console.log(`Found ${seatsWithoutBookingLink.length} bookings to fix\n`);

seatsWithoutBookingLink.forEach((item: any) => {
  console.log(`Fixing booking ${item.booking_code}:`);
  console.log(`  Customer ID: ${item.customer_id}`);
  console.log(`  Bus Trip ID: ${item.bus_trip_id}`);
  
  const result = db.prepare(`
    UPDATE bookings
    SET bus_trip_id = ?
    WHERE id = ?
  `).run(item.bus_trip_id, item.booking_id_from_table);
  
  console.log(`  ✅ Updated ${result.changes} booking(s)\n`);
});

console.log('🎉 Fix completed!');

db.close();
