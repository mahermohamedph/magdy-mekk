import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './users';

/**
 * جدول الإيصالات الموحد
 * كل حجز (B2B أو عادي) له إيصال برقم تسلسلي فريد
 */
export const receipts = sqliteTable('receipts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // رقم الإيصال التسلسلي الفريد (REC-YYYYMMDD-0001)
  receiptNumber: text('receipt_number').notNull().unique(),
  
  // نوع الحجز المصدر
  sourceType: text('source_type').notNull(), 
  // 'booking' | 'b2b_transport' | 'b2b_hajj_umrah_visa' | 'b2b_flight' | 'b2b_room' | 'company_booking'
  
  // معرف الحجز المصدر
  sourceId: integer('source_id').notNull(),
  
  // معلومات الشركة (لحجوزات B2B)
  companyId: integer('company_id'), // Reference to companies table
  
  // معلومات العميل
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone'),
  
  // المبلغ
  amount: real('amount').notNull(),
  currency: text('currency').notNull().default('EGP'),
  
  // تفاصيل الحجز (JSON)
  bookingDetails: text('booking_details'), // JSON string
  
  // حالة الإيصال
  status: text('status').notNull().default('active'), // active, cancelled, void
  
  // ملاحظات
  notes: text('notes'),
  
  // Audit
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
  cancelledAt: text('cancelled_at'),
  cancelledBy: integer('cancelled_by').references(() => users.id),
});

