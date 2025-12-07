import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * Lead Assignments - نظام سحب العملاء المحتملين
 * يتتبع من سحب العميل ومتى وحالة المكالمة
 */
export const leadAssignments = sqliteTable('lead_assignments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Relations
  leadId: integer('lead_id').notNull(),
  salesUserId: integer('sales_user_id').notNull(), // موظف المبيعات اللي سحب العميل
  assignedTo: integer('assigned_to').notNull(), // Legacy column - required by database schema
  
  // Assignment Info
  assignedAt: text('assigned_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  assignedBy: integer('assigned_by'), // مين اللي عمل السحب (نفس الموظف أو Admin)
  
  // Call Status
  callStatus: text('call_status').notNull().default('pending'), // pending, called, no_answer, busy
  callOutcome: text('call_outcome'), // booked, will_visit_office, call_later, no_answer, not_interested, wrong_number
  callDate: text('call_date'), // تاريخ المكالمة
  callNotes: text('call_notes'), // ملاحظات المكالمة
  
  // Booking Info (if booked)
  bookingId: integer('booking_id'), // إذا تم الحجز
  bookedAt: text('booked_at'),
  
  // Next Action (if call_later or will_visit_office)
  nextActionDate: text('next_action_date'),
  nextActionTime: text('next_action_time'),
  nextActionType: text('next_action_type'), // call, visit, meeting
  
  // Status
  status: text('status').notNull().default('active'), // active, completed, cancelled
  completedAt: text('completed_at'),
  
  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

/**
 * Sales Daily Stats - إحصائيات يومية لكل موظف مبيعات
 */
export const salesDailyStats = sqliteTable('sales_daily_stats', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Relations
  salesUserId: integer('sales_user_id').notNull(),
  statsDate: text('stats_date').notNull(), // YYYY-MM-DD
  
  // Counts
  leadsPulled: integer('leads_pulled').notNull().default(0), // عدد العملاء المسحوبين
  callsMade: integer('calls_made').notNull().default(0), // عدد المكالمات
  callsAnswered: integer('calls_answered').notNull().default(0), // عدد المكالمات المجابة
  callsNoAnswer: integer('calls_no_answer').notNull().default(0), // لم يرد
  
  // Outcomes
  bookingsCreated: integer('bookings_created').notNull().default(0), // عدد الحجوزات
  willVisitOffice: integer('will_visit_office').notNull().default(0), // سيزور المكتب
  callLater: integer('call_later').notNull().default(0), // مكالمة لاحقة
  notInterested: integer('not_interested').notNull().default(0), // غير مهتم
  
  // Revenue
  totalRevenue: integer('total_revenue').notNull().default(0), // إجمالي الإيرادات من الحجوزات
  
  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

export type LeadAssignment = typeof leadAssignments.$inferSelect;
export type NewLeadAssignment = typeof leadAssignments.$inferInsert;
export type SalesDailyStat = typeof salesDailyStats.$inferSelect;
export type NewSalesDailyStat = typeof salesDailyStats.$inferInsert;
