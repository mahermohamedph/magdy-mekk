/**
 * Bus Types & Advanced Layout Schema
 * نظام متقدم لأنواع الحافلات والتكوينات
 */

import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { buses } from './buses';

/**
 * Bus Types - أنواع الحافلات المتاحة
 * مرسيدس 600، مرسيدس 500، كوستر، هاي إيس، مينى باص
 */
export const busTypes = sqliteTable('bus_types', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Basic Info
  name: text('name').notNull().unique(), // مرسيدس 600، كوستر، إلخ
  nameEn: text('name_en').notNull(), // Mercedes 600, Coaster, etc.
  code: text('code').notNull().unique(), // MB600, MB500, COAST, HIACE, MINI
  
  // Specifications
  defaultCapacity: integer('default_capacity').notNull(), // السعة الافتراضية
  seatingLayout: text('seating_layout').notNull(), // 2+2, 3+2, etc.
  
  // Layout Configuration (JSON)
  layoutConfig: text('layout_config').notNull(), // JSON: {rows, columns, doors, driver}
  defaultVipSeats: text('default_vip_seats'), // JSON array: ["1A", "1B", "2A", "2B"]
  
  // Description
  description: text('description'),
  imageUrl: text('image_url'),
  
  // Status
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  
  // Metadata
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * Bus Layout Configurations - تكوينات الحافلات الفعلية
 * كل حافلة لها تكوين خاص بها
 */
export const busLayoutConfigs = sqliteTable('bus_layout_configs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Relations
  busId: integer('bus_id').notNull().references(() => buses.id).unique(), // كل حافلة لها تكوين واحد
  busTypeId: integer('bus_type_id').notNull().references(() => busTypes.id),
  
  // Custom Configuration
  totalSeats: integer('total_seats').notNull(),
  customLayout: text('custom_layout'), // JSON: تكوين مخصص إذا تم التعديل
  
  // VIP & Special Seats
  vipSeats: text('vip_seats'), // JSON array: ["1A", "1B", "2A", "2B"]
  disabledSeats: text('disabled_seats'), // JSON array: مقاعد معطلة
  wheelchairSeats: text('wheelchair_seats'), // JSON array: مقاعد wheelchair
  
  // Pricing
  vipPriceMultiplier: real('vip_price_multiplier').notNull().default(1.5), // VIP = السعر العادي × 1.5
  
  // Notes
  notes: text('notes'),
  
  // Metadata
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * Bus Seat Details - تفاصيل كل مقعد
 * جدول مساعد لتخزين معلومات تفصيلية عن كل مقعد
 */
export const busSeatDetails = sqliteTable('bus_seat_details', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Relations
  busId: integer('bus_id').notNull().references(() => buses.id),
  layoutConfigId: integer('layout_config_id').notNull().references(() => busLayoutConfigs.id),
  
  // Seat Info
  seatNumber: text('seat_number').notNull(), // "1A", "2B", etc.
  rowNumber: integer('row_number').notNull(),
  columnPosition: text('column_position').notNull(), // "left", "right"
  
  // Seat Type
  seatType: text('seat_type').notNull().default('normal'), // normal, vip, wheelchair, disabled
  
  // Position & Status
  isWindowSeat: integer('is_window_seat', { mode: 'boolean' }).notNull().default(false),
  isAisleSeat: integer('is_aisle_seat', { mode: 'boolean' }).notNull().default(false),
  isNearDoor: integer('is_near_door', { mode: 'boolean' }).notNull().default(false),
  isNearBathroom: integer('is_near_bathroom', { mode: 'boolean' }).notNull().default(false),
  
  // Status
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  
  // Metadata
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Type exports
export type BusType = typeof busTypes.$inferSelect;
export type NewBusType = typeof busTypes.$inferInsert;
export type BusLayoutConfig = typeof busLayoutConfigs.$inferSelect;
export type NewBusLayoutConfig = typeof busLayoutConfigs.$inferInsert;
export type BusSeatDetail = typeof busSeatDetails.$inferSelect;
export type NewBusSeatDetail = typeof busSeatDetails.$inferInsert;
