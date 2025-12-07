import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// License System
export const licenseSystem = sqliteTable('license_system', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  hardwareId: text('hardware_id').notNull().unique(),
  licenseKey: text('license_key').notNull().unique(),
  activatedAt: text('activated_at').notNull(),
  expiresAt: text('expires_at').notNull(),
  daysPurchased: integer('days_purchased').notNull(),
  isActive: integer('is_active', { mode: 'boolean' }).notNull().default(true),
  machineInfo: text('machine_info'), // JSON
  lastCheck: text('last_check'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text('updated_at'),
});

// License Checks Log
export const licenseChecks = sqliteTable('license_checks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  hardwareId: text('hardware_id').notNull(),
  checkResult: text('check_result').notNull(), // 'valid', 'expired', 'invalid', 'tampered'
  checkMessage: text('check_message'),
  createdAt: text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),
});

export type LicenseSystem = typeof licenseSystem.$inferSelect;
export type NewLicenseSystem = typeof licenseSystem.$inferInsert;
export type LicenseCheck = typeof licenseChecks.$inferSelect;
export type NewLicenseCheck = typeof licenseChecks.$inferInsert;

