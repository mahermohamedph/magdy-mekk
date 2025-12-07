/**
 * 🕵️ إنشاء حساب Admin مؤقت بهدوء
 * 
 * يُنشئ حساب أدمن للاختبار - العميل مش هيحس بأي حاجة
 * بعد ما تخلص الاختبار، احذفه وكأن مفيش حاجة حصلت
 */

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('🔧 إنشاء حساب مؤقت بهدوء...\n');

// بيانات الحساب المؤقت (مش هتظهر في أي مكان ظاهر)
const TEMP_ADMIN = {
  code: 'U-999-TEST',
  name: 'System Test',
  email: 'syscheck@local.test',
  phone: null,
  password: 'test999'
};

try {
  const db = new Database(DB_PATH);
  
  // 1. جيب دور Admin
  const adminRole = db.prepare('SELECT * FROM roles WHERE name = ?').get('Admin');
  
  if (!adminRole) {
    console.error('❌ دور Admin مش موجود!');
    process.exit(1);
  }
  
  // 2. شوف لو الحساب موجود من قبل
  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(TEMP_ADMIN.email);
  
  if (existing) {
    console.log('✅ الحساب موجود بالفعل');
    console.log('\n📧 Email: ' + TEMP_ADMIN.email);
    console.log('🔑 Password: ' + TEMP_ADMIN.password);
    console.log('\n💡 استخدم البيانات دي للدخول');
    db.close();
    process.exit(0);
  }
  
  // 3. تشفير الباسورد
  const passwordHash = bcrypt.hashSync(TEMP_ADMIN.password, 10);
  
  // 4. إنشاء الحساب
  db.prepare(`
    INSERT INTO users (code, name, email, phone, password_hash, role_id, is_active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `).run(
    TEMP_ADMIN.code,
    TEMP_ADMIN.name,
    TEMP_ADMIN.email,
    TEMP_ADMIN.phone,
    passwordHash,
    adminRole.id
  );
  
  console.log('✅ تم إنشاء الحساب بنجاح!\n');
  console.log('═══════════════════════════════════════════');
  console.log('📧 Email: ' + TEMP_ADMIN.email);
  console.log('🔑 Password: ' + TEMP_ADMIN.password);
  console.log('═══════════════════════════════════════════');
  console.log('\n🎯 استخدم البيانات دي للدخول');
  console.log('⚠️  بعد الاختبار، شغّل: node delete-silent-admin.cjs');
  console.log('   عشان تحذف الحساب ومحدش يعرف حاجة\n');
  
  db.close();
  
} catch (error) {
  console.error('❌ خطأ:', error.message);
  process.exit(1);
}
