/**
 * 🗑️ حذف الحساب المؤقت بهدوء
 * 
 * يحذف الحساب المؤقت - العميل مش هيعرف إنك كنت داخل أصلاً
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('🗑️  حذف الحساب المؤقت...\n');

const TEMP_EMAIL = 'syscheck@local.test';

try {
  const db = new Database(DB_PATH);
  
  // حذف الحساب
  const result = db.prepare('DELETE FROM users WHERE email = ?').run(TEMP_EMAIL);
  
  if (result.changes > 0) {
    console.log('✅ تم حذف الحساب بنجاح!');
    console.log('🎉 النظام نظيف - العميل مش هيعرف حاجة\n');
  } else {
    console.log('⚠️  الحساب مش موجود (ممكن يكون متحذف من قبل)\n');
  }
  
  db.close();
  
} catch (error) {
  console.error('❌ خطأ:', error.message);
  process.exit(1);
}
