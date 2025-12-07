import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const customers = sqliteTable('customers', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  customerCode: text('customer_code').notNull().unique(),
  name: text('name').notNull(),
  phone1: text('phone1').notNull(),
  phone2: text('phone2'),
  email: text('email'),
  address: text('address'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});



