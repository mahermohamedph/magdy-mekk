/**
 * 🗑️ حذف المستخدم المؤقت
 * 
 * يحذف المستخدم المؤقت الذي تم إنشاؤه للتجربة
 * آمن - يحذف المستخدم المؤقت فقط
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('═══════════════════════════════════════════════════════════════');
console.log('        🗑️  حذف المستخدم المؤقت');
console.log('═══════════════════════════════════════════════════════════════\n');

const TEMP_EMAIL = 'dev@temp.local';
const TEMP_CODE = 'U-TEMP-DEV';

try {
  const db = new Database(DB_PATH);
  
  // 1. البحث عن المستخدم المؤقت
  console.log('🔍 البحث عن المستخدم المؤقت...');
  const tempUser = db.prepare('SELECT * FROM users WHERE email = ? OR code = ?')
    .get(TEMP_EMAIL, TEMP_CODE);
  
  if (!tempUser) {
    console.log('⚠️  المستخدم المؤقت غير موجود');
    console.log('   لا يوجد شيء للحذف');
    db.close();
    process.exit(0);
  }
  
  console.log('✅ تم العثور على المستخدم المؤقت:');
  console.log(`   ID: ${tempUser.id}`);
  console.log(`   الاسم: ${tempUser.name}`);
  console.log(`   البريد: ${tempUser.email}`);
  
  // 2. حذف المستخدم
  console.log('\n🗑️  جاري الحذف...');
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(tempUser.id);
  
  if (result.changes > 0) {
    console.log('✅ تم حذف المستخدم المؤقت بنجاح!');
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('✅ النظام الآن نظيف - لا توجد حسابات مؤقتة');
    console.log('═══════════════════════════════════════════════════════════════\n');
  } else {
    console.error('❌ فشل الحذف!');
    process.exit(1);
  }
  
  db.close();
  
} catch (error) {
  console.error('❌ خطأ:', error.message);
  process.exit(1);
}
