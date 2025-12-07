import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const hajjUmrahGroups = sqliteTable('hajj_umrah_groups', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  type: text('type').notNull(), // 'hajj' or 'umrah'
  leaderName: text('leader_name'),
  leaderPhone: text('leader_phone'),
  capacity: integer('capacity').default(50),
  currentMembers: integer('current_members').default(0),
  travelDate: text('travel_date'),
  returnDate: text('return_date'),
  status: text('status').default('preparing'), // 'preparing', 'active', 'completed'
  notes: text('notes'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at')
});
