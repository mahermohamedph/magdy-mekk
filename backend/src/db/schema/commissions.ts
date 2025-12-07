import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { bookings } from './bookings';
import { partners } from './partners';

export const commissions = sqliteTable('commissions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  partnerId: integer('partner_id').notNull().references(() => partners.id),
  mode: text('mode').notNull(), // in, out
  basis: text('basis').notNull(), // percent, fixed
  rate: real('rate').notNull(),
  amount: real('amount').notNull(),
  isSettled: integer('is_settled', { mode: 'boolean' }).notNull().default(false),
  settledDate: text('settled_date'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});



