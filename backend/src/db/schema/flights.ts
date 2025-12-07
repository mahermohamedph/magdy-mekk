import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * Airlines - شركات الطيران
 * إدارة شركات الطيران المتعامل معها
 */
export const airlines = sqliteTable('airlines', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  // Basic Info
  code: text('code').notNull().unique(), // كود الشركة (e.g., MS, EK, SV)
  nameAr: text('name_ar').notNull(), // مصر للطيران
  nameEn: text('name_en').notNull(), // EgyptAir
  country: text('country'), // البلد

  // Contact Info
  phone: text('phone'),
  email: text('email'),
  website: text('website'),
  address: text('address'),

  // Account Settings
  accountType: text('account_type').notNull().default('supplier'), // supplier, agent, partner
  creditLimit: real('credit_limit').default(0), // حد الائتمان
  paymentTerms: text('payment_terms'), // شروط الدفع

  // Financial
  currentBalance: real('current_balance').default(0), // الرصيد الحالي (موجب = لنا، سالب = علينا)
  totalDebit: real('total_debit').default(0), // إجمالي المدين (لهم علينا)
  totalCredit: real('total_credit').default(0), // إجمالي الدائن (لنا عندهم)

  // Status
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  notes: text('notes'),

  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: integer('created_by'),
  updatedAt: text('updated_at'),
  updatedBy: integer('updated_by'),
});

/**
 * Flights - الرحلات
 * تفاصيل رحلات الطيران
 */
export const flights = sqliteTable('flights', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  // Flight Info
  flightNumber: text('flight_number').notNull(), // رقم الرحلة (MS777)
  airlineId: integer('airline_id').notNull().references(() => airlines.id),

  // Route
  departureAirport: text('departure_airport').notNull(), // CAI
  departureCity: text('departure_city').notNull(), // القاهرة
  departureCountry: text('departure_country').notNull(),

  arrivalAirport: text('arrival_airport').notNull(), // DXB
  arrivalCity: text('arrival_city').notNull(), // دبي
  arrivalCountry: text('arrival_country').notNull(),

  // Schedule
  departureDate: text('departure_date').notNull(),
  departureTime: text('departure_time').notNull(),
  arrivalDate: text('arrival_date').notNull(),
  arrivalTime: text('arrival_time').notNull(),

  // Flight Details
  duration: text('duration'), // مدة الرحلة
  aircraft: text('aircraft'), // نوع الطائرة
  stops: integer('stops').default(0), // عدد المحطات
  flightClass: text('flight_class'), // economy, business, first

  // Capacity
  totalSeats: integer('total_seats'),
  availableSeats: integer('available_seats'),

  // Pricing
  basePrice: real('base_price').notNull(), // السعر الأساسي
  tax: real('tax').default(0),
  fees: real('fees').default(0),

  // Status
  status: text('status').notNull().default('scheduled'), // scheduled, delayed, cancelled, completed

  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

export const flightBookings = sqliteTable('flight_bookings', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  // Booking Info
  bookingReference: text('booking_reference').notNull().unique(), // PNR
  bookingDate: text('booking_date').notNull(),

  // Flight
  flightId: integer('flight_id').references(() => flights.id),
  airlineId: integer('airline_id').notNull().references(() => airlines.id),

  // Manual Flight Entry (if flight not in system)
  manualFlightNumber: text('manual_flight_number'),
  manualRoute: text('manual_route'), // CAI-DXB
  manualDepartureDate: text('manual_departure_date'),
  manualDepartureTime: text('manual_departure_time'),

  // Customer
  customerId: integer('customer_id'), // ربط مع جدول العملاء
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  customerEmail: text('customer_email'),

  // Booking Type
  bookingType: text('booking_type').notNull(), // individual, group, package
  isDirectBooking: integer('is_direct_booking', { mode: 'boolean' }).default(true), // حجز مباشر أم عن طريق شركة

  // Financial (Basic)
  totalPassengers: integer('total_passengers').notNull().default(1),
  ticketPrice: real('ticket_price').notNull(), // سعر التذكرة
  totalAmount: real('total_amount').notNull(), // الإجمالي
  paidAmount: real('paid_amount').default(0), // المدفوع
  remainingAmount: real('remaining_amount').default(0), // المتبقي
  paymentMethodId: integer('payment_method_id'), // الخزينة/البنك المستلم

  // Cost & Profit (Legacy - kept for compatibility)
  costPrice: real('cost_price'), // سعر التكلفة من الشركة
  sellingPrice: real('selling_price'), // سعر البيع للعميل
  profit: real('profit'), // الربح
  commission: real('commission'), // العمولة

  // 🆕 Advanced Financial Fields
  supplierCost: real('supplier_cost').default(0), // تكلفة الشركة الفعلية
  agentCommission: real('agent_commission').default(0), // عمولة الوكيل
  netProfit: real('net_profit').default(0), // صافي الربح
  profitPercentage: real('profit_percentage').default(0), // نسبة الربح

  // 🆕 Airline Payment Tracking
  airlinePaymentStatus: text('airline_payment_status').default('pending'), // pending, partial, paid
  airlinePaidAmount: real('airline_paid_amount').default(0), // المدفوع للشركة
  airlineRemainingAmount: real('airline_remaining_amount').default(0), // المتبقي للشركة

  // 🆕 Source Tracking
  bookingSource: text('booking_source').default('direct'), // direct, external_agent, package, hotel_booking
  sourceDetails: text('source_details'), // تفاصيل إضافية
  relatedBookingId: integer('related_booking_id'), // ربط بحجز آخر
  bookingChannel: text('booking_channel').default('website'), // website, phone, whatsapp, office

  // 🆕 Additional Info
  agentId: integer('agent_id'), // الموظف المسؤول
  confirmationNumber: text('confirmation_number'), // رقم التأكيد من الشركة
  ticketNumbers: text('ticket_numbers'), // أرقام التذاكر

  // Airline Account (if booked through external airline)
  isExternalBooking: integer('is_external_booking', { mode: 'boolean' }).default(false),
  externalAirlineId: integer('external_airline_id').references(() => airlines.id),

  // Package Link
  packageId: integer('package_id'), // ربط مع الباكدج لو موجود

  // Status
  status: text('status').notNull().default('pending'), // pending, confirmed, cancelled, completed
  paymentStatus: text('payment_status').notNull().default('unpaid'), // unpaid, partial, paid, refunded

  // Notes
  notes: text('notes'),
  cancellationReason: text('cancellation_reason'),

  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: integer('created_by'),
  updatedAt: text('updated_at'),
  updatedBy: integer('updated_by'),
  cancelledAt: text('cancelled_at'),
  cancelledBy: integer('cancelled_by'),
});

