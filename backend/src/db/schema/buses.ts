import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { busPartners } from './bus-financials';

export const buses = sqliteTable('buses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  busCode: text('bus_code').notNull().unique(),
  name: text('name').notNull(),
  plateNo: text('plate_no'),
  capacity: integer('capacity').notNull(),
  defaultPricePerSeat: real('default_price_per_seat').notNull().default(0), // سعر البيع للعميل
  defaultCostPerSeat: real('default_cost_per_seat').default(0), // التكلفة علينا (للشركات الخارجية)
  ownerPartnerId: integer('owner_partner_id').references(() => busPartners.id), // الشركة المالكة
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const busTrips = sqliteTable('bus_trips', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  busId: integer('bus_id').notNull().references(() => buses.id),
  routeFrom: text('route_from').notNull(),
  routeTo: text('route_to').notNull(),
  tripDate: text('trip_date').notNull(),
  departureTime: text('departure_time'),
  arrivalTime: text('arrival_time'),
  notes: text('notes'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

