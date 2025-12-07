import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * فحص شامل لقاعدة البيانات والجداول والأعمدة
 */
async function verifyDepartmentTransfers() {
  console.log('🔍 فحص شامل لنظام التحويلات بين الإدارات...\n');
  
  try {
    const dbPath = process.env.DATABASE_URL || './data/app.db';
    const sqlite = new Database(dbPath);
    
    // 1. فحص جدول department_transfers
    console.log('📋 فحص جدول department_transfers:');
    const transfersTableInfo = sqlite.prepare("PRAGMA table_info(department_transfers)").all();
    const transfersColumns = transfersTableInfo.map((col: any) => col.name);
    
    const requiredColumns = [
      'id',
      'source_department',
      'source_type',
      'source_id',
      'target_department',
      'amount',
      'currency',
      'status',
      'priority',
      'deadline',
      'deadline_reminder_sent',
      'cancelled_at',
      'cancelled_by',
      'cancellation_reason',
      'created_at',
    ];
    
    console.log(`   ✅ عدد الأعمدة: ${transfersColumns.length}`);
    for (const col of requiredColumns) {
      if (transfersColumns.includes(col)) {
        console.log(`   ✅ ${col}`);
      } else {
        console.log(`   ❌ ${col} - مفقود!`);
      }
    }
    
    // 2. فحص جدول department_transfer_comments
    console.log('\n📋 فحص جدول department_transfer_comments:');
    const commentsTableExists = sqlite.prepare(`
      SELECT name FROM sqlite_master WHERE type='table' AND name='department_transfer_comments'
    `).get();
    
    if (commentsTableExists) {
      const commentsTableInfo = sqlite.prepare("PRAGMA table_info(department_transfer_comments)").all();
      const commentsColumns = commentsTableInfo.map((col: any) => col.name);
      console.log(`   ✅ الجدول موجود - عدد الأعمدة: ${commentsColumns.length}`);
      console.log(`   ✅ الأعمدة: ${commentsColumns.join(', ')}`);
    } else {
      console.log(`   ❌ الجدول غير موجود!`);
    }
    
    // 3. فحص الفهارس (Indexes)
    console.log('\n📊 فحص الفهارس:');
    const indexes = sqlite.prepare(`
      SELECT name FROM sqlite_master 
      WHERE type='index' 
      AND (name LIKE 'idx_dept_transfers%' OR name LIKE 'idx_transfer_comments%')
    `).all();
    
    const requiredIndexes = [
      'idx_dept_transfers_source',
      'idx_dept_transfers_target',
      'idx_dept_transfers_status',
      'idx_dept_transfers_created',
      'idx_dept_transfers_priority',
      'idx_dept_transfers_deadline',
      'idx_transfer_comments_transfer',
      'idx_transfer_comments_user',
    ];
    
    const existingIndexes = indexes.map((idx: any) => idx.name);
    for (const idx of requiredIndexes) {
      if (existingIndexes.includes(idx)) {
        console.log(`   ✅ ${idx}`);
      } else {
        console.log(`   ⚠️  ${idx} - غير موجود`);
      }
    }
    
    // 4. فحص البيانات الموجودة
    console.log('\n📈 إحصائيات البيانات:');
    const transfersCount = sqlite.prepare("SELECT COUNT(*) as count FROM department_transfers").get() as any;
    console.log(`   ✅ عدد التحويلات: ${transfersCount.count}`);
    
    const commentsCount = commentsTableExists 
      ? sqlite.prepare("SELECT COUNT(*) as count FROM department_transfer_comments").get() as any
      : { count: 0 };
    console.log(`   ✅ عدد التعليقات: ${commentsCount.count}`);
    
    // 5. فحص القيم الافتراضية
    console.log('\n🔧 فحص القيم الافتراضية:');
    const priorityColumn = transfersTableInfo.find((col: any) => col.name === 'priority') as any;
    if (priorityColumn) {
      console.log(`   ✅ priority default: ${priorityColumn.dflt_value || 'normal'}`);
    }
    
    const statusColumn = transfersTableInfo.find((col: any) => col.name === 'status') as any;
    if (statusColumn) {
      console.log(`   ✅ status default: ${statusColumn.dflt_value || 'pending'}`);
    }
    
    // 6. فحص Foreign Keys
    console.log('\n🔗 فحص Foreign Keys:');
    const foreignKeys = sqlite.prepare("PRAGMA foreign_key_list(department_transfers)").all();
    console.log(`   ✅ عدد Foreign Keys: ${foreignKeys.length}`);
    foreignKeys.forEach((fk: any) => {
      console.log(`   ✅ ${fk.from} → ${fk.table}.${fk.to}`);
    });
    
    console.log('\n✅ انتهى الفحص بنجاح!');
    sqlite.close();
  } catch (error) {
    console.error('❌ خطأ في الفحص:', error);
    process.exit(1);
  }
}

verifyDepartmentTransfers();