/**
 * Flight Passengers - ركاب الطيران
 * تفاصيل الركاب لكل حجز
 */
export const flightPassengers = sqliteTable('flight_passengers', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  bookingId: integer('booking_id').notNull().references(() => flightBookings.id),

  // Passenger Info
  title: text('title'), // Mr, Mrs, Ms, Dr
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  dateOfBirth: text('date_of_birth'),
  gender: text('gender'), // male, female
  nationality: text('nationality'),

  // Passport Info
  passportNumber: text('passport_number'),
  passportIssueDate: text('passport_issue_date'),
  passportExpiryDate: text('passport_expiry_date'),
  passportCountry: text('passport_country'),

  // Contact
  phone: text('phone'),
  email: text('email'),

  // Ticket Info
  ticketNumber: text('ticket_number'),
  seatNumber: text('seat_number'),
  ticketClass: text('ticket_class'), // economy, business, first

  // Special Requirements
  mealPreference: text('meal_preference'),
  specialRequests: text('special_requests'),

  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * Airline Transactions - معاملات شركات الطيران
 * سجل التعاملات المالية مع شركات الطيران
 */
export const airlineTransactions = sqliteTable('airline_transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  // Transaction Info
  transactionDate: text('transaction_date').notNull(),
  transactionType: text('transaction_type').notNull(), // booking, payment, refund, commission, adjustment

  // Airline
  airlineId: integer('airline_id').notNull().references(() => airlines.id),

  // Reference
  bookingId: integer('booking_id').references(() => flightBookings.id),
  referenceNumber: text('reference_number'),

  // Amount
  debit: real('debit').default(0), // مدين (لهم علينا - نحن ندين لهم)
  credit: real('credit').default(0), // دائن (لنا عندهم - هم يدينون لنا)
  balance: real('balance'), // الرصيد بعد العملية

  // Payment Details
  paymentMethod: text('payment_method'), // cash, bank_transfer, credit_card
  paymentReference: text('payment_reference'),

  // Description
  description: text('description'),
  notes: text('notes'),

  // Accounting Integration
  journalEntryId: integer('journal_entry_id'), // ربط مع القيد المحاسبي

  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: integer('created_by'),
});

/**
 * Flight Payments - دفعات الطيران
 * سجل الدفعات من العملاء
 */
export const flightPayments = sqliteTable('flight_payments', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  bookingId: integer('booking_id').notNull().references(() => flightBookings.id),

  // Payment Info
  paymentDate: text('payment_date').notNull(),
  amount: real('amount').notNull(),
  paymentMethod: text('payment_method').notNull(), // cash, bank_transfer, credit_card, visa, installment

  // Details
  referenceNumber: text('reference_number'),
  notes: text('notes'),

  // Accounting
  treasuryTransactionId: integer('treasury_transaction_id'), // ربط مع الخزنة
  journalEntryId: integer('journal_entry_id'), // ربط مع القيد

  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: integer('created_by'),
});
