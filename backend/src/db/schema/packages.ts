import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { hotels } from './hotels';

export const packages = sqliteTable('packages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  packageCode: text('package_code').notNull().unique(),
  title: text('title').notNull(),
  city: text('city').notNull(),
  nights: integer('nights').notNull(),
  basePricePerPerson: real('base_price_per_person').notNull(),
  hotelId: integer('hotel_id').references(() => hotels.id),
  includes: text('includes'),
  excludes: text('excludes'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

