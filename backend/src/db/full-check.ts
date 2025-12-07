import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

console.log('📂 Database path:', dbPath);
console.log('\n' + '='.repeat(60));
console.log('🔍 FULL DATABASE CHECK');
console.log('='.repeat(60) + '\n');

// 1. Check today's date
const today = new Date().toISOString().split('T')[0];
console.log('📅 Today:', today);

// 2. Check all bookings for today
console.log('\n' + '-'.repeat(60));
console.log('📋 BOOKINGS FOR TODAY');
console.log('-'.repeat(60));

const todaysBookings = db.prepare(`
  SELECT 
    b.id,
    b.booking_code,
    b.customer_id,
    b.hotel_id,
    b.bus_trip_id,
    b.partner_id,
    b.trip_date,
    b.status,
    c.name as customer_name,
    c.phone1 as customer_phone,
    h.name as hotel_name
  FROM bookings b
  LEFT JOIN customers c ON b.customer_id = c.id
  LEFT JOIN hotels h ON b.hotel_id = h.id
  WHERE b.trip_date = ?
  AND b.status != 'cancelled'
`).all(today);

console.log(`Found ${todaysBookings.length} bookings for today\n`);

todaysBookings.forEach((booking: any, index: number) => {
  console.log(`${index + 1}. Booking: ${booking.booking_code}`);
  console.log(`   Customer: ${booking.customer_name} (ID: ${booking.customer_id})`);
  console.log(`   Phone: ${booking.customer_phone || 'N/A'}`);
  console.log(`   Hotel: ${booking.hotel_name || 'NULL'} (ID: ${booking.hotel_id || 'NULL'})`);
  console.log(`   Bus Trip ID: ${booking.bus_trip_id || 'NULL'}`);
  console.log(`   Partner ID: ${booking.partner_id || 'NULL'}`);
  console.log(`   Status: ${booking.status}`);
  console.log('');
});

// 3. Check bus trips
console.log('-'.repeat(60));
console.log('🚌 BUS TRIPS');
console.log('-'.repeat(60));

const busTrips = db.prepare(`
  SELECT 
    bt.id,
    bt.route_from,
    bt.route_to,
    bt.trip_date,
    bt.departure_time,
    b.name as bus_name,
    b.capacity
  FROM bus_trips bt
  LEFT JOIN buses b ON bt.bus_id = b.id
  WHERE bt.trip_date >= ?
  ORDER BY bt.trip_date, bt.departure_time
  LIMIT 10
`).all(today);

console.log(`Found ${busTrips.length} bus trips\n`);

busTrips.forEach((trip: any, index: number) => {
  console.log(`${index + 1}. Trip ID: ${trip.id}`);
  console.log(`   Route: ${trip.route_from} → ${trip.route_to}`);
  console.log(`   Date: ${trip.trip_date} at ${trip.departure_time}`);
  console.log(`   Bus: ${trip.bus_name} (Capacity: ${trip.capacity})`);
  console.log('');
});

// 4. Check bus seat reservations
console.log('-'.repeat(60));
console.log('💺 BUS SEAT RESERVATIONS');
console.log('-'.repeat(60));

const seatReservations = db.prepare(`
  SELECT 
    bsr.id,
    bsr.bus_trip_id,
    bsr.customer_id,
    bsr.seat_number,
    bsr.price_per_seat,
    bsr.booking_system,
    bsr.status,
    c.name as customer_name,
    bt.route_from,
    bt.route_to,
    bt.trip_date
  FROM bus_seat_reservations bsr
  LEFT JOIN customers c ON bsr.customer_id = c.id
  LEFT JOIN bus_trips bt ON bsr.bus_trip_id = bt.id
  WHERE bt.trip_date >= ?
  ORDER BY bt.trip_date, bsr.bus_trip_id, bsr.seat_number
  LIMIT 20
`).all(today);

console.log(`Found ${seatReservations.length} seat reservations\n`);

seatReservations.forEach((seat: any, index: number) => {
  console.log(`${index + 1}. Seat: ${seat.seat_number} (Trip ID: ${seat.bus_trip_id})`);
  console.log(`   Customer: ${seat.customer_name} (ID: ${seat.customer_id})`);
  console.log(`   Route: ${seat.route_from} → ${seat.route_to}`);
  console.log(`   Date: ${seat.trip_date}`);
  console.log(`   Price: ${seat.price_per_seat} EGP`);
  console.log(`   Booking System: ${seat.booking_system || 'NULL'}`);
  console.log(`   Status: ${seat.status}`);
  console.log('');
});

// 5. Cross-check: Which bookings have bus trips but no seat reservations?
console.log('-'.repeat(60));
console.log('⚠️  BOOKINGS WITH BUS TRIPS BUT NO SEAT RESERVATIONS');
console.log('-'.repeat(60));

const bookingsWithoutSeats = db.prepare(`
  SELECT 
    b.booking_code,
    b.customer_id,
    b.bus_trip_id,
    c.name as customer_name
  FROM bookings b
  LEFT JOIN customers c ON b.customer_id = c.id
  WHERE b.bus_trip_id IS NOT NULL
  AND b.trip_date = ?
  AND b.status != 'cancelled'
  AND NOT EXISTS (
    SELECT 1 FROM bus_seat_reservations bsr
    WHERE bsr.bus_trip_id = b.bus_trip_id
    AND bsr.customer_id = b.customer_id
  )
`).all(today);

console.log(`Found ${bookingsWithoutSeats.length} bookings with bus trips but no seat reservations\n`);

bookingsWithoutSeats.forEach((booking: any, index: number) => {
  console.log(`${index + 1}. Booking: ${booking.booking_code}`);
  console.log(`   Customer: ${booking.customer_name} (ID: ${booking.customer_id})`);
  console.log(`   Bus Trip ID: ${booking.bus_trip_id}`);
  console.log(`   ⚠️  NO SEAT RESERVATION FOUND!`);
  console.log('');
});

// 6. Check hotels
console.log('-'.repeat(60));
console.log('🏨 HOTELS');
console.log('-'.repeat(60));

const hotels = db.prepare(`
  SELECT id, name, location FROM hotels LIMIT 10
`).all();

console.log(`Found ${hotels.length} hotels\n`);

hotels.forEach((hotel: any, index: number) => {
  console.log(`${index + 1}. ${hotel.name} (ID: ${hotel.id}) - ${hotel.location || 'N/A'}`);
});

console.log('\n' + '='.repeat(60));
console.log('✅ CHECK COMPLETED');
console.log('='.repeat(60));

db.close();
