import { db } from '../db/index.js';
import { roles, permissions, rolePermissions } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';

/**
 * 🎯 نظام صلاحيات على مستوى الصفحات - دقيق ومفصل
 * كل صفحة في النظام لها صلاحياتها الخاصة
 */

export interface PagePermission {
    page: string;              // اسم الصفحة الفريد (مثل: company_bookings)
    path: string;               // المسار الفعلي (مثل: /company-bookings)
    displayName: string;        // الاسم المعروض (مثل: حجوزات الشركات B2B)
    category: string;           // التصنيف
    actions: string[];          // الصلاحيات المتاحة لهذه الصفحة
    description: string;        // وصف تفصيلي
    icon?: string;              // الأيقونة
}

// 📋 كل الصفحات في النظام - واحدة واحدة بالتفصيل
export const ALL_PAGES: PagePermission[] = [
    // ============ 📊 لوحات التحكم والإحصائيات ============
    {
        page: 'dashboard',
        path: '/',
        displayName: 'لوحة التحكم الرئيسية',
        category: 'dashboards',
        actions: ['view', 'export'],
        description: 'الصفحة الرئيسية - ملخص شامل للنظام والإحصائيات العامة',
        icon: 'LayoutDashboard'
    },
    {
        page: 'sales_dashboard',
        path: '/sales-dashboard',
        displayName: 'لوحة تحكم المبيعات',
        category: 'dashboards',
        actions: ['view', 'export', 'filter'],
        description: 'إحصائيات ومؤشرات المبيعات اليومية والشهرية',
        icon: 'BarChart3'
    },
    {
        page: 'admin_sales_monitor',
        path: '/admin-sales-monitor',
        displayName: 'مراقبة المبيعات (إدارة)',
        category: 'dashboards',
        actions: ['view', 'export', 'monitor_team'],
        description: 'مراقبة أداء فريق المبيعات - للإدارة فقط',
        icon: 'Target'
    },
    {
        page: 'employees_stats',
        path: '/employees-stats',
        displayName: 'إحصائيات الموظفين',
        category: 'dashboards',
        actions: ['view', 'export'],
        description: 'أداء الموظفين والإحصائيات التفصيلية لكل موظف',
        icon: 'Users2'
    },
    {
        page: 'system_health',
        path: '/system-health',
        displayName: 'صحة النظام والمراقبة',
        category: 'dashboards',
        actions: ['view', 'update'],
        description: 'مراقبة صحة النظام والأداء والأخطاء',
        icon: 'Activity'
    },

    // ============ 👥 إدارة العملاء ============
    {
        page: 'customers',
        path: '/customers',
        displayName: 'العملاء',
        category: 'customers',
        actions: ['view', 'create', 'update', 'delete', 'export', 'import'],
        description: 'إدارة قاعدة بيانات العملاء الحاليين',
        icon: 'Users'
    },
    {
        page: 'crm',
        path: '/crm',
        displayName: 'CRM - إدارة علاقات العملاء',
        category: 'customers',
        actions: ['view', 'create', 'update', 'delete', 'assign', 'export'],
        description: 'نظام CRM الشامل لإدارة علاقات العملاء والمتابعات',
        icon: 'TrendingUp'
    },
    {
        page: 'leads',
        path: '/leads',
        displayName: 'العملاء المحتملين (Leads)',
        category: 'customers',
        actions: ['view', 'create', 'update', 'delete', 'convert', 'assign', 'export'],
        description: 'إدارة العملاء المحتملين الجدد قبل التحويل لعملاء فعليين',
        icon: 'UserPlus'
    },
    {
        page: 'my_leads',
        path: '/my-leads',
        displayName: 'عملائي المحتملين',
        category: 'customers',
        actions: ['view', 'update', 'convert'],
        description: 'العملاء المحتملين المخصصين لي فقط',
        icon: 'Users'
    },
    {
        page: 'sales_pool',
        path: '/sales-pool',
        displayName: 'حوض المبيعات المشترك',
        category: 'customers',
        actions: ['view', 'claim', 'assign'],
        description: 'حوض العملاء المشترك بين فريق المبيعات',
        icon: 'Users2'
    },
    {
        page: 'follow_ups',
        path: '/follow-ups',
        displayName: 'المتابعات القادمة',
        category: 'customers',
        actions: ['view', 'create', 'update', 'delete', 'complete'],
        description: 'إدارة المتابعات والتذكيرات مع العملاء',
        icon: 'CalendarCheck'
    },
    {
        page: 'sales_management',
        path: '/sales-management',
        displayName: 'نظام إدارة المبيعات',
        category: 'customers',
        actions: ['view', 'create', 'update', 'delete', 'assign', 'export'],
        description: 'إدارة عملية المبيعات من البداية للنهاية',
        icon: 'Briefcase'
    },

    // ============ 📅 الحجوزات والعمليات ============
    {
        page: 'bookings',
        path: '/bookings',
        displayName: 'الحجوزات',
        category: 'bookings',
        actions: ['view', 'create', 'update', 'delete', 'cancel', 'print', 'export'],
        description: 'إدارة حجوزات العملاء الأفراد والمجموعات',
        icon: 'Calendar'
    },
    {
        page: 'upcoming_trips',
        path: '/upcoming',
        displayName: 'الرحلات القادمة',
        category: 'bookings',
        actions: ['view', 'update', 'export'],
        description: 'عرض وإدارة الرحلات المجدولة القادمة',
        icon: 'Plane'
    },
    {
        page: 'booking_cancellations',
        path: '/booking-cancellations',
        displayName: 'إلغاء الحجوزات',
        category: 'bookings',
        actions: ['view', 'create', 'approve', 'reject'],
        description: 'إدارة طلبات إلغاء الحجوزات والموافقة عليها',
        icon: 'XCircle'
    },
    {
        page: 'flights',
        path: '/flights',
        displayName: 'شاشة الطيران',
        category: 'bookings',
        actions: ['view', 'create', 'update', 'delete', 'export'],
        description: 'إدارة حجوزات الطيران والرحلات الجوية',
        icon: 'Plane'
    },
    {
        page: 'company_bookings',
        path: '/company-bookings',
        displayName: 'حجوزات الشركات (B2B)',
        category: 'bookings',
        actions: ['view', 'create', 'update', 'delete', 'set_cost', 'view_profit', 'print', 'export'],
        description: 'نظام B2B - حجوزات الشركات والوكلاء مع إدارة التكلفة والربح',
        icon: 'Building2'
    },
    {
        page: 'pilgrimage',
        path: '/pilgrimage',
        displayName: 'الحج والعمرة والتأشيرات',
        category: 'bookings',
        actions: ['view', 'create', 'update', 'delete', 'export'],
        description: 'إدارة برامج الحج والعمرة وإصدار التأشيرات',
        icon: 'Users'
    },
    {
        page: 'transport',
        path: '/transport',
        displayName: 'إدارة النقل والمواصلات',
        category: 'bookings',
        actions: ['view', 'create', 'update', 'delete', 'assign'],
        description: 'إدارة سيارات النقل وجدولة الرحلات',
        icon: 'Truck'
    },
    {
        page: 'tasks',
        path: '/tasks',
        displayName: 'المهام',
        category: 'bookings',
        actions: ['view', 'create', 'update', 'delete', 'assign', 'complete'],
        description: 'إدارة المهام اليومية والتذكيرات',
        icon: 'CheckSquare'
    },

    // ============ 📦 المخزون والموارد ============
    {
        page: 'packages',
        path: '/packages',
        displayName: 'الباكيدجات والبرامج',
        category: 'inventory',
        actions: ['view', 'create', 'update', 'delete', 'export'],
        description: 'إدارة باقات السفر والبرامج السياحية',
        icon: 'Package'
    },
    {
        page: 'hotels',
        path: '/hotels',
        displayName: 'الفنادق',
        category: 'inventory',
        actions: ['view', 'create', 'update', 'delete', 'export'],
        description: 'إدارة قاعدة بيانات الفنادق والأسعار',
        icon: 'Building2'
    },
    {
        page: 'buses',
        path: '/buses',
        displayName: 'الحافلات',
        category: 'inventory',
        actions: ['view', 'create', 'update', 'delete', 'export'],
        description: 'إدارة أسطول الحافلات وجدولة الرحلات',
        icon: 'Bus'
    },
    {
        page: 'visas',
        path: '/visas',
        displayName: 'التأشيرات',
        category: 'inventory',
        actions: ['view', 'create', 'update', 'delete', 'export'],
        description: 'إدارة التأشيرات وطلبات الحصول عليها',
        icon: 'FileCheck'
    },

    // ============ 💰 المالية والمحاسبة ============
    {
        page: 'treasury',
        path: '/petty-cash',
        displayName: 'الخزنة والصندوق',
        category: 'finance',
        actions: ['view', 'create', 'update', 'delete', 'transfer', 'export'],
        description: 'إدارة الصندوق والخزنة والحركات المالية اليومية',
        icon: 'Wallet'
    },
    {
        page: 'payments',
        path: '/payments',
        displayName: 'المدفوعات',
        category: 'finance',
        actions: ['view', 'create', 'update', 'delete', 'approve', 'export'],
        description: 'إدارة المدفوعات الواردة والصادرة',
        icon: 'CreditCard'
    },
    {
        page: 'payment_methods',
        path: '/payment-methods',
        displayName: 'طرق الدفع',
        category: 'finance',
        actions: ['view', 'create', 'update', 'delete'],
        description: 'إدارة وسائل الدفع المتاحة (نقدي، بنكي، إلكتروني)',
        icon: 'CreditCard'
    },
    {
        page: 'accounting',
        path: '/accounting',
        displayName: 'النظام المحاسبي',
        category: 'finance',
        actions: ['view', 'create', 'update', 'delete', 'reconcile', 'export'],
        description: 'النظام المحاسبي الكامل والقيود والميزانيات',
        icon: 'FileText'
    },

    // ============ 🤝 الشركاء والعمولات ============
    {
        page: 'partners',
        path: '/partners',
        displayName: 'الشركاء',
        category: 'partners',
        actions: ['view', 'create', 'update', 'delete', 'export'],
        description: 'إدارة الشركاء التجاريين والموردين',
        icon: 'UserCheck'
    },
    {
        page: 'commissions',
        path: '/commissions',
        displayName: 'العمولات',
        category: 'partners',
        actions: ['view', 'create', 'update', 'delete', 'calculate', 'export'],
        description: 'إدارة عمولات الشركاء والمسوقين',
        icon: 'Percent'
    },

    // ============ 📈 التقارير ============
    {
        page: 'reports',
        path: '/reports',
        displayName: 'التقارير',
        category: 'reports',
        actions: ['view', 'create', 'export', 'delete'],
        description: 'إنشاء وعرض التقارير المالية والإدارية',
        icon: 'FileText'
    },

    // ============ ⚙️ النظام والإعدادات ============
    {
        page: 'settings',
        path: '/settings',
        displayName: 'الإعدادات',
        category: 'system',
        actions: ['view', 'update'],
        description: 'إعدادات النظام العامة والتخصيص',
        icon: 'Settings'
    },
    {
        page: 'users',
        path: '/settings',
        displayName: 'إدارة المستخدمين',
        category: 'system',
        actions: ['view', 'create', 'update', 'delete', 'reset_password'],
        description: 'إدارة مستخدمي النظام وحساباتهم',
        icon: 'Users'
    },
    {
        page: 'roles',
        path: '/settings',
        displayName: 'الأدوار والصلاحيات',
        category: 'system',
        actions: ['view', 'create', 'update', 'delete'],
        description: 'إدارة الأدوار وتحديد الصلاحيات',
        icon: 'Shield'
    },
    {
        page: 'notifications',
        path: '/notifications',
        displayName: 'الإشعارات',
        category: 'system',
        actions: ['view', 'create', 'delete'],
        description: 'إدارة إشعارات النظام',
        icon: 'Bell'
    },
    {
        page: 'license',
        path: '/activation',
        displayName: 'إدارة الترخيص',
        category: 'system',
        actions: ['view', 'update', 'activate'],
        description: 'إدارة ترخيص النظام والتفعيل',
        icon: 'Key'
    },
];

