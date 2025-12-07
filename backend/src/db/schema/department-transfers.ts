import { sqliteTable, integer, text, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './users';

/**
 * جدول التحويلات بين الإدارات
 * يسمح لكل إدارة بتحويل حجوزات/طلبات لإدارات أخرى للمراجعة قبل إرسالها للمحاسب
 */
export const departmentTransfers = sqliteTable('department_transfers', {
  id: integer('id').primaryKey({ autoIncrement: true }),

  // المصدر (من أين)
  sourceDepartment: text('source_department').notNull(), // 'bookings', 'hotels', 'flights', 'buses', 'internal_trips', 'pilgrimage', 'sales', 'b2b'
  sourceType: text('source_type').notNull(), // نوع المصدر: 'booking', 'room_booking', 'flight_booking', 'bus_booking', 'internal_trip', 'hajj', 'umrah', 'visa', 'b2b_room', etc.
  sourceId: integer('source_id').notNull(), // ID الحجز/الطلب الأصلي
  sourceCode: text('source_code'), // كود الحجز (مثل booking_code)
  customerName: text('customer_name'),
  customerId: integer('customer_id'), // ربط مع جدول العملاء

  // الوجهة (إلى أين)
  targetDepartment: text('target_department').notNull(), // 'hotels', 'flights', 'buses', 'internal_trips', 'pilgrimage', 'sales', 'b2b', 'accountant'
  targetType: text('target_type'), // نوع الوجهة (اختياري)

  // معلومات التحويل
  amount: real('amount').notNull(), // المبلغ المراد تحويله
  currency: text('currency').notNull().default('EGP'),
  notes: text('notes'), // ملاحظات من المرسل
  transferReason: text('transfer_reason'), // سبب التحويل

  // الحالة
  status: text('status').notNull().default('pending'), // pending, reviewed, approved, rejected, forwarded_to_accountant, cancelled
  reviewedAt: text('reviewed_at'), // تاريخ المراجعة
  reviewedBy: integer('reviewed_by').references(() => users.id), // من راجع التحويل
  reviewNotes: text('review_notes'), // ملاحظات المراجع

  // الأولوية والمواعيد النهائية
  priority: text('priority').default('normal'), // urgent, normal, low
  deadline: text('deadline'), // موعد نهائي للمراجعة (ISO date)
  deadlineReminderSent: integer('deadline_reminder_sent', { mode: 'boolean' }).default(false),

  // التحويل للمحاسب (إذا تم الموافقة)
  forwardedToAccountant: integer('forwarded_to_accountant', { mode: 'boolean' }).default(false),
  accountantTransferId: integer('accountant_transfer_id'), // ربط مع جدول accountant_transfers

  // إرجاع التحويل
  returnedAt: text('returned_at'),
  returnedBy: integer('returned_by').references(() => users.id),
  returnReason: text('return_reason'),

  // إلغاء التحويل
  cancelledAt: text('cancelled_at'),
  cancelledBy: integer('cancelled_by').references(() => users.id),
  cancellationReason: text('cancellation_reason'),

  // معلومات إضافية (JSON)
  meta: text('meta'), // معلومات إضافية مثل تفاصيل الحجز، نوع الغرفة، إلخ

  // معلومات المستخدمين
  createdBy: integer('created_by').references(() => users.id),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedBy: integer('updated_by').references(() => users.id),
  updatedAt: text('updated_at'),
});

