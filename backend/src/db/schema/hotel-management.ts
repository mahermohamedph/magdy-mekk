import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './users';

/**
 * نظام إدارة الفنادق الجديد
 * إدارة فنادق مثل شاري، مجار، إلخ
 * اختياري - يمكن استخدامه أو لا
 */
export const hotelManagementCompanies = sqliteTable('hotel_management_companies', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // اسم شركة الإدارة (مثل: شاري، مجار)
  name: text('name').notNull().unique(),
  
  // نوع الشركة
  type: text('type').notNull().default('management'), // management, chain, group
  
  // معلومات الاتصال
  contactPerson: text('contact_person'),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  
  // حالة التفعيل
  isActive: integer('is_active').notNull().default(1), // 1 = active, 0 = inactive
  
  // ملاحظات
  notes: text('notes'),
  
  // Audit
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * الفنادق المرتبطة بشركات الإدارة
 */
export const managedHotels = sqliteTable('managed_hotels', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // شركة الإدارة
  managementCompanyId: integer('management_company_id').notNull()
    .references(() => hotelManagementCompanies.id, { onDelete: 'cascade' }),
  
  // معلومات الفندق
  name: text('name').notNull(),
  city: text('city').notNull(),
  country: text('country').default('مصر'),
  stars: integer('stars'), // 1-5
  address: text('address'),
  
  // معلومات الاتصال
  phone: text('phone'),
  email: text('email'),
  website: text('website'),
  
  // التفاصيل
  roomCount: integer('room_count'),
  seaViewRooms: integer('sea_view_rooms').default(0), // عدد غرف Sea View
  gardenViewRooms: integer('garden_view_rooms').default(0), // عدد غرف Garden View
  facilities: text('facilities'), // JSON array
  
  // الأسعار
  buyPricePerNight: integer('buy_price_per_night'), // سعر الشراء للغرفة/الليلة
  sellPricePerNight: integer('sell_price_per_night'), // سعر البيع للغرفة/الليلة
  
  // حالة التفعيل
  isActive: integer('is_active').notNull().default(1),
  
  // ملاحظات
  notes: text('notes'),
  
  // Audit
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * أسعار الفنادق (اختياري)
 */
export const hotelPricing = sqliteTable('hotel_pricing', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // الفندق
  hotelId: integer('hotel_id').notNull()
    .references(() => managedHotels.id, { onDelete: 'cascade' }),
  
  // نوع الغرفة
  roomType: text('room_type').notNull(), // Single, Double, Triple, Suite
  
  // نوع الوجبات
  boardType: text('board_type').notNull(), // BB, HB, FB, AI
  
  // السعر
  pricePerNight: integer('price_per_night').notNull(),
  currency: text('currency').default('EGP'),
  
  // الفترة
  season: text('season'), // low, high, peak
  startDate: text('start_date'),
  endDate: text('end_date'),
  
  // Audit
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

