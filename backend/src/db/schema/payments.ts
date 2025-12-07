import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { bookings } from './bookings';

export const payments = sqliteTable('payments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  amount: real('amount').notNull(),
  method: text('method').notNull(), // cash, card, bank_transfer
  date: text('date').notNull(),
  reference: text('reference'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const expenses = sqliteTable('expenses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').references(() => bookings.id),
  category: text('category').notNull(),
  amount: real('amount').notNull(),
  date: text('date').notNull(),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const pettyCash = sqliteTable('petty_cash', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  txnCode: text('txn_code').notNull().unique(),
  type: text('type').notNull(), // in, out
  amount: real('amount').notNull(),
  date: text('date').notNull(),
  reference: text('reference'),
  notes: text('notes'),
  employeeId: integer('employee_id'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});