// 🎨 التصنيفات
export const CATEGORIES = {
    dashboards: { name: '📊 لوحات التحكم والإحصائيات', order: 1 },
    customers: { name: '👥 إدارة العملاء والمبيعات', order: 2 },
    bookings: { name: '📅 الحجوزات والعمليات', order: 3 },
    inventory: { name: '📦 المخزون والموارد', order: 4 },
    finance: { name: '💰 المالية والمحاسبة', order: 5 },
    partners: { name: '🤝 الشركاء والعمولات', order: 6 },
    reports: { name: '📈 التقارير', order: 7 },
    system: { name: '⚙️ النظام والإعدادات', order: 8 },
};

// 🎭 الأدوار الافتراضية - صلاحيات دقيقة على مستوى الصفحات
export const DEFAULT_ROLE_PERMISSIONS: Record<string, string[]> = {
    // ============ 👑 ADMIN - كل شيء ============
    'Admin': ALL_PAGES.flatMap(page =>
        page.actions.map(action => `${page.page}:${action}`)
    ),

    // ============ 👔 MANAGER - كل شيء ما عدا إدارة النظام الكاملة ============
    'Manager': [
        // Dashboards - كل شيء
        ...ALL_PAGES.filter(p => p.category === 'dashboards').flatMap(p =>
            p.actions.map(a => `${p.page}:${a}`)
        ),
        // Customers - كل شيء
        ...ALL_PAGES.filter(p => p.category === 'customers').flatMap(p =>
            p.actions.map(a => `${p.page}:${a}`)
        ),
        // Bookings - كل شيء
        ...ALL_PAGES.filter(p => p.category === 'bookings').flatMap(p =>
            p.actions.map(a => `${p.page}:${a}`)
        ),
        // Inventory - كل شيء
        ...ALL_PAGES.filter(p => p.category === 'inventory').flatMap(p =>
            p.actions.map(a => `${p.page}:${a}`)
        ),
        // Finance - كل شيء ما عدا delete
        ...ALL_PAGES.filter(p => p.category === 'finance').flatMap(p =>
            p.actions.filter(a => a !== 'delete').map(a => `${p.page}:${a}`)
        ),
        // Partners - view, create, update فقط
        'partners:view', 'partners:create', 'partners:update', 'partners:export',
        'commissions:view', 'commissions:create', 'commissions:update', 'commissions:calculate', 'commissions:export',
        // Reports - view, create, export
        'reports:view', 'reports:create', 'reports:export',
        // System - view users فقط
        'users:view',
        'settings:view',
        'notifications:view', 'notifications:create',
    ],

    // ============ 💰 ACCOUNTANT - المالية فقط ============
    'Accountant': [
        'dashboard:view',
        'customers:view', 'customers:export',
        'bookings:view', 'bookings:export',
        'company_bookings:view', 'company_bookings:view_profit',
        // Finance - كل شيء
        ...ALL_PAGES.filter(p => p.category === 'finance').flatMap(p =>
            p.actions.map(a => `${p.page}:${a}`)
        ),
        'partners:view',
        'commissions:view', 'commissions:create', 'commissions:calculate', 'commissions:export',
        'reports:view', 'reports:create', 'reports:export',
    ],

    // ============ 🎯 SALES - المبيعات والعملاء ============
    'Sales': [
        'dashboard:view',
        'sales_dashboard:view',
        // Customers - كل شيء ما عدا delete
        'customers:view', 'customers:create', 'customers:update', 'customers:export',
        'crm:view', 'crm:create', 'crm:update',
        'leads:view', 'leads:create', 'leads:update', 'leads:convert',
        'my_leads:view', 'my_leads:update', 'my_leads:convert',
        'sales_pool:view', 'sales_pool:claim',
        'follow_ups:view', 'follow_ups:create', 'follow_ups:update', 'follow_ups:delete', 'follow_ups:complete',
        'sales_management:view',
        // Bookings - create, update, cancel
        'bookings:view', 'bookings:create', 'bookings:update', 'bookings:cancel', 'bookings:print',
        'upcoming_trips:view',
        'flights:view',
        'company_bookings:view', 'company_bookings:create', 'company_bookings:print',
        'pilgrimage:view', 'pilgrimage:create', 'pilgrimage:update',
        'tasks:view', 'tasks:update',
        // Inventory - view only
        'packages:view',
        'hotels:view',
        'buses:view',
        'visas:view',
        // Finance - محدود
        'payments:view', 'payments:create',
    ],

    // ============ ⚙️ OPERATIONS - العمليات التشغيلية ============
    'Operations': [
        'dashboard:view',
        'customers:view',
        // Bookings - كل شيء ما عدا delete
        'bookings:view', 'bookings:update', 'bookings:print',
        'upcoming_trips:view', 'upcoming_trips:update', 'upcoming_trips:export',
        'flights:view', 'flights:create', 'flights:update', 'flights:export',
        'pilgrimage:view', 'pilgrimage:create', 'pilgrimage:update',
        'transport:view', 'transport:create', 'transport:update', 'transport:assign',
        'tasks:view', 'tasks:create', 'tasks:update', 'tasks:assign', 'tasks:complete',
        // Inventory
        'packages:view', 'packages:create', 'packages:update',
        'hotels:view', 'hotels:create', 'hotels:update',
        'buses:view', 'buses:create', 'buses:update',
        'visas:view', 'visas:create', 'visas:update',
        'reports:view',
    ],

    // ============ 🤝 PARTNER - قراءة فقط ============
    'Partner': [
        'dashboard:view',
        'customers:view',
        'bookings:view',
        'reports:view',
        'partners:view',
        'commissions:view',
    ],

    // ============ 📊 SALES_MANAGER - إدارة المبيعات ============
    'Sales_Manager': [
        'dashboard:view', 'dashboard:export',
        'sales_dashboard:view', 'sales_dashboard:export', 'sales_dashboard:filter',
        'admin_sales_monitor:view', 'admin_sales_monitor:export', 'admin_sales_monitor:monitor_team',
        'employees_stats:view', 'employees_stats:export',
        // Customers - كل شيء
        ...ALL_PAGES.filter(p => p.category === 'customers').flatMap(p =>
            p.actions.map(a => `${p.page}:${a}`)
        ),
        // Bookings - view, create, update, cancel, print, export
        'bookings:view', 'bookings:create', 'bookings:update', 'bookings:cancel', 'bookings:print', 'bookings:export',
        'upcoming_trips:view', 'upcoming_trips:export',
        'company_bookings:view', 'company_bookings:create', 'company_bookings:update', 'company_bookings:print',
        // Inventory - view
        'packages:view', 'packages:export',
        'hotels:view', 'hotels:export',
        // Finance - view, create
        'payments:view', 'payments:create', 'payments:export',
        'reports:view', 'reports:create', 'reports:export',
    ],

    // ============ 🎯 B2B_SPECIALIST - متخصص حجوزات الشركات فقط ============
    'B2B_Specialist': [
        'dashboard:view',
        'company_bookings:view',
        'company_bookings:create',
        'company_bookings:update',
        'company_bookings:print',
        'company_bookings:export',
        // بدون set_cost و view_profit - لا يرى التكلفة والربح
    ],
};

