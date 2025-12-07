import { sqliteTable, integer, text, real, unique } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { buses, busTrips } from './buses';
import { customers } from './customers';

// Bus seat reservations table
export const busSeatReservations = sqliteTable('bus_seat_reservations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  busTripId: integer('bus_trip_id').notNull().references(() => busTrips.id),
  customerId: integer('customer_id').notNull().references(() => customers.id),
  seatNumber: text('seat_number').notNull(), // e.g., "1A", "2B", etc.
  pricePerSeat: real('price_per_seat').notNull(),
  bookingId: integer('booking_id'), // Link to main booking if exists
  status: text('status').notNull().default('confirmed'), // confirmed, cancelled, pending
  notes: text('notes'),

  // Financial & Partner Fields
  partnerId: integer('partner_id'), // Reference to bus_partners table (manual link for now to avoid circular deps if needed, or import)
  costPrice: real('cost_price').default(0), // Cost if external bus
  bookingType: text('booking_type').default('internal'), // internal, external_bus, agent_booking

  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: integer('created_by'),
  bookingSystem: text('booking_system', { enum: ['old', 'new'] }).notNull().default('old'),
}, (table) => {
  return {
    // Ensure same seat can't be booked twice for same trip
    uniqueSeatPerTrip: unique().on(table.busTripId, table.seatNumber),
  };
});

// Bus configurations (for different bus types)
export const busConfigurations = sqliteTable('bus_configurations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  busId: integer('bus_id').references(() => buses.id),
  busType: text('bus_type').notNull(), // mercedes, coaster, hiace, minibus
  seatLayout: text('seat_layout').notNull(), // JSON string with seat configuration
  totalSeats: integer('total_seats').notNull(),
  wheelchairSeats: text('wheelchair_seats'), // JSON array of seat numbers
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});
