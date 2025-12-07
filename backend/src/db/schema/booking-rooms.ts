import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { bookings } from './bookings';

// جدول الغرف المتعددة للحجز
export const bookingRooms = sqliteTable('booking_rooms', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  bookingId: integer('booking_id').notNull().references(() => bookings.id, { onDelete: 'cascade' }),
  roomType: text('room_type').notNull(), // single, double, triple, suite
  boardType: text('board_type').notNull(), // full_board, half_board, soft_all_inclusive, all_inclusive
  adultsCount: integer('adults_count').notNull().default(1),
  childrenCount: integer('children_count').notNull().default(0),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

