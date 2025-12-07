/**
 * Migration Script: Sync Existing Bookings to Airline Transactions
 * يقوم بنقل الحجوزات الموجودة إلى جدول معاملات الشركات
 */

import Database from 'better-sqlite3';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = resolve(__dirname, '../data/app.db');
const db = new Database(dbPath);

console.log('🔄 Starting migration: Sync existing bookings to airline_transactions...\n');

try {
    // 1. جلب جميع الحجوزات التي لم تُسجّل بعد في airlineTransactions
    const bookingsQuery = `
    SELECT 
      fb.id,
      fb.booking_reference,
      fb.airline_id,
      fb.customer_name,
      fb.supplier_cost,
      fb.total_passengers,
      fb.booking_date,
      fb.created_by
    FROM flight_bookings fb
    WHERE fb.supplier_cost > 0
      AND NOT EXISTS (
        SELECT 1 FROM airline_transactions at
        WHERE at.booking_id = fb.id
      )
    ORDER BY fb.id;
  `;

    const bookings = db.prepare(bookingsQuery).all();

    console.log(`📋 Found ${bookings.length} bookings to migrate\n`);

    if (bookings.length === 0) {
        console.log('✅ No bookings need migration. All done!');
        db.close();
        process.exit(0);
    }

    // 2. إضافة معاملة لكل حجز
    const insertStmt = db.prepare(`
    INSERT INTO airline_transactions (
      airline_id,
      booking_id,
      transaction_type,
      transaction_date,
      debit,
      credit,
      description,
      created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

    const updateAirlineStmt = db.prepare(`
    UPDATE airlines
    SET 
      total_debit = (
        SELECT COALESCE(SUM(debit), 0) FROM airline_transactions WHERE airline_id = ?
      ),
      total_credit = (
        SELECT COALESCE(SUM(credit), 0) FROM airline_transactions WHERE airline_id = ?
      ),
      current_balance = (
        SELECT COALESCE(SUM(credit), 0) - COALESCE(SUM(debit), 0) 
        FROM airline_transactions 
        WHERE airline_id = ?
      ),
      updated_at = ?
    WHERE id = ?
  `);

    let migratedCount = 0;
    const airlineIds = new Set();

    for (const booking of bookings) {
        const totalCost = (booking.supplier_cost || 0) * (booking.total_passengers || 1);

        try {
            insertStmt.run(
                booking.airline_id,
                booking.id,
                'booking',
                booking.booking_date || new Date().toISOString(),
                totalCost,
                0,
                `حجز ${booking.booking_reference} - ${booking.customer_name || 'عميل'} (ترحيل تلقائي)`,
                booking.created_by || null
            );

            airlineIds.add(booking.airline_id);
            migratedCount++;

            console.log(`  ✅ Booking #${booking.id} (${booking.booking_reference}) - ${totalCost} ج.م`);
        } catch (err) {
            console.error(`  ❌ Failed to migrate booking #${booking.id}:`, err.message);
        }
    }

    console.log(`\n📊 Migrated ${migratedCount} bookings successfully\n`);

    // 3. تحديث أرصدة الشركات
    console.log('🔄 Updating airline balances...\n');

    const now = new Date().toISOString();
    for (const airlineId of airlineIds) {
        updateAirlineStmt.run(airlineId, airlineId, airlineId, now, airlineId);
        console.log(`  ✅ Updated airline #${airlineId}`);
    }

    console.log(`\n✅ Migration completed successfully!`);
    console.log(`   - ${migratedCount} bookings added to airline_transactions`);
    console.log(`   - ${airlineIds.size} airlines updated\n`);

} catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
} finally {
    db.close();
}
