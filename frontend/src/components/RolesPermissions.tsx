/**
 * 🔐 Roles & Permissions Management - نظام على مستوى الصفحات
 * واجهة احترافية لاختيار صلاحيات دقيقة لكل صفحة
 */

import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  Shield,
  Plus,
  Edit,
  Trash,
  X,
  CheckSquare,
  Square,
  Save,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Search,
  Filter,
  Check,
  Eye,
  FileEdit,
  Lock,
} from 'lucide-react';

interface Role {
  id: number;
  name: string;
  description: string;
  permissionCount?: number;
  userCount?: number;
}

interface Permission {
  id: number;
  module: string;  // page name
  action: string;
  description: string;
}

// 🎨 أسماء الصفحات بالعربي
const PAGE_NAMES: Record<string, string> = {
  // Dashboards
  dashboard: 'لوحة التحكم الرئيسية',
  sales_dashboard: 'لوحة تحكم المبيعات',
  admin_sales_monitor: 'مراقبة المبيعات (إدارة)',
  employees_stats: 'إحصائيات الموظفين',
  system_health: 'صحة النظام',

  // Customers
  customers: 'العملاء',
  crm: 'CRM - إدارة علاقات العملاء',
  leads: 'العملاء المحتملين',
  my_leads: 'عملائي المحتملين',
  sales_pool: 'حوض المبيعات المشترك',
  follow_ups: 'المتابعات القادمة',
  sales_management: 'نظام إدارة المبيعات',

  // Bookings
  bookings: 'الحجوزات',
  upcoming_trips: 'الرحلات القادمة',
  booking_cancellations: 'إلغاء الحجوزات',
  flights: 'شاشة الطيران',
  company_bookings: 'حجوزات الشركات (B2B)',
  pilgrimage: 'الحج والعمرة',
  transport: 'إدارة النقل',
  tasks: 'المهام',

  // Inventory
  packages: 'الباكيدجات والبرامج',
  hotels: 'الفنادق',
  buses: 'الحافلات',
  visas: 'التأشيرات',

  // Finance
  treasury: 'الخزنة والصندوق',
  payments: 'المدفوعات',
  payment_methods: 'طرق الدفع',
  accounting: 'النظام المحاسبي',

  // Partners
  partners: 'الشركاء',
  commissions: 'العمولات',

  // Reports
  reports: 'التقارير',

  // System
  settings: 'الإعدادات',
  users: 'إدارة المستخدمين',
  roles: 'الأدوار والصلاحيات',
  notifications: 'الإشعارات',
  license: 'إدارة الترخيص',
};

// 🎨 أسماء الصلاحيات بالعربي
const ACTION_NAMES: Record<string, string> = {
  view: 'عرض',
  create: 'إضافة',
  update: 'تعديل',
  delete: 'حذف',
  export: 'تصدير',
  print: 'طباعة',
  approve: 'موافقة',
  reject: 'رفض',
  cancel: 'إلغاء',
  assign: 'تعيين',
  convert: 'تحويل',
  claim: 'مطالبة',
  transfer: 'تحويل',
  reconcile: 'تسوية',
  calculate: 'حساب',
  set_cost: 'تحديد التكلفة',
  view_profit: 'عرض الربح',
  reset_password: 'إعادة تعيين كلمة المرور',
  activate: 'تفعيل',
  filter: 'تصفية',
  monitor_team: 'مراقبة الفريق',
  complete: 'إكمال',
  import: 'استيراد',
};

// 🎨 التصنيفات
const CATEGORIES: Record<string, { name: string; icon: string; color: string }> = {
  dashboards: { name: '📊 لوحات التحكم والإحصائيات', icon: 'BarChart3', color: 'blue' },
  customers: { name: '👥 إدارة العملاء والمبيعات', icon: 'Users', color: 'green' },
  bookings: { name: '📅 الحجوزات والعمليات', icon: 'Calendar', color: 'purple' },
  inventory: { name: '📦 المخزون والموارد', icon: 'Package', color: 'orange' },
  finance: { name: '💰 المالية والمحاسبة', icon: 'DollarSign', color: 'emerald' },
  partners: { name: '🤝 الشركاء والعمولات', icon: 'UserCheck', color: 'cyan' },
  reports: { name: '📈 التقارير', icon: 'FileText', color: 'pink' },
  system: { name: '⚙️ النظام والإعدادات', icon: 'Settings', color: 'gray' },
};

