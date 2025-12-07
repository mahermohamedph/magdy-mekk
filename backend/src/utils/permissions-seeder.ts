import { db } from '../db/index.js';
import { roles, permissions, rolePermissions } from '../db/schema/roles.js';

/**
 * 🎯 نظام صلاحيات شامل ومتكامل
 * يغطي كل الصفحات والتابات الموجودة في النظام
 * محدث بناءً على فحص دقيق للكود الفعلي
 */

// 📋 جميع الـ Modules في النظام
export const ALL_MODULES = [
  { module: 'dashboard', actions: ['view', 'export'], description: 'لوحة التحكم الرئيسية' },
  { module: 'bookings', actions: ['view', 'create', 'update', 'delete', 'cancel', 'print'], description: 'الحجوزات' },
  { module: 'customers', actions: ['view', 'create', 'update', 'delete', 'export'], description: 'العملاء' },
  { module: 'leads', actions: ['view', 'create', 'update', 'delete', 'convert', 'assign'], description: 'العملاء المحتملين' },
  { module: 'sales_management', actions: ['view', 'create', 'update', 'assign', 'claim'], description: 'نظام إدارة المبيعات' },
  { module: 'company_bookings', actions: ['view', 'create', 'update', 'delete', 'set_cost', 'view_profit', 'print'], description: 'حجوزات الشركات B2B' },
  { module: 'packages', actions: ['view', 'create', 'update', 'delete'], description: 'الباكيدجات' },
  { module: 'hotels', actions: ['view', 'create', 'update', 'delete'], description: 'الفنادق' },
  { module: 'buses', actions: ['view', 'create', 'update', 'delete'], description: 'الحافلات' },
  { module: 'visas', actions: ['view', 'create', 'update', 'delete'], description: 'التأشيرات' },
  { module: 'partners', actions: ['view', 'create', 'update', 'delete'], description: 'الشركاء' },
  { module: 'commissions', actions: ['view', 'create', 'update', 'delete', 'calculate'], description: 'العمولات' },
  { module: 'treasury', actions: ['view', 'create', 'update', 'delete', 'transfer'], description: 'الخزنة' },
  { module: 'payments', actions: ['view', 'create', 'update', 'delete', 'approve'], description: 'المدفوعات' },
  { module: 'reports', actions: ['view', 'create', 'export'], description: 'التقارير' },
  { module: 'users', actions: ['view', 'create', 'update', 'delete'], description: 'المستخدمين' },
  { module: 'settings', actions: ['view', 'update'], description: 'الإعدادات' },
];

// 🎭 الأدوار الافتراضية مع صلاحيات دقيقة
export const DEFAULT_ROLES_PERMISSIONS: Record<string, string[]> = {
  // ============ 👑 ADMIN - كل شيء ============
  'Admin': ALL_MODULES.flatMap(m => m.actions.map(a => `${m.module}:${a}`)),

  // ============ 👔 MANAGER - إدارة شاملة ============
  'Manager': [
    // Dashboard
    'dashboard:view', 'dashboard:export',

    // Bookings
    'bookings:view', 'bookings:create', 'bookings:update', 'bookings:cancel', 'bookings:print',

    // Customers & CRM
    'customers:view', 'customers:create', 'customers:update', 'customers:delete', 'customers:export',
    'leads:view', 'leads:create', 'leads:update', 'leads:delete', 'leads:convert', 'leads:assign',
    'sales_management:view', 'sales_management:create', 'sales_management:update', 'sales_management:assign',

    // B2B - كامل
    'company_bookings:view', 'company_bookings:create', 'company_bookings:update', 'company_bookings:delete',
    'company_bookings:set_cost', 'company_bookings:view_profit', 'company_bookings:print',

    // Inventory
    'packages:view', 'packages:create', 'packages:update', 'packages:delete',
    'hotels:view', 'hotels:create', 'hotels:update', 'hotels:delete',
    'buses:view', 'buses:create', 'buses:update', 'buses:delete',
    'visas:view', 'visas:create', 'visas:update', 'visas:delete',

    // Partners
    'partners:view', 'partners:create', 'partners:update',
    'commissions:view', 'commissions:create', 'commissions:update', 'commissions:calculate',

    // Finance (بدون delete)
    'treasury:view', 'treasury:create', 'treasury:update', 'treasury:transfer',
    'payments:view', 'payments:create', 'payments:update', 'payments:approve',

    // Reports
    'reports:view', 'reports:create', 'reports:export',

    // System (قراءة فقط)
    'users:view',
    'settings:view',
  ],

  // ============ 💰 ACCOUNTANT - المالية فقط ============
  'Accountant': [
    'dashboard:view',

    // B2B - عرض الربح فقط (بدون تحديد التكلفة)
    'company_bookings:view', 'company_bookings:view_profit',

    // Finance - كامل
    'treasury:view', 'treasury:create', 'treasury:update', 'treasury:delete', 'treasury:transfer',
    'payments:view', 'payments:create', 'payments:update', 'payments:delete', 'payments:approve',

    // Commissions
    'commissions:view', 'commissions:create', 'commissions:calculate',

    // Others (قراءة)
    'customers:view',
    'bookings:view',
    'reports:view', 'reports:create', 'reports:export',
  ],

  // ============ 🎯 SALES - موظف مبيعات ============
  'Sales': [
    'dashboard:view',

    // Customers & Leads
    'customers:view', 'customers:create', 'customers:update', 'customers:export',
    'leads:view', 'leads:create', 'leads:update', 'leads:convert',
    'sales_management:view', 'sales_management:claim',

    // Bookings
    'bookings:view', 'bookings:create', 'bookings:update', 'bookings:cancel',

    // B2B - بدون تكلفة وربح
    'company_bookings:view', 'company_bookings:create', 'company_bookings:print',

    // Inventory (قراءة)
    'packages:view',
    'hotels:view',
    'buses:view',
    'visas:view',

    // Payments (محدود)
    'payments:view', 'payments:create',
  ],

  // ============ 🏢 B2B_SPECIALIST - متخصص حجوزات الشركات ============
  'B2B_Specialist': [
    'dashboard:view',

    // B2B فقط - بدون تكلفة وربح
    'company_bookings:view',
    'company_bookings:create',
    'company_bookings:update',
    'company_bookings:print',

    // Package/Hotels (قراءة للمساعدة في الحجز)
    'packages:view',
    'hotels:view',
  ],

  // ============ 🏆 B2B_MANAGER - مدير حجوزات الشركات ============
  'B2B_Manager': [
    'dashboard:view',

    // B2B - كامل مع التكلفة والربح
    'company_bookings:view',
    'company_bookings:create',
    'company_bookings:update',
    'company_bookings:delete',
    'company_bookings:set_cost',
    'company_bookings:view_profit',
    'company_bookings:print',

    // Customers (للتحقق)
    'customers:view',

    // Packages/Hotels
    'packages:view',
    'hotels:view',

    // Reports
    'reports:view', 'reports:create', 'reports:export',
  ],

  // ============ ⚙️ OPERATIONS - العمليات ============
  'Operations': [
    'dashboard:view',

    // Bookings
    'bookings:view', 'bookings:update', 'bookings:print',

    // Inventory
    'packages:view', 'packages:create', 'packages:update',
    'hotels:view', 'hotels:create', 'hotels:update',
    'buses:view', 'buses:create', 'buses:update',
    'visas:view', 'visas:create', 'visas:update',

    // Customers (قراءة)
    'customers:view',
  ],

  // ============ 🤝 PARTNER - شريك ============
  'Partner': [
    'dashboard:view',
    'customers:view',
    'bookings:view',
    'reports:view',
    'partners:view',
    'commissions:view',
  ],
};

