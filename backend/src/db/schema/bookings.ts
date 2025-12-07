import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { customers } from './customers';
import { users } from './users';
import { partners } from './partners';
import { packages } from './packages';
import { hotels } from './hotels';
import { paymentMethods } from './payment-methods';
import { busTrips } from './buses';

export const bookings = sqliteTable('bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingCode: text('booking_code').notNull().unique(),
  receiptNumber: text('receipt_number').unique(), // رقم الإيصال التسلسلي الموحد
  customerId: integer('customer_id').notNull().references(() => customers.id),
  customerCode: text('customer_code').notNull(),
  employeeId: integer('employee_id').notNull().references(() => users.id),
  partnerId: integer('partner_id').references(() => partners.id),
  packageId: integer('package_id').references(() => packages.id),

  // Trip details
  tripDate: text('trip_date').notNull(),
  location: text('location').notNull(),
  hotelId: integer('hotel_id').references(() => hotels.id),
  customHotelName: text('custom_hotel_name'), // فندق يدوي (اختياري) - إذا تم ملؤه، يُستخدم بدلاً من hotelId
  nights: integer('nights').notNull(),

  // Pricing
  adultsCount: integer('adults_count').notNull(),
  childrenCount: integer('children_count').notNull().default(0),
  basePricePp: real('base_price_pp').notNull(),
  childPrice: real('child_price').notNull().default(0),

  // Bus seats
  baseBusSeats: integer('base_bus_seats').notNull().default(0),
  baseBusSeatPrice: real('base_bus_seat_price').notNull().default(0),
  extraBusSeats: integer('extra_bus_seats').notNull().default(0),
  extraBusSeatPrice: real('extra_bus_seat_price').notNull().default(0),

  roomsCount: integer('rooms_count').notNull(),
  totalPrice: real('total_price').notNull(),
  paidAmount: real('paid_amount').notNull().default(0),
  remainingAmount: real('remaining_amount').notNull(),
  discountAmount: real('discount_amount').notNull().default(0),

  paymentMethod: text('payment_method').default('cash'), // OLD - for backward compatibility, default to cash
  paymentMethodId: integer('payment_method_id').references(() => paymentMethods.id),
  busCollection: real('bus_collection').notNull().default(0),
  expensesTotal: real('expenses_total').notNull().default(0),
  expensesDetails: text('expenses_details'),

  // Transport assignment
  busTripId: integer('bus_trip_id').references(() => busTrips.id),

  // Room and board details (optional)
  roomType: text('room_type'), // single, double, triple, suite
  boardType: text('board_type'), // full_board, half_board, soft_all_inclusive, all_inclusive

  status: text('status').notNull().default('pending'), // pending, confirmed, partially_paid, paid, cancelled
  notes: text('notes'),

  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

export const bookingItems = sqliteTable('booking_items', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  itemType: text('item_type').notNull(), // room, bus_seat
  description: text('description'),
  quantity: integer('quantity').notNull(),
  unitPrice: real('unit_price').notNull(),
  totalPrice: real('total_price').notNull(),
});