// Permission Selection Modal
const PermissionSelectionModal = ({ role, onClose, onSuccess, isNew = false }: any) => {
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);
  const [expandedCategories, setExpandedCategories] = useState<string[]>(['dashboards']);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleData, setRoleData] = useState(role || { name: '', description: '' });

  // Get current role permissions (if editing)
  const { data: currentRole } = useQuery({
    queryKey: ['role', role?.id],
    queryFn: async () => {
      if (!role?.id) return null;
      const response = await api.get(`/roles/${role.id}`);
      return response.data.data;
    },
    enabled: !!role?.id && !isNew,
  });

  // Set initial permissions when currentRole is loaded
  useEffect(() => {
    if (currentRole?.permissions) {
      setSelectedPermissions(currentRole.permissions.map((p: any) => p.id));
    }
  }, [currentRole]);

  // Get all available permissions
  const { data: allPermissions } = useQuery<Record<string, Permission[]>>({
    queryKey: ['permissions-all'],
    queryFn: async () => {
      const response = await api.get('/roles/permissions/all');
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isNew) {
        // Create new role
        const roleResponse = await api.post('/roles', {
          name: roleData.name,
          description: roleData.description,
        });
        const newRoleId = roleResponse.data.data.id;

        // Set permissions
        if (selectedPermissions.length > 0) {
          await api.put(`/roles/${newRoleId}/permissions`, {
            permissionIds: selectedPermissions,
          });
        }
        return roleResponse;
      } else {
        // Update existing role permissions
        return await api.put(`/roles/${role.id}/permissions`, { permissionIds: selectedPermissions });
      }
    },
    onSuccess: () => {
      toast.success(isNew ? 'تم إنشاء الدور بنجاح' : 'تم تحديث الصلاحيات بنجاح');
      onSuccess();
      onClose();
    },
    onError: () => {
      toast.error(isNew ? 'فشل إنشاء الدور' : 'فشل تحديث الصلاحيات');
    },
  });

  const togglePermission = (permId: number) => {
    setSelectedPermissions(prev =>
      prev.includes(permId)
        ? prev.filter(id => id !== permId)
        : [...prev, permId]
    );
  };

  const togglePage = (pagePerms: Permission[]) => {
    const pagePermIds = pagePerms.map(p => p.id);
    const allSelected = pagePermIds.every(id => selectedPermissions.includes(id));

    if (allSelected) {
      setSelectedPermissions(prev => prev.filter(id => !pagePermIds.includes(id)));
    } else {
      setSelectedPermissions(prev => [
        ...prev.filter(id => !pagePermIds.includes(id)),
        ...pagePermIds,
      ]);
    }
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleSave = () => {
    if (isNew && !roleData.name.trim()) {
      toast.error('يرجى إدخال اسم الدور');
      return;
    }
    saveMutation.mutate({});
  };

  if (!allPermissions) {
    return <div className="p-4">جاري التحميل...</div>;
  }

  // Group pages by category
  const pagesByCategory: Record<string, string[]> = {};
  Object.keys(CATEGORIES).forEach(cat => {
    pagesByCategory[cat] = Object.keys(allPermissions).filter(page => {
      // Simple categorization based on page name
      if (cat === 'dashboards') return ['dashboard', 'sales_dashboard', 'admin_sales_monitor', 'employees_stats', 'system_health'].includes(page);
      if (cat === 'customers') return ['customers', 'crm', 'leads', 'my_leads', 'sales_pool', 'follow_ups', 'sales_management'].includes(page);
      if (cat === 'bookings') return ['bookings', 'upcoming_trips', 'booking_cancellations', 'flights', 'company_bookings', 'pilgrimage', 'transport', 'tasks'].includes(page);
      if (cat === 'inventory') return ['packages', 'hotels', 'buses', 'visas'].includes(page);
      if (cat === 'finance') return ['treasury', 'payments', 'payment_methods', 'accounting'].includes(page);
      if (cat === 'partners') return ['partners', 'commissions'].includes(page);
      if (cat === 'reports') return ['reports'].includes(page);
      if (cat === 'system') return ['settings', 'users', 'roles', 'notifications', 'license'].includes(page);
      return false;
    });
  });

  // Filter by search
  const filteredPages = searchQuery.trim()
    ? Object.fromEntries(
      Object.entries(pagesByCategory).map(([cat, pages]) => [
        cat,
        pages.filter(page =>
          PAGE_NAMES[page]?.toLowerCase().includes(searchQuery.toLowerCase())
        ),
      ])
    )
    : pagesByCategory;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[95vh] flex flex-col my-4">
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${isNew ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-blue-500 to-blue-600'} text-white rounded-t-2xl`}>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
              {isNew ? <Sparkles className="w-7 h-7" /> : <Shield className="w-7 h-7" />}
            </div>
            <div>
              <h3 className="text-2xl font-bold">
                {isNew ? 'إنشاء دور جديد' : `تعديل صلاحيات: ${role?.name}`}
              </h3>
              <p className="text-sm text-white/90 mt-1">
                {isNew ? 'حدِّد الصفحات والصلاحيات بدقة متناهية' : role?.description}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Role Info (if new) */}
        {isNew && (
          <div className="p-6 border-b bg-gray-50">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-2 text-gray-700">اسم الدور *</label>
                <input
                  type="text"
                  value={roleData.name}
                  onChange={(e) => setRoleData({ ...roleData, name: e.target.value })}
                  placeholder="مثال: موظف حجوزات B2B"
                  className="w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-bold mb-2 text-gray-700">الوصف</label>
                <input
                  type="text"
                  value={roleData.description}
                  onChange={(e) => setRoleData({ ...roleData, description: e.target.value })}
                  placeholder="مثال: متخصص في حجوزات الشركات فقط"
                  className="w-full px-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="p-4 border-b bg-white sticky top-0 z-10">
          <div className="relative">
            <Search className="absolute right-3 top-3.5 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث عن صفحة معينة... (مثال: حجوزات الشركات)"
              className="w-full pr-11 pl-4 py-3 border-2 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Permissions List */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            {Object.entries(filteredPages).map(([categoryKey, pages]) => {
              const category = CATEGORIES[categoryKey];
              if (!category || pages.length === 0) return null;

              const isExpanded = expandedCategories.includes(categoryKey);
              const categoryPerms = pages.flatMap(p => allPermissions[p] || []);
              const categoryPermIds = categoryPerms.map(perm => perm.id);
              const allSelected = categoryPermIds.every(id => selectedPermissions.includes(id)) && categoryPermIds.length > 0;
              const someSelected = categoryPermIds.some(id => selectedPermissions.includes(id)) && !allSelected;

              return (
                <div key={categoryKey} className={`border-2 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow border-${category.color}-200`}>
                  {/* Category Header */}
                  <div
                    onClick={() => toggleCategory(categoryKey)}
                    className={`flex items-center justify-between p-4 cursor-pointer transition-all ${isExpanded ? `bg-${category.color}-50 border-b-2 border-${category.color}-200` : 'hover:bg-gray-50'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      {isExpanded ? (
                        <ChevronDown className={`w-5 h-5 text-${category.color}-600`} />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      )}
                      {allSelected ? (
                        <CheckSquare className={`w-5 h-5 text-${category.color}-600`} />
                      ) : someSelected ? (
                        <div className={`w-5 h-5 border-2 border-${category.color}-600 rounded flex items-center justify-center`}>
                          <div className={`w-2.5 h-2.5 bg-${category.color}-600 rounded`} />
                        </div>
                      ) : (
                        <Square className="w-5 h-5 text-gray-400" />
                      )}
                      <span className="font-bold text-lg">{category.name}</span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600 font-medium">
                        {pages.length} صفحة • {categoryPermIds.length} صلاحية
                      </span>
                      {someSelected && (
                        <span className={`text-xs px-2 py-1 bg-${category.color}-100 text-${category.color}-700 rounded-full font-bold`}>
                          {categoryPermIds.filter(id => selectedPermissions.includes(id)).length} مختارة
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Pages in Category */}
                  {isExpanded && (
                    <div className="p-4 bg-white">
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {pages.map(page => {
                          const permissions = allPermissions[page] || [];
                          const pagePermIds = permissions.map(p => p.id);
                          const allPageSelected = pagePermIds.every(id => selectedPermissions.includes(id));
                          const somePageSelected = pagePermIds.some(id => selectedPermissions.includes(id)) && !allPageSelected;

                          return (
                            <div
                              key={page}
                              className={`border-2 rounded-lg p-4 transition-all ${allPageSelected
                                ? `bg-${category.color}-50 border-${category.color}-300 shadow-sm`
                                : somePageSelected
                                  ? `bg-yellow-50 border-yellow-300 shadow-sm`
                                  : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                                }`}
                            >
                              {/* Page Header */}
                              <div
                                onClick={() => togglePage(permissions)}
                                className="flex items-start gap-3 mb-3 cursor-pointer hover:bg-white/50 p-2 rounded-lg transition-colors"
                              >
                                {allPageSelected ? (
                                  <CheckSquare className={`w-5 h-5 text-${category.color}-600 flex-shrink-0 mt-0.5`} />
                                ) : somePageSelected ? (
                                  <div className={`w-5 h-5 border-2 border-yellow-600 rounded flex items-center justify-center flex-shrink-0 mt-0.5`}>
                                    <div className="w-2.5 h-2.5 bg-yellow-600 rounded" />
                                  </div>
                                ) : (
                                  <Square className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
                                )}
                                <div className="flex-1">
                                  <div className="font-bold text-sm text-gray-900 leading-tight">
                                    {PAGE_NAMES[page] || page}
                                  </div>
                                  <div className="text-xs text-gray-500 mt-1">
                                    {permissions.length} صلاحية متاحة
                                  </div>
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="space-y-1.5 pr-8">
                                {permissions.map(perm => (
                                  <label
                                    key={perm.id}
                                    className={`flex items-center gap-2 cursor-pointer p-2 rounded-lg transition-colors ${selectedPermissions.includes(perm.id)
                                      ? `bg-${category.color}-100 hover:bg-${category.color}-200`
                                      : 'hover:bg-gray-100'
                                      }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={selectedPermissions.includes(perm.id)}
                                      onChange={() => togglePermission(perm.id)}
                                      className={`w-4 h-4 text-${category.color}-600 focus:ring-${category.color}-500 rounded`}
                                    />
                                    <span className={`text-sm font-medium ${selectedPermissions.includes(perm.id) ? `text-${category.color}-900` : 'text-gray-700'
                                      }`}>
                                      {ACTION_NAMES[perm.action] || perm.action}
                                    </span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t bg-gray-50 rounded-b-2xl sticky bottom-0">
          <div className="flex items-center gap-4">
            <div className="text-sm text-gray-600">
              تم اختيار <span className="font-bold text-blue-600 text-lg">{selectedPermissions.length}</span> صلاحية
            </div>
            {selectedPermissions.length > 0 && (
              <button
                onClick={() => setSelectedPermissions([])}
                className="text-sm text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
              >
                <X className="w-4 h-4" />
                إلغاء الكل
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2.5 border-2 rounded-xl hover:bg-gray-100 font-bold transition-colors"
            >
              إلغاء
            </button>
            <button
              onClick={handleSave}
              disabled={saveMutation.isPending}
              className={`px-6 py-2.5 ${isNew ? 'bg-gradient-to-r from-green-500 to-green-600' : 'bg-gradient-to-r from-blue-500 to-blue-600'} text-white rounded-xl hover:shadow-lg disabled:opacity-50 flex items-center gap-2 font-bold transition-all transform hover:scale-105`}
            >
              {isNew ? <Sparkles className="w-5 h-5" /> : <Save className="w-5 h-5" />}
              {saveMutation.isPending ? 'جاري الحفظ...' : isNew ? 'إنشاء الدور' : 'حفظ التعديلات'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const RolesPermissions = () => {
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: roles, isLoading } = useQuery<Role[]>({
    queryKey: ['roles'],
    queryFn: async () => {
      const response = await api.get('/roles');
      return response.data.data;
    },
  });

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['roles'] });
  };

  const deleteRoleMutation = useMutation({
    mutationFn: async (roleId: number) => {
      await api.delete(`/roles/${roleId}`);
    },
    onSuccess: () => {
      toast.success('تم حذف الدور بنجاح');
      handleSuccess();
    },
    onError: () => {
      toast.error('فشل حذف الدور');
    },
  });

  const handleDeleteRole = (role: Role) => {
    const defaultRoles = ['Admin', 'Manager', 'Sales', 'Accountant', 'Operations', 'Partner', 'Sales_Manager', 'B2B_Specialist'];
    if (defaultRoles.includes(role.name)) {
      toast.error('لا يمكن حذف الأدوار الافتراضية');
      return;
    }

    if (confirm(`هل أنت متأكد من حذف الدور "${role.name}"؟`)) {
      deleteRoleMutation.mutate(role.id);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center">جاري التحميل...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold flex items-center gap-3">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <Shield className="w-7 h-7 text-white" />
            </div>
            الأدوار والصلاحيات
          </h2>
          <p className="text-gray-500 mt-2 text-lg">
            إدارة دقيقة للصلاحيات على مستوى الصفحات • {roles?.length || 0} دور
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-6 py-3.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-xl flex items-center gap-2 font-bold transform hover:scale-105 transition-all"
        >
          <Plus className="w-5 h-5" />
          إنشاء دور جديد
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {roles?.map((role) => {
          const defaultRoles = ['Admin', 'Manager', 'Sales', 'Accountant', 'Operations', 'Partner', 'Sales_Manager', 'B2B_Specialist'];
          const isDefaultRole = defaultRoles.includes(role.name);

          return (
            <div
              key={role.id}
              className="bg-white border-2 rounded-xl p-5 hover:shadow-xl transition-all hover:border-blue-300 hover:transform hover:scale-105"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-lg font-bold">{role.name}</h3>
                    {isDefaultRole && (
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
                        افتراضي
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">{role.description}</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-600 rounded-lg flex items-center justify-center shadow">
                  <Shield className="w-6 h-6 text-white" />
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-sm bg-blue-50 p-2 rounded-lg">
                  <span className="text-gray-600 flex items-center gap-1">
                    <Lock className="w-4 h-4" />
                    الصلاحيات:
                  </span>
                  <span className="font-bold text-blue-600">
                    {role.permissionCount || 0}
                  </span>
                </div>

                <div className="flex items-center justify-between text-sm bg-gray-50 p-2 rounded-lg">
                  <span className="text-gray-600">المستخدمون:</span>
                  <span className="font-bold text-gray-900">
                    {role.userCount || 0}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedRole(role)}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:shadow-lg flex items-center justify-center gap-2 transition-all font-bold"
                >
                  <Edit className="w-4 h-4" />
                  تعديل
                </button>

                {!isDefaultRole && (
                  <button
                    onClick={() => handleDeleteRole(role)}
                    className="px-4 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 hover:shadow-lg flex items-center justify-center transition-all"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modals */}
      {showCreateModal && (
        <PermissionSelectionModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={handleSuccess}
          isNew={true}
        />
      )}

      {selectedRole && (
        <PermissionSelectionModal
          role={selectedRole}
          onClose={() => setSelectedRole(null)}
          onSuccess={handleSuccess}
          isNew={false}
        />
      )}
    </div>
  );
};
