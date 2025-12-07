import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// WhatsApp Sessions
export const whatsappSessions = sqliteTable('whatsapp_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  phone: text('phone'),
  qrCode: text('qr_code'),
  status: text('status').notNull().default('disconnected'), // disconnected, connecting, connected, failed
  connectedAt: text('connected_at'),
  disconnectedAt: text('disconnected_at'),
  lastError: text('last_error'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// WhatsApp Messages
export const whatsappMessages = sqliteTable('whatsapp_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  to: text('to').notNull(), // Phone number
  message: text('message').notNull(),
  type: text('type').notNull().default('text'), // text, image, document
  mediaPath: text('media_path'),
  status: text('status').notNull().default('pending'), // pending, sent, failed, delivered, read
  retryCount: integer('retry_count').notNull().default(0),
  maxRetries: integer('max_retries').notNull().default(3),
  errorMessage: text('error_message'),
  sentAt: text('sent_at'),
  deliveredAt: text('delivered_at'),
  readAt: text('read_at'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// WhatsApp Templates
export const whatsappTemplates = sqliteTable('whatsapp_templates', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  content: text('content').notNull(),
  variables: text('variables'), // JSON array of variable names
  description: text('description'),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// WhatsApp Logs
export const whatsappLogs = sqliteTable('whatsapp_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  action: text('action').notNull(), // qr_generated, connected, disconnected, message_sent, message_failed, etc.
  data: text('data'), // JSON data
  level: text('level').notNull().default('info'), // info, warn, error
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

// Export types
export type WhatsAppSession = typeof whatsappSessions.$inferSelect;
export type NewWhatsAppSession = typeof whatsappSessions.$inferInsert;

export type WhatsAppMessage = typeof whatsappMessages.$inferSelect;
export type NewWhatsAppMessage = typeof whatsappMessages.$inferInsert;

export type WhatsAppTemplate = typeof whatsappTemplates.$inferSelect;
export type NewWhatsAppTemplate = typeof whatsappTemplates.$inferInsert;

export type WhatsAppLog = typeof whatsappLogs.$inferSelect;
export type NewWhatsAppLog = typeof whatsappLogs.$inferInsert;

