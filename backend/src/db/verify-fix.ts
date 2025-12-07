import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

const today = new Date().toISOString().split('T')[0];

console.log('✅ Verification Check\n');

const booking = db.prepare(`
  SELECT 
    b.booking_code,
    b.customer_id,
    b.bus_trip_id,
    b.hotel_id,
    c.name as customer_name,
    h.name as hotel_name
  FROM bookings b
  LEFT JOIN customers c ON b.customer_id = c.id
  LEFT JOIN hotels h ON b.hotel_id = h.id
  WHERE b.trip_date = ?
  AND b.booking_code = 'B-202511-7578'
`).get(today);

console.log('Booking Details:');
console.log(booking);

if (booking && (booking as any).bus_trip_id) {
  const seats = db.prepare(`
    SELECT * FROM bus_seat_reservations
    WHERE bus_trip_id = ? AND customer_id = ?
  `).all((booking as any).bus_trip_id, (booking as any).customer_id);
  
  console.log('\nSeat Reservations:');
  console.log(seats);
}

db.close();
