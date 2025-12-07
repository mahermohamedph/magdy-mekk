import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './users';
import { departmentTransfers } from './department-transfers';

/**
 * جدول تعليقات التحويلات بين الإدارات
 * يسمح للمستخدمين بالتعليق على التحويلات مع إمكانية @mention
 */
export const departmentTransferComments = sqliteTable('department_transfer_comments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  transferId: integer('transfer_id').notNull().references(() => departmentTransfers.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id),
  comment: text('comment').notNull(), // نص التعليق (يدعم @mention)
  mentionedUserIds: text('mentioned_user_ids'), // JSON array of user IDs mentioned in comment
  attachments: text('attachments'), // JSON array of file paths/URLs
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

