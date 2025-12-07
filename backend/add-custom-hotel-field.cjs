/**
 * إضافة حقل custom_hotel_name لجدول bookings
 * 
 * يضيف حقل اختياري للسماح بإدخال اسم الفندق يدوياً
 * آمن 100% - يضيف حقل nullable فقط
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('═══════════════════════════════════════════════════════════════');
console.log('        🔧 إضافة حقل الفندق اليدوي');
console.log('═══════════════════════════════════════════════════════════════\n');

try {
  const db = new Database(DB_PATH);
  
  // 1. التحقق من وجود الحقل
  console.log('🔍 التحقق من وجود الحقل...');
  const tableInfo = db.prepare("PRAGMA table_info(bookings)").all();
  const fieldExists = tableInfo.some(col => col.name === 'custom_hotel_name');
  
  if (fieldExists) {
    console.log('✅ الحقل موجود بالفعل - لا حاجة للإضافة');
    db.close();
    process.exit(0);
  }
  
  // 2. إضافة الحقل
  console.log('\n📝 إضافة حقل custom_hotel_name...');
  db.prepare(`
    ALTER TABLE bookings 
    ADD COLUMN custom_hotel_name TEXT
  `).run();
  
  console.log('✅ تم إضافة الحقل بنجاح!');
  
  // 3. التحقق
  const newTableInfo = db.prepare("PRAGMA table_info(bookings)").all();
  const newField = newTableInfo.find(col => col.name === 'custom_hotel_name');
  
  if (newField) {
    console.log('\n✅ تأكيد: الحقل موجود الآن في الجدول');
    console.log(`   النوع: ${newField.type}`);
    console.log(`   يقبل NULL: ${newField.notnull === 0 ? 'نعم' : 'لا'}`);
  }
  
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('✅ تم بنجاح - يمكن الآن استخدام الفندق اليدوي');
  console.log('═══════════════════════════════════════════════════════════════\n');
  
  db.close();
  
} catch (error) {
  console.error('❌ خطأ:', error.message);
  process.exit(1);
}
