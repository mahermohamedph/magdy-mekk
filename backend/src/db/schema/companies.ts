import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './users.js'; // Ensure users is imported if referenced

// Companies (B2B Partners - Hotels, Transport, Agents)
export const companies = sqliteTable('companies', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    type: text('type').notNull().default('agent'), // 'supplier' (gives us rooms), 'agent' (takes rooms from us), 'both'
    ownerName: text('owner_name'),
    salesRepName: text('sales_rep_name'), // Sales representative contact
    phone: text('phone'),
    email: text('email'),
    address: text('address'),
    location: text('location'), // e.g., Cairo, Sharm

    // Financials
    currentBalance: real('current_balance').notNull().default(0),
    // Positive = They have credit (We owe them)
    // Negative = They have debit (They owe us)

    notes: text('notes'),
    isActive: integer('is_active').default(1),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Company Bookings
export const companyBookings = sqliteTable('company_bookings', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    receiptNumber: text('receipt_number').unique(), // رقم الإيصال التسلسلي الموحد
    companyId: integer('company_id').notNull().references(() => companies.id),

    // Customer Details
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone'),

    // Booking Details
    hotelName: text('hotel_name'),
    roomType: text('room_type'), // e.g., Single, Double
    boardType: text('board_type'), // e.g., BB, HB, All Inclusive
    travelDate: text('travel_date'),
    nights: integer('nights').default(1),

    // Pax Details
    adults: integer('adults').default(0),
    children: integer('children').default(0),

    // Transport Details (if applicable)
    mainSeats: integer('main_seats').default(0),
    extraSeats: integer('extra_seats').default(0),

    // Financials
    adultPrice: real('adult_price').default(0),
    childPrice: real('child_price').default(0),

    totalAmount: real('total_amount').notNull().default(0), // Revenue (What customer/agent pays us)
    costAmount: real('cost_amount').default(0), // Cost (What we pay the supplier)
    paidAmount: real('paid_amount').default(0),
    remainingAmount: real('remaining_amount').default(0),

    paymentMethod: text('payment_method'), // Cash, Bank, etc.
    bookingType: text('booking_type').notNull().default('we_sell'), // 'we_sell' (Agent buys from us), 'we_buy' (We buy from Supplier)

    status: text('status').default('confirmed'),
    notes: text('notes'),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
    createdBy: integer('created_by'),
});

// Company Transactions (Ledger)
export const companyTransactions = sqliteTable('company_transactions', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    companyId: integer('company_id').notNull().references(() => companies.id),
    bookingId: integer('booking_id').references(() => companyBookings.id),

    transactionType: text('transaction_type').notNull(),
    // 'booking_debit' (They owe us), 'booking_credit' (We owe them), 
    // 'payment_in' (They paid us), 'payment_out' (We paid them)

    amount: real('amount').notNull(),
    debit: real('debit').default(0), // Increases what they owe us
    credit: real('credit').default(0), // Increases what we owe them

    description: text('description'),
    documentNumber: text('document_number'), // Added for invoices/receipts
    transactionDate: text('transaction_date').notNull().default(sql`CURRENT_TIMESTAMP`),

    createdBy: integer('created_by'),
});
