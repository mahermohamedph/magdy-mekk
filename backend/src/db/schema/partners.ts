import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const partners = sqliteTable('partners', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  partnerCode: text('partner_code').notNull().unique(),
  type: text('type').notNull(), // Supplier, Channel, Transport, Hotel, Airline, Agency
  name: text('name').notNull(),
  phones: text('phones'), // Multiple phones as JSON or comma-separated
  commissionType: text('commission_type').notNull(), // percent, fixed
  commissionValue: real('commission_value').notNull().default(0),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// Suppliers (sub-table for partners)
export const suppliers = sqliteTable('suppliers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  partnerId: integer('partner_id').notNull().references(() => partners.id),
  category: text('category').notNull(),
  contact: text('contact'),
  terms: text('terms'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

