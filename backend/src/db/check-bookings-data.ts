import Database from 'better-sqlite3';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'sqlite.db');
const db = new Database(dbPath);

console.log('📂 Database path:', dbPath);
console.log('\n🔍 Checking data...\n');

// Check today's bookings
const today = new Date().toISOString().split('T')[0];
console.log('📅 Today:', today);

const todaysBookings = db.prepare(`
  SELECT 
    b.id, 
    b.booking_code, 
    b.customer_id, 
    b.bus_trip_id,
    b.hotel_id,
    b.trip_date,
    c.name as customer_name,
    h.name as hotel_name
  FROM bookings b
  LEFT JOIN customers c ON b.customer_id = c.id
  LEFT JOIN hotels h ON b.hotel_id = h.id
  WHERE b.trip_date = ?
  AND b.status != 'cancelled'
`).all(today);

console.log('\n📋 Today\'s bookings:', todaysBookings);

// Check if these bookings have bus seats
if (todaysBookings.length > 0) {
  console.log('\n💺 Checking seat reservations...');
  todaysBookings.forEach((booking: any) => {
    if (booking.bus_trip_id) {
      const seats = db.prepare(`
        SELECT *
        FROM bus_seat_reservations
        WHERE bus_trip_id = ? AND customer_id = ?
      `).all(booking.bus_trip_id, booking.customer_id);
      
      console.log(`\n  Booking ${booking.booking_code}:`);
      console.log(`  - Customer: ${booking.customer_name}`);
      console.log(`  - Hotel: ${booking.hotel_name || 'NULL'}`);
      console.log(`  - Bus Trip ID: ${booking.bus_trip_id}`);
      console.log(`  - Seats:`, seats);
    }
  });
}

// Check all seat reservations
const allSeats = db.prepare(`
  SELECT 
    bsr.*,
    c.name as customer_name
  FROM bus_seat_reservations bsr
  LEFT JOIN customers c ON bsr.customer_id = c.id
  LIMIT 10
`).all();

console.log('\n\n💺 All seat reservations (first 10):', allSeats);

db.close();
