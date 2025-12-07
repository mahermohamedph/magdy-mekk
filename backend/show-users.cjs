// عرض المستخدمين - سكريبت بسيط جداً
const db = require('better-sqlite3')('./data/app.db', { readonly: true });

console.log('\n👥 المستخدمين:\n');

const users = db.prepare(`
  SELECT 
    u.id, u.code, u.name, u.email, u.phone, r.name as role
  FROM users u
  LEFT JOIN roles r ON u.role_id = r.id
`).all();

users.forEach(u => {
  console.log(`📧 ${u.email}`);
  console.log(`   الاسم: ${u.name}`);
  console.log(`   الدور: ${u.role}`);
  console.log(`   الموبايل: ${u.phone || 'لا يوجد'}`);
  console.log('   ──────────────────────────');
});

db.close();
