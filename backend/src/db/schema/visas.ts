import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { customers } from './customers';

export const visas = sqliteTable('visas', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  customerId: integer('customer_id').notNull().references(() => customers.id),
  type: text('type').notNull(), // Hajj, Umrah, Tourist
  passportNo: text('passport_no').notNull(),
  issueDate: text('issue_date'),
  expiryDate: text('expiry_date'),
  status: text('status').notNull().default('pending'), // pending, approved, rejected, expired
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});



