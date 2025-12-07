/**
 * 📖 قراءة بيانات المستخدمين من Database
 * 
 * استخدم هذا السكريبت على الـ VPS لقراءة بيانات جميع المستخدمين
 * بدون تعديل أي شيء - قراءة فقط (آمن 100%)
 */

const Database = require('better-sqlite3');
const path = require('path');

// مسار الـ Database على الـ VPS
const DB_PATH = path.join(__dirname, 'data', 'app.db');

console.log('═══════════════════════════════════════════════════════════════');
console.log('        🔐 قراءة بيانات المستخدمين والموظفين');
console.log('═══════════════════════════════════════════════════════════════\n');

try {
  const db = new Database(DB_PATH, { readonly: true }); // readonly - للأمان!
  
  // 1. قراءة جميع الأدوار
  console.log('📋 الأدوار المتاحة:');
  console.log('─────────────────────────────────────────────────────────────');
  const roles = db.prepare('SELECT * FROM roles').all();
  roles.forEach(role => {
    console.log(`   [${role.id}] ${role.name} - ${role.description || ''}`);
  });
  
  // 2. قراءة جميع المستخدمين
  console.log('\n👥 جميع المستخدمين:');
  console.log('═══════════════════════════════════════════════════════════════');
  
  const users = db.prepare(`
    SELECT 
      u.id,
      u.code,
      u.name,
      u.email,
      u.phone,
      u.is_active,
      u.role_id,
      r.name as role_name,
      r.description as role_description
    FROM users u
    LEFT JOIN roles r ON u.role_id = r.id
    ORDER BY u.id
  `).all();
  
  if (users.length === 0) {
    console.log('⚠️  لا يوجد مستخدمين في النظام!');
  } else {
    users.forEach((user, index) => {
      console.log(`\n📌 مستخدم #${index + 1}:`);
      console.log('   ─────────────────────────────────────────────────────────');
      console.log(`   🆔 ID: ${user.id}`);
      console.log(`   👤 الكود: ${user.code}`);
      console.log(`   📝 الاسم: ${user.name}`);
      console.log(`   📧 البريد الإلكتروني: ${user.email}`);
      console.log(`   📱 الهاتف: ${user.phone || 'غير محدد'}`);
      console.log(`   🎭 الدور: ${user.role_name} (${user.role_description || ''})`);
      console.log(`   ✅ نشط: ${user.is_active ? 'نعم' : 'لا'}`);
      console.log(`   🔑 كلمة السر: [مشفرة - غير قابلة للقراءة]`);
    });
  }
  
  // 3. معلومات إضافية
  console.log('\n\n═══════════════════════════════════════════════════════════════');
  console.log('📊 إحصائيات:');
  console.log('─────────────────────────────────────────────────────────────');
  console.log(`   إجمالي المستخدمين: ${users.length}`);
  console.log(`   المستخدمين النشطين: ${users.filter(u => u.is_active).length}`);
  console.log(`   المستخدمين المعطلين: ${users.filter(u => !u.is_active).length}`);
  console.log(`   الأدمن: ${users.filter(u => u.role_name === 'Admin').length}`);
  
  // 4. إيجاد الأدمن
  const admins = users.filter(u => u.role_name === 'Admin');
  if (admins.length > 0) {
    console.log('\n🔐 مستخدمين الأدمن:');
    console.log('─────────────────────────────────────────────────────────────');
    admins.forEach(admin => {
      console.log(`   📧 ${admin.email}`);
      console.log(`   👤 ${admin.name}`);
      console.log(`   📱 ${admin.phone || 'لا يوجد'}`);
      console.log(`   ──────────────────────────────────────────────────────`);
    });
  }
  
  console.log('\n═══════════════════════════════════════════════════════════════');
  console.log('✅ تم قراءة البيانات بنجاح - لم يتم تعديل أي شيء');
  console.log('═══════════════════════════════════════════════════════════════\n');
  
  db.close();
  
} catch (error) {
  console.error('❌ خطأ في قراءة البيانات:', error.message);
  console.error('\n💡 تأكد من:');
  console.error('   1. وجود ملف tourism.db في نفس المجلد');
  console.error('   2. أنك تشغل السكريبت من مجلد backend');
  console.error('\nالمسار المتوقع: ' + DB_PATH);
  process.exit(1);
}
