import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { companies } from './companies';
import { users } from './users';
import { busTrips } from './buses';

/**
 * حجوزات النقل B2B (كراسي الباص للشركات)
 */
export const b2bTransportBookings = sqliteTable('b2b_transport_bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // رقم الإيصال
  receiptNumber: text('receipt_number').unique(),
  
  // الشركة
  companyId: integer('company_id').notNull().references(() => companies.id),
  
  // معلومات العميل
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  
  // تفاصيل الرحلة
  busTripId: integer('bus_trip_id').notNull().references(() => busTrips.id),
  seatNumber: text('seat_number').notNull(), // رقم الكرسي
  seatNumbers: text('seat_numbers'), // JSON array إذا كان أكثر من كرسي
  
  // المالية
  sellingPrice: real('selling_price').notNull(), // سعر البيع للشركة
  costPrice: real('cost_price').default(0), // سعر التكلفة (يضيفه المحاسب)
  paidAmount: real('paid_amount').default(0),
  remainingAmount: real('remaining_amount').default(0),
  
  // حالة الحجز
  status: text('status').notNull().default('confirmed'), // confirmed, cancelled
  
  // ملاحظات
  notes: text('notes'),
  
  // بيانات المسافرين (JSON array) - إذا كان هناك أكثر من مسافر
  passengers: text('passengers'), // JSON: [{name, phone, seatNumber}, ...]
  
  // Audit
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * حجوزات الحج والعمرة والتأشيرات B2B
 */
export const b2bHajjUmrahVisaBookings = sqliteTable('b2b_hajj_umrah_visa_bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // رقم الإيصال
  receiptNumber: text('receipt_number').unique(),
  
  // الشركة
  companyId: integer('company_id').notNull().references(() => companies.id),
  
  // نوع الحجز
  bookingType: text('booking_type').notNull(), // 'hajj' | 'umrah' | 'visa'
  
  // معلومات العميل
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  passportNumber: text('passport_number'),
  
  // تفاصيل الحجز
  travelDate: text('travel_date'),
  returnDate: text('return_date'),
  packageDetails: text('package_details'), // JSON
  visaType: text('visa_type'), // للحج/العمرة
  visaCountry: text('visa_country'), // للتأشيرات
  
  // المالية
  sellingPrice: real('selling_price').notNull(),
  costPrice: real('cost_price').default(0),
  paidAmount: real('paid_amount').default(0),
  remainingAmount: real('remaining_amount').default(0),
  
  // حالة الحجز
  status: text('status').notNull().default('confirmed'),
  
  // ملاحظات
  notes: text('notes'),
  
  // Audit
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * حجوزات الطيران B2B
 */
export const b2bFlightBookings = sqliteTable('b2b_flight_bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // رقم الإيصال
  receiptNumber: text('receipt_number').unique(),
  
  // الشركة
  companyId: integer('company_id').notNull().references(() => companies.id),
  
  // معلومات العميل
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  passportNumber: text('passport_number'),
  
  // تفاصيل الرحلة
  flightDetails: text('flight_details'), // JSON: { from, to, date, airline, flightNumber, class }
  departureDate: text('departure_date'),
  returnDate: text('return_date'),
  isRoundTrip: integer('is_round_trip').default(0),
  
  // المالية
  sellingPrice: real('selling_price').notNull(),
  costPrice: real('cost_price').default(0),
  paidAmount: real('paid_amount').default(0),
  remainingAmount: real('remaining_amount').default(0),
  
  // حالة الحجز
  status: text('status').notNull().default('confirmed'),
  
  // ملاحظات
  notes: text('notes'),
  
  // Audit
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * حجوزات الغرف B2B (نفس company_bookings لكن محسّن)
 */
export const b2bRoomBookings = sqliteTable('b2b_room_bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // رقم الإيصال
  receiptNumber: text('receipt_number').unique(),
  
  // الشركة
  companyId: integer('company_id').notNull().references(() => companies.id),
  
  // نوع الحجز
  bookingType: text('booking_type').notNull(), // 'we_sell' | 'we_buy'
  
  // معلومات العميل
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  
  // تفاصيل الإقامة
  hotelName: text('hotel_name'),
  roomType: text('room_type'), // Single, Double, Triple, Suite
  boardType: text('board_type'), // BB, HB, FB, AI
  travelDate: text('travel_date'),
  nights: integer('nights').default(1),
  adults: integer('adults').default(0),
  children: integer('children').default(0),
  
  // المالية
  sellingPrice: real('selling_price').notNull(), // سعر البيع
  costPrice: real('cost_price').default(0), // سعر التكلفة
  paidAmount: real('paid_amount').default(0),
  remainingAmount: real('remaining_amount').default(0),
  
  // حالة الحجز
  status: text('status').notNull().default('confirmed'),
  
  // ملاحظات
  notes: text('notes'),
  
  // Audit
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

