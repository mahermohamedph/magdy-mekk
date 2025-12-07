import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const settings = sqliteTable('settings', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  key: text('key').notNull().unique(),
  value: text('value').notNull(),
  category: text('category').notNull(), // general, company, receipt, codes
  description: text('description'),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});



