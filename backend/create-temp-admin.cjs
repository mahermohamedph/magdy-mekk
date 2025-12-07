/**
 * 🛠️ إنشاء مستخدم أدمن مؤقت للتجربة
 * 
 * يُنشئ حساب أدمن مؤقت بدون المساس بحسابات العميل
 * آمن 100% - يمكن حذف المستخدم المؤقت بعد الانتهاء
 */

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('═══════════════════════════════════════════════════════════════');
console.log('        🔧 إنشاء مستخدم أدمن مؤقت للتجربة');
console.log('═══════════════════════════════════════════════════════════════\n');

// بيانات المستخدم المؤقت
const TEMP_USER = {
  code: 'U-TEMP-DEV',
  name: 'مطور مؤقت - للتجربة فقط',
  email: 'dev@temp.local',
  phone: '01011206670',
  password: 'dev12345', // كلمة سر بسيطة للتجربة
};

try {
  const db = new Database(DB_PATH);
  
  // 1. التحقق من وجود دور Admin
  console.log('🔍 البحث عن دور Admin...');
  const adminRole = db.prepare('SELECT * FROM roles WHERE name = ?').get('Admin');
  
  if (!adminRole) {
    console.error('❌ لم يتم العثور على دور Admin في النظام!');
    console.error('   يجب تشغيل seed-permissions أولاً');
    process.exit(1);
  }
  console.log(`✅ تم العثور على دور Admin (ID: ${adminRole.id})`);
  
  // 2. التحقق من عدم وجود المستخدم المؤقت مسبقاً
  console.log('\n🔍 التحقق من عدم وجود المستخدم المؤقت...');
  const existing = db.prepare('SELECT * FROM users WHERE email = ? OR code = ?')
    .get(TEMP_USER.email, TEMP_USER.code);
  
  if (existing) {
    console.log('⚠️  المستخدم المؤقت موجود بالفعل!');
    console.log('   البريد الإلكتروني: ' + TEMP_USER.email);
    console.log('   كلمة السر: ' + TEMP_USER.password);
    console.log('\n✅ يمكنك الدخول بهذه البيانات مباشرة');
    db.close();
    process.exit(0);
  }
  
  // 3. تشفير كلمة السر
  console.log('\n🔐 تشفير كلمة السر...');
  const passwordHash = bcrypt.hashSync(TEMP_USER.password, 10);
  console.log('✅ تم تشفير كلمة السر');
  
  // 4. إنشاء المستخدم
  console.log('\n👤 إنشاء المستخدم المؤقت...');
  const result = db.prepare(`
    INSERT INTO users (code, name, email, phone, password_hash, role_id, is_active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `).run(
    TEMP_USER.code,
    TEMP_USER.name,
    TEMP_USER.email,
    TEMP_USER.phone,
    passwordHash,
    adminRole.id
  );
  
  if (result.changes > 0) {
    console.log('✅ تم إنشاء المستخدم بنجاح!');
    
    console.log('\n═══════════════════════════════════════════════════════════════');
    console.log('🎉 بيانات الدخول المؤقتة:');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('   📧 البريد الإلكتروني: ' + TEMP_USER.email);
    console.log('   🔑 كلمة السر: ' + TEMP_USER.password);
    console.log('   👤 الاسم: ' + TEMP_USER.name);
    console.log('   🎭 الدور: Admin (صلاحيات كاملة)');
    console.log('═══════════════════════════════════════════════════════════════');
    
    console.log('\n⚠️  ملاحظات مهمة:');
    console.log('   • هذا حساب مؤقت للتجربة فقط');
    console.log('   • احذف الحساب بعد الانتهاء من التجربة');
    console.log('   • لا تشارك هذه البيانات مع أحد');
    console.log('   • حسابات العميل الأصلية لم تتأثر نهائياً');
    
    console.log('\n🗑️  لحذف المستخدم المؤقت لاحقاً، شغّل:');
    console.log('   node delete-temp-admin.cjs');
    
  } else {
    console.error('❌ فشل إنشاء المستخدم!');
    process.exit(1);
  }
  
  db.close();
  
} catch (error) {
  console.error('❌ خطأ:', error.message);
  process.exit(1);
}
