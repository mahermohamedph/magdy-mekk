/**
 * 🌱 Direct Permission Seeder (without build)
 */

const Database = require('better-sqlite3');
const db = new Database('./data/app.db');

const ALL_MODULES = [
  { module: 'dashboard', actions: ['read'], description: 'الصفحة الرئيسية والإحصائيات' },
  { module: 'customers', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة العملاء' },
  { module: 'leads', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة العملاء المحتملين' },
  { module: 'bookings', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة الحجوزات' },
  { module: 'packages', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة الباقات' },
  { module: 'treasury', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة الخزنة' },
  { module: 'payments', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة المدفوعات' },
  { module: 'expenses', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة المصروفات' },
  { module: 'buses', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة الباصات' },
  { module: 'hotels', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة الفنادق' },
  { module: 'visas', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة التأشيرات' },
  { module: 'partners', actions: ['read', 'create', 'update', 'delete'], description: 'إدارة الشركاء' },
  { module: 'reports', actions: ['read', 'create', 'update', 'delete'], description: 'التقارير' },
  { module: 'settings', actions: ['read', 'create', 'update', 'delete'], description: 'الإعدادات' },
  { module: 'users', actions: ['read', 'create', 'update', 'delete'], description: 'المستخدمين' },
  { module: 'roles', actions: ['read', 'create', 'update', 'delete'], description: 'الأدوار' },
];

const DEFAULT_ROLE_PERMISSIONS = {
  'Admin': [
    'dashboard:read',
    'customers:read', 'customers:create', 'customers:update', 'customers:delete',
    'leads:read', 'leads:create', 'leads:update', 'leads:delete',
    'bookings:read', 'bookings:create', 'bookings:update', 'bookings:delete',
    'packages:read', 'packages:create', 'packages:update', 'packages:delete',
    'treasury:read', 'treasury:create', 'treasury:update', 'treasury:delete',
    'payments:read', 'payments:create', 'payments:update', 'payments:delete',
    'expenses:read', 'expenses:create', 'expenses:update', 'expenses:delete',
    'buses:read', 'buses:create', 'buses:update', 'buses:delete',
    'hotels:read', 'hotels:create', 'hotels:update', 'hotels:delete',
    'visas:read', 'visas:create', 'visas:update', 'visas:delete',
    'partners:read', 'partners:create', 'partners:update', 'partners:delete',
    'reports:read', 'reports:create', 'reports:update', 'reports:delete',
    'settings:read', 'settings:create', 'settings:update', 'settings:delete',
    'users:read', 'users:create', 'users:update', 'users:delete',
    'roles:read', 'roles:create', 'roles:update', 'roles:delete',
  ],

  'Manager': [
    'dashboard:read',
    'customers:read', 'customers:create', 'customers:update', 'customers:delete',
    'leads:read', 'leads:create', 'leads:update', 'leads:delete',
    'bookings:read', 'bookings:create', 'bookings:update', 'bookings:delete',
    'packages:read', 'packages:create', 'packages:update', 'packages:delete',
    'treasury:read', 'treasury:create', 'treasury:update',
    'payments:read', 'payments:create', 'payments:update',
    'expenses:read', 'expenses:create', 'expenses:update',
    'buses:read', 'buses:create', 'buses:update', 'buses:delete',
    'hotels:read', 'hotels:create', 'hotels:update', 'hotels:delete',
    'visas:read', 'visas:create', 'visas:update', 'visas:delete',
    'partners:read', 'partners:create', 'partners:update',
    'reports:read', 'reports:create',
    'users:read',
  ],

  'Accountant': [
    'dashboard:read',
    'customers:read',
    'bookings:read',
    'treasury:read', 'treasury:create', 'treasury:update',
    'payments:read', 'payments:create', 'payments:update', 'payments:delete',
    'expenses:read', 'expenses:create', 'expenses:update', 'expenses:delete',
    'reports:read',
  ],

  'Sales': [
    'dashboard:read',
    'customers:read', 'customers:create', 'customers:update',
    'leads:read', 'leads:create', 'leads:update',
    'bookings:read', 'bookings:create', 'bookings:update',
    'packages:read',
    'payments:read', 'payments:create',
    'buses:read',
    'hotels:read',
    'visas:read',
  ],

  'Operations': [
    'dashboard:read',
    'customers:read',
    'bookings:read', 'bookings:update',
    'packages:read',
    'buses:read', 'buses:create', 'buses:update',
    'hotels:read', 'hotels:create', 'hotels:update',
    'visas:read', 'visas:create', 'visas:update',
  ],

  'Partner': [
    'dashboard:read',
    'customers:read',
    'bookings:read',
    'reports:read',
    'partners:read',
  ],
};

console.log('🚀 Starting permissions seeding...\n');

try {
  // 1. Clear old permissions
  console.log('📝 Clearing old permissions...');
  db.prepare('DELETE FROM permissions').run();
  console.log('✅ Old permissions cleared');

  // 2. Create all permissions
  console.log('\n📝 Creating new permissions...');
  const insertPerm = db.prepare(
    'INSERT INTO permissions (module, action, description) VALUES (?, ?, ?)'
  );

  let permCount = 0;
  for (const mod of ALL_MODULES) {
    for (const action of mod.actions) {
      insertPerm.run(mod.module, action, `${action} ${mod.module}`);
      permCount++;
    }
  }
  console.log(`✅ Created ${permCount} permissions`);

  // 3. Clear old role_permissions
  console.log('\n🔗 Clearing old role_permissions...');
  db.prepare('DELETE FROM role_permissions').run();
  console.log('✅ Old role_permissions cleared');

  // 4. Link permissions to roles
  console.log('\n🔗 Linking permissions to roles...');
  const allRoles = db.prepare('SELECT * FROM roles').all();
  const allPermissions = db.prepare('SELECT * FROM permissions').all();

  const insertRolePerm = db.prepare(
    'INSERT INTO role_permissions (role_id, permission_id) VALUES (?, ?)'
  );

  for (const role of allRoles) {
    const defaultPerms = DEFAULT_ROLE_PERMISSIONS[role.name] || [];
    let count = 0;

    for (const permStr of defaultPerms) {
      const [module, action] = permStr.split(':');
      const permission = allPermissions.find(
        (p) => p.module === module && p.action === action
      );

      if (permission) {
        insertRolePerm.run(role.id, permission.id);
        count++;
      }
    }

    console.log(`✅ ${role.name}: ${count} permissions`);
  }

  console.log('\n✅ Permissions seeding complete!');
  console.log('\n📊 Summary:');
  console.log(`   Total Permissions: ${permCount}`);
  console.log(`   Total Roles: ${allRoles.length}`);

} catch (error) {
  console.error('❌ Seeding failed:', error);
  process.exit(1);
} finally {
  db.close();
}


