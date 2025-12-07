/**
 * Expenses Schema - نظام المصروفات
 */

import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const expenses = sqliteTable('expenses', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  
  // معلومات المصروف
  category: text('category').notNull(), // transport, hotel, food, guide, other
  description: text('description').notNull(),
  amount: real('amount').notNull(),
  
  // طريقة الدفع
  paymentMethodId: integer('payment_method_id').notNull(),
  paymentMethodName: text('payment_method_name'),
  
  // المرجع
  referenceType: text('reference_type'), // booking, partner, employee, other
  referenceId: integer('reference_id'),
  
  // التفاصيل
  date: text('date').notNull(),
  notes: text('notes'),
  receiptNumber: text('receipt_number'),
  
  // المستخدم
  createdBy: integer('created_by').notNull(),
  createdByName: text('created_by_name'),
  
  // Timestamps
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;