/**
 * ✅ إنشاء جميع الـ Permissions في الـ Database
 */
export async function seedPagePermissions() {
    console.log('📝 بدء إنشاء الصلاحيات على مستوى الصفحات...\n');

    const allPermissions: { module: string; action: string; description: string }[] = [];

    for (const page of ALL_PAGES) {
        for (const action of page.actions) {
            allPermissions.push({
                module: page.page,
                action,
                description: `${action} - ${page.displayName}`,
            });
        }
    }

    // Clear old permissions
    await db.delete(permissions).execute();

    // Insert new permissions
    for (const perm of allPermissions) {
        await db.insert(permissions).values(perm).execute();
    }

    console.log(`✅ تم إنشاء ${allPermissions.length} صلاحية لـ ${ALL_PAGES.length} صفحة\n`);

    // عرض تفاصيل الصفحات حسب التصنيف
    Object.entries(CATEGORIES).sort((a, b) => a[1].order - b[1].order).forEach(([key, cat]) => {
        const pagesInCat = ALL_PAGES.filter(p => p.category === key);
        console.log(`${cat.name}: ${pagesInCat.length} صفحة`);
    });
}

/**
 * ✅ ربط الصلاحيات بالأدوار
 */
export async function seedRolePagePermissions() {
    console.log('\n🔗 بدء ربط الصلاحيات بالأدوار...\n');

    // Clear old role_permissions
    await db.delete(rolePermissions).execute();

    const allRoles = await db.select().from(roles).all();
    const allPermissions = await db.select().from(permissions).all();

    for (const role of allRoles) {
        const defaultPerms = DEFAULT_ROLE_PERMISSIONS[role.name] || [];

        let linkedCount = 0;
        for (const permStr of defaultPerms) {
            const [page, action] = permStr.split(':');

            const permission = allPermissions.find(
                p => p.module === page && p.action === action
            );

            if (permission) {
                await db.insert(rolePermissions).values({
                    roleId: role.id,
                    permissionId: permission.id,
                }).execute();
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
export async function seedAllPagePermissions() {
    try {
        console.log('🚀 بدء نظام الصلاحيات الجديد - على مستوى الصفحات\n');
        console.log('='.repeat(60));

        await seedPagePermissions();
        await seedRolePagePermissions();

        console.log('\n' + '='.repeat(60));
        console.log('✅ اكتمل بنجاح!');
        console.log(`\n📊 الإحصائيات النهائية:`);
        console.log(`   • ${ALL_PAGES.length} صفحة`);
        console.log(`   • ${ALL_PAGES.reduce((sum, p) => sum + p.actions.length, 0)} صلاحية`);
        console.log(`   • ${Object.keys(CATEGORIES).length} فئة`);
        console.log(`   • ${Object.keys(DEFAULT_ROLE_PERMISSIONS).length} دور`);
    } catch (error) {
        console.error('❌ فشل التحديث:', error);
        throw error;
    }
}
