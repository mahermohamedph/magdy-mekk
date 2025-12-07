/**
 * سكربت فحص شامل لجميع APIs
 * يتحقق من وجود الجداول والـ routes
 */

import { db } from '../db/index.js';
import { sql } from 'drizzle-orm';

interface TableCheck {
  name: string;
  exists: boolean;
  error?: string;
}

interface RouteCheck {
  path: string;
  method: string;
  status: 'ok' | 'error';
  error?: string;
}

async function checkDatabaseTables(): Promise<TableCheck[]> {
  const tables = [
    'users',
    'roles',
    'bookings',
    'customers',
    'hotels',
    'packages',
    'partners',
    'buses',
    'bus_trips',
    'bus_seat_reservations',
    'bus_types',
    'bus_layout_configs',
    'airlines',
    'flights',
    'flight_bookings',
    'flight_passengers',
    'airline_transactions',
    'flight_payments',
    'payment_methods',
    'account_transactions',
    'pilgrimage_groups',
    'rooms',
    'pilgrim_bookings',
    'pilgrim_payments',
    'pilgrimage_suppliers',
    'supplier_transactions',
    'visa_types',
    'visa_applications',
    'leads',
    'lead_assignments',
    'lead_activities',
    'notifications',
    'tasks',
    'companies',
    'company_bookings',
  ];

  const results: TableCheck[] = [];

  for (const table of tables) {
    try {
      const result = await db.run(sql.raw(`SELECT 1 FROM ${table} LIMIT 1`));
      results.push({ name: table, exists: true });
    } catch (error: any) {
      if (error.message?.includes('no such table')) {
        results.push({ name: table, exists: false, error: 'Table does not exist' });
      } else {
        results.push({ name: table, exists: false, error: error.message });
      }
    }
  }

  return results;
}

async function main() {
  console.log('🔍 بدء الفحص الشامل للنظام...\n');
  
  console.log('📊 فحص جداول قاعدة البيانات:');
  console.log('='.repeat(50));
  
  const tableChecks = await checkDatabaseTables();
  
  const missingTables: string[] = [];
  const existingTables: string[] = [];
  
  for (const check of tableChecks) {
    if (check.exists) {
      existingTables.push(check.name);
      console.log(`  ✅ ${check.name}`);
    } else {
      missingTables.push(check.name);
      console.log(`  ❌ ${check.name} - ${check.error}`);
    }
  }
  
  console.log('\n📈 ملخص:');
  console.log(`  - الجداول الموجودة: ${existingTables.length}`);
  console.log(`  - الجداول الناقصة: ${missingTables.length}`);
  
  if (missingTables.length > 0) {
    console.log('\n⚠️ الجداول التالية غير موجودة ويجب إنشاؤها:');
    missingTables.forEach(t => console.log(`  - ${t}`));
    console.log('\n💡 قم بتشغيل: npx drizzle-kit generate:sqlite && npx drizzle-kit push:sqlite');
  } else {
    console.log('\n✅ جميع الجداول موجودة!');
  }
}

main().catch(console.error);
