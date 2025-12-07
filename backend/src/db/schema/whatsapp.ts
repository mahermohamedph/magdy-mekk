import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// WhatsApp Session
export const whatsappSession = sqliteTable('whatsapp_session', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sessionData: text('session_data'), // JSON session data
  qrCode: text('qr_code'),
  isConnected: integer('is_connected', { mode: 'boolean' }).notNull().default(false),
  phoneNumber: text('phone_number'),
  connectedAt: text('connected_at'),
  lastActivity: text('last_activity'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// WhatsApp Messages Log
export const whatsappMessages = sqliteTable('whatsapp_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  recipient: text('recipient').notNull(), // Changed from 'to' (reserved word)
  message: text('message').notNull(),
  type: text('type').notNull().default('text'), // text, image, document
  status: text('status').notNull().default('pending'), // pending, sent, delivered, failed
  relatedType: text('related_type'), // booking, customer, lead, payment
  relatedId: integer('related_id'),
  sentAt: text('sent_at'),
  deliveredAt: text('delivered_at'),
  error: text('error'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export type WhatsAppSession = typeof whatsappSession.$inferSelect;
export type NewWhatsAppSession = typeof whatsappSession.$inferInsert;
export type WhatsAppMessage = typeof whatsappMessages.$inferSelect;
export type NewWhatsAppMessage = typeof whatsappMessages.$inferInsert;

