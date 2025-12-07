/**
 * 🔐 Permission Utilities
 * محدث ليطابق نظام الصلاحيات الشامل
 */

export interface Permission {
  id: number;
  module: string;
  action: string;
  description?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  roleId: number;
  permissions: Permission[];
}

/**
 * ✅ Check if user has a specific permission
 */
export function hasPermission(
  permissions: Permission[] | undefined,
  module: string,
  action: string
): boolean {
  if (!permissions || !Array.isArray(permissions)) {
    return false;
  }

  return permissions.some(
    (p) => p.module === module && p.action === action
  );
}

/**
 * ✅ Check if user can access a module (any action)
 */
export function canAccessModule(
  permissions: Permission[] | undefined,
  module: string
): boolean {
  if (!permissions || !Array.isArray(permissions)) {
    return false;
  }

  return permissions.some((p) => p.module === module);
}

/**
 * ✅ Get all modules user can access
 */
export function getAccessibleModules(
  permissions: Permission[] | undefined
): string[] {
  if (!permissions || !Array.isArray(permissions)) {
    return [];
  }

  const modules = new Set<string>();
  permissions.forEach((p) => modules.add(p.module));
  return Array.from(modules);
}

/**
 * ✅ Get user permissions from localStorage
 */
export function getUserPermissions(): Permission[] {
  try {
    let userStr = localStorage.getItem('auth-storage');
    let user: any = null;

    if (userStr) {
      const authStorage = JSON.parse(userStr);
      user = authStorage?.state?.user;
    }

    if (!user) {
      userStr = localStorage.getItem('user');
      if (userStr) {
        user = JSON.parse(userStr);
      }
    }

    if (!user) return [];

    if (!user.permissions || !Array.isArray(user.permissions)) {
      console.warn('⚠️ No permissions found. Please logout and login again.');

      if (user.role === 'Admin' || user.roleId === 1) {
        console.log('✅ Admin detected - granting temporary access');
        return ALL_MODULES.flatMap(module =>
          ['view', 'create', 'update', 'delete'].map((action, id) => ({
            id: id + 1,
            module,
            action,
          }))
        );
      }

      return [];
    }

    return user.permissions;
  } catch (error) {
    console.error('Failed to get user permissions:', error);
    return [];
  }
}

// All modules
const ALL_MODULES = [
  'dashboard',
  'bookings',
  'customers',
  'leads',
  'sales_management',
  'company_bookings',
  'packages',
  'hotels',
  'buses',
  'visas',
  'partners',
  'commissions',
  'treasury',
  'payments',
  'reports',
  'users',
  'settings',
];

/**
 * ✅ Get current user
 */
export function getCurrentUser(): User | null {
  try {
    let userStr = localStorage.getItem('auth-storage');

    if (userStr) {
      const authStorage = JSON.parse(userStr);
      return authStorage?.state?.user || null;
    }

    userStr = localStorage.getItem('user');
    if (!userStr) return null;

    return JSON.parse(userStr);
  } catch (error) {
    console.error('Failed to get current user:', error);
    return null;
  }
}

/**
 * ✅ Check if current user is Admin
 */
export function isAdmin(): boolean {
  const user = getCurrentUser();
  return user?.role === 'Admin';
}

/**
 * 🎨 Module Display Names (Arabic)
 */
export const MODULE_NAMES: Record<string, string> = {
  dashboard: 'لوحة التحكم',
  bookings: 'الحجوزات',
  customers: 'العملاء',
  leads: 'العملاء المحتملين',
  sales_management: 'نظام إدارة المبيعات',
  company_bookings: 'حجوزات الشركات (B2B)',
  packages: 'الباكيدجات',
  hotels: 'الفنادق',
  buses: 'الحافلات',
  visas: 'التأشيرات',
  partners: 'الشركاء',
  commissions: 'العمولات',
  treasury: 'الخزنة',
  payments: 'المدفوعات',
  reports: 'التقارير',
  users: 'المستخدمين',
  settings: 'الإعدادات',
  roles: 'الأدوار والصلاحيات',
};

/**
 * 🎨 Action Display Names (Arabic)
 */
export const ACTION_NAMES: Record<string, string> = {
  view: 'عرض',
  create: 'إضافة',
  update: 'تعديل',
  delete: 'حذف',
  export: 'تصدير',
  print: 'طباعة',
  approve: 'موافقة',
  cancel: 'إلغاء',
  assign: 'تعيين',
  convert: 'تحويل',
  claim: 'مطالبة',
  transfer: 'تحويل',
  calculate: 'حساب',
  set_cost: 'تحديد التكلفة',
  view_profit: 'عرض الربح',
};

/**
 * 🎨 Get permission display name
 */
export function getPermissionName(module: string, action: string): string {
  const moduleName = MODULE_NAMES[module] || module;
  const actionName = ACTION_NAMES[action] || action;
  return `${actionName} ${moduleName}`;
}
