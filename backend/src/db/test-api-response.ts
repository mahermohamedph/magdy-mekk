import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || path.join(process.cwd(), 'data', 'app.db');
const db = new Database(dbPath);

const today = '2025-11-25';

console.log('🔍 Simulating API Response for /bookings/upcoming\n');

// Simulate the exact query from bookings.ts
const results = db.prepare(`
  SELECT 
    b.id as 'booking.id',
    b.booking_code as 'booking.bookingCode',
    b.customer_id as 'booking.customerId',
    b.hotel_id as 'booking.hotelId',
    b.bus_trip_id as 'booking.busTripId',
    b.partner_id as 'booking.partnerId',
    b.location as 'booking.location',
    b.room_type as 'booking.roomType',
    b.board_type as 'booking.boardType',
    b.adults_count as 'booking.adultsCount',
    b.children_count as 'booking.childrenCount',
    b.nights as 'booking.nights',
    b.rooms_count as 'booking.roomsCount',
    b.total_price as 'booking.totalPrice',
    b.paid_amount as 'booking.paidAmount',
    b.remaining_amount as 'booking.remainingAmount',
    b.status as 'booking.status',
    c.id as 'customer.id',
    c.name as 'customer.name',
    c.phone1 as 'customer.phone1',
    h.id as 'hotel.id',
    h.name as 'hotel.name',
    bt.id as 'busTrip.id',
    bt.route_from as 'busTrip.routeFrom',
    bt.route_to as 'busTrip.routeTo'
  FROM bookings b
  LEFT JOIN customers c ON b.customer_id = c.id
  LEFT JOIN hotels h ON b.hotel_id = h.id
  LEFT JOIN bus_trips bt ON b.bus_trip_id = bt.id
  WHERE b.trip_date = ?
  AND b.status != 'cancelled'
`).all(today);

console.log('📊 API Response:', JSON.stringify(results, null, 2));

// Now check seat reservations
if (results.length > 0) {
  const booking = results[0] as any;
  const busTripId = booking['booking.busTripId'];
  const customerId = booking['customer.id'];
  
  if (busTripId) {
    console.log('\n💺 Checking seat reservations for:');
    console.log(`   Bus Trip ID: ${busTripId}`);
    console.log(`   Customer ID: ${customerId}`);
    
    const passengers = db.prepare(`
      SELECT 
        bsr.id,
        bsr.seat_number as seatNumber,
        bsr.customer_id as customerId,
        bsr.booking_system as bookingSystem,
        c.name as customerName,
        c.phone1 as phone
      FROM bus_seat_reservations bsr
      LEFT JOIN customers c ON bsr.customer_id = c.id
      WHERE bsr.bus_trip_id = ?
      AND bsr.status = 'confirmed'
    `).all(busTripId);
    
    console.log('\n👥 Passengers Response:', JSON.stringify(passengers, null, 2));
    
    const passengerInfo = passengers.find((p: any) => p.customerId === customerId);
    console.log('\n✅ Passenger Info for this customer:', passengerInfo);
  }
}

db.close();
