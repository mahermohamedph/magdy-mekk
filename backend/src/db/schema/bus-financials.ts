import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// Bus Partners (External Companies)
export const busPartners = sqliteTable('bus_partners', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    name: text('name').notNull(),
    contactPerson: text('contact_person'),
    phone: text('phone'),
    email: text('email'),
    address: text('address'),
    type: text('type').notNull().default('external'), // external (they have buses), agent (they book with us), both
    currentBalance: real('current_balance').notNull().default(0), // Positive = We owe them, Negative = They owe us (or vice versa, standard is usually: + Credit (Liability), - Debit (Asset))
    // Let's stick to: Positive = They have credit with us (We owe them). Negative = They owe us.
    totalDebit: real('total_debit').default(0), // We paid them / They booked with us (They owe us)
    totalCredit: real('total_credit').default(0), // We booked with them / They paid us (We owe them)
    notes: text('notes'),
    isActive: integer('is_active').default(1),
    createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Bus Partner Transactions (Financial Ledger)
export const busPartnerTransactions = sqliteTable('bus_partner_transactions', {
    id: integer('id').primaryKey({ autoIncrement: true }),
    partnerId: integer('partner_id').notNull().references(() => busPartners.id),
    transactionType: text('transaction_type').notNull(), // 'booking_out' (we booked with them), 'booking_in' (they booked with us), 'payment_out' (we paid them), 'payment_in' (they paid us), 'adjustment'
    amount: real('amount').notNull(),
    debit: real('debit').default(0), // Amount they owe us
    credit: real('credit').default(0), // Amount we owe them
    description: text('description'),
    referenceType: text('reference_type'), // 'booking', 'payment', 'manual'
    referenceId: integer('reference_id'), // Link to booking ID or payment ID
    transactionDate: text('transaction_date').notNull().default(sql`CURRENT_TIMESTAMP`),
    notes: text('notes'),
    createdBy: integer('created_by'),
});