/**
 * ✅ إنشاء جميع الصلاحيات
 */
export async function seedPermissions() {
  console.log('📝 بدء إنشاء الصلاحيات...\n');

  const allPermissions: { module: string; action: string; description: string }[] = [];

  for (const moduleObj of ALL_MODULES) {
    for (const action of moduleObj.actions) {
      allPermissions.push({
        module: moduleObj.module,
        action,
        description: `${action} - ${moduleObj.description}`,
      });
    }
  }

  // Don't clear old - just add missing ones
  // await db.delete(permissions).execute();

  // Insert new
  for (const perm of allPermissions) {
    await db.insert(permissions).values(perm).onConflictDoNothing().execute();
  }

  console.log(`✅ تم إنشاء ${allPermissions.length} صلاحية لـ ${ALL_MODULES.length} module\n`);
}

/**
 * ✅ ربط الصلاحيات بالأدوار
 */
export async function seedRolePermissions() {
  console.log('🔗 بدء ربط الصلاحيات بالأدوار...\n');

  // Don't clear old - just add missing ones
  // await db.delete(rolePermissions).execute();

  const allRoles = await db.select().from(roles).all();
  const allPermissions = await db.select().from(permissions).all();

  if (allRoles.length === 0) {
    console.log('⚠️ No roles found. Please run seed.ts first to create roles.');
    return;
  }

  for (const role of allRoles) {
    const defaultPerms = DEFAULT_ROLES_PERMISSIONS[role.name] || [];

    let linkedCount = 0;
    for (const permStr of defaultPerms) {
      const [module, action] = permStr.split(':');

      const permission = allPermissions.find(
        p => p.module === module && p.action === action
      );

      if (permission) {
        await db.insert(rolePermissions).values({
          roleId: role.id,
          permissionId: permission.id,
        }).onConflictDoNothing().execute();
        linkedCount++;
      } else {
        console.warn(`⚠️ صلاحية غير موجودة: ${permStr}`);
      }
    }

    console.log(`✅ ${role.name}: ${linkedCount}/${defaultPerms.length} صلاحية`);
  }
}

/**
 * 🚀 تشغيل كل شيء
 */
export async function seedAllPermissions() {
  try {
    console.log('🚀 بدء نظام الصلاحيات الشامل\n');
    console.log('='.repeat(60));

    await seedPermissions();
    await seedRolePermissions();

    console.log('\n' + '='.repeat(60));
    console.log('✅ اكتمل بنجاح!');
    console.log(`\n📊 الإحصائيات:`);
    console.log(`   • ${ALL_MODULES.length} modules`);
    console.log(`   • ${ALL_MODULES.reduce((sum, m) => sum + m.actions.length, 0)} permissions`);
    console.log(`   • ${Object.keys(DEFAULT_ROLES_PERMISSIONS).length} roles`);
  } catch (error) {
    console.error('❌ فشل:', error);
    throw error;
  }
}
