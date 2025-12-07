import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

/**
 * System Audit Log - سجل متابعة التعديلات
 * يسجل جميع العمليات في النظام
 */
export const systemAuditLog = sqliteTable('system_audit_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // Operation Details
  action: text('action').notNull(), // create, update, delete, view, login, logout, transfer, etc.
  entityType: text('entity_type').notNull(), // booking, customer, flight, payment, etc.
  entityId: integer('entity_id'), // ID of the affected entity
  
  // Description
  description: text('description').notNull(), // وصف العملية بالعربية
  details: text('details'), // تفاصيل إضافية (JSON)
  
  // Changes Tracking
  oldValues: text('old_values'), // JSON - القيم القديمة
  newValues: text('new_values'), // JSON - القيم الجديدة
  
  // User Information
  userId: integer('user_id').notNull(),
  userName: text('user_name').notNull(),
  userRole: text('user_role'),
  
  // Request Information
  method: text('method'), // GET, POST, PUT, DELETE
  endpoint: text('endpoint'), // API endpoint
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  
  // Status
  status: text('status').default('success'), // success, error, warning
  errorMessage: text('error_message'), // في حالة الخطأ
  
  // Timestamp
  timestamp: text('timestamp').notNull().default(sql`CURRENT_TIMESTAMP`),
});

