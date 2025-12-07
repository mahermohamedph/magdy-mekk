import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './users';
import { paymentMethods } from './payment-methods';

export const accountantTransfers = sqliteTable('accountant_transfers', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  sourceType: text('source_type').notNull(), // booking, flight_booking, pilgrimage_hajj, bus_private, ...
  sourceId: integer('source_id').notNull(),
  sourceCode: text('source_code'),
  customerName: text('customer_name'),

  employeeId: integer('employee_id').references(() => users.id),

  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('EGP'),

  suggestedPaymentMethodId: integer('suggested_payment_method_id').references(() => paymentMethods.id),

  status: text('status').notNull().default('pending'), // pending, confirmed, returned, cancelled
  notes: text('notes'),
  accountantNotes: text('accountant_notes'),

  destinationPaymentMethodId: integer('destination_payment_method_id').references(() => paymentMethods.id),
  confirmedAmount: real('confirmed_amount'),
  confirmedBy: integer('confirmed_by').references(() => users.id),
  confirmedAt: text('confirmed_at'),

  returnedBy: integer('returned_by').references(() => users.id),
  returnedAt: text('returned_at'),
  returnReason: text('return_reason'),

  meta: text('meta'), // JSON blob for additional info (e.g., booking type, seat info)

  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedBy: integer('updated_by').references(() => users.id),
  updatedAt: text('updated_at'),
});




