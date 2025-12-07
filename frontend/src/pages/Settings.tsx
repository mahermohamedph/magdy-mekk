import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import WhatsAppSettings from '@/components/WhatsAppSettings';
import { RolesPermissions } from '@/components/RolesPermissions';
import {
  Settings as SettingsIcon,
  Save,
  Users,
  Shield,
  FileText,
  Plus,
  Edit,
  Trash,
  Eye,
  EyeOff,
  Check,
  X,
  MessageCircle,
} from 'lucide-react';

// User Form Modal
const UserFormModal = ({ user, onClose, onSuccess }: any) => {
  const [formData, setFormData] = useState({
    name: user?.user?.name || '',
    email: user?.user?.email || '',
    password: '',
    roleId: user?.user?.roleId || '',
    isActive: user?.user?.isActive !== undefined ? user?.user?.isActive : true,
  });
  const [showPassword, setShowPassword] = useState(false);

  const { data: roles } = useQuery({
    queryKey: ['roles-list'],
    queryFn: async () => {
      const response = await api.get('/roles');
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (user) {
        return await api.put(`/users/${user.user.id}`, data);
      } else {
        return await api.post('/users', data);
      }
    },
    onSuccess: () => {
      toast.success(user ? 'تم تحديث المستخدم بنجاح' : 'تم إضافة مستخدم جديد');
      onSuccess();
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ المستخدم');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (!formData.name || !formData.email || !formData.roleId) {
      toast.error('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    if (!user && !formData.password) {
      toast.error('يرجى إدخال كلمة المرور للمستخدم الجديد');
      return;
    }

    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-2xl font-bold">{user ? 'تعديل مستخدم' : 'مستخدم جديد'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">الاسم *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">البريد الإلكتروني *</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              كلمة المرور {user ? '(اتركها فارغة إذا لم ترد تغييرها)' : '*'}
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                required={!user}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">الدور *</label>
            <select
              value={formData.roleId}
              onChange={(e) => setFormData({ ...formData, roleId: Number(e.target.value) })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            >
              <option value="">-- اختر الدور --</option>
              {roles?.map((role: any) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="w-4 h-4 rounded"
            />
            <label htmlFor="isActive" className="text-sm font-medium">
              مستخدم نشط
            </label>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Role Form Modal
const RoleFormModal = ({ role, onClose, onSuccess }: any) => {
  const [formData, setFormData] = useState({
    name: role?.name || '',
    description: role?.description || '',
    permissions: role?.permissions || [],
  });

  const { data: modules } = useQuery({
    queryKey: ['modules'],
    queryFn: async () => {
      const response = await api.get('/roles/modules/list');
      return response.data.data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (role) {
        return await api.put(`/roles/${role.id}`, data);
      } else {
        return await api.post('/roles', data);
      }
    },
    onSuccess: () => {
      toast.success(role ? 'تم تحديث الدور بنجاح' : 'تم إضافة دور جديد');
      onSuccess();
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ الدور');
    },
  });

  const handlePermissionChange = (module: string, action: string, value: boolean) => {
    const existingPerm = formData.permissions.find((p: any) => p.module === module);

    if (existingPerm) {
      setFormData({
        ...formData,
        permissions: formData.permissions.map((p: any) =>
          p.module === module ? { ...p, [action]: value } : p
        ),
      });
    } else {
      setFormData({
        ...formData,
        permissions: [
          ...formData.permissions,
          { module, canCreate: false, canRead: false, canUpdate: false, canDelete: false, [action]: value },
        ],
      });
    }
  };

  const getPermissionValue = (module: string, action: string) => {
    const perm = formData.permissions.find((p: any) => p.module === module);
    return perm ? perm[action] : false;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name) {
      toast.error('يرجى إدخال اسم الدور');
      return;
    }

    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-6 flex items-center justify-between">
          <h3 className="text-2xl font-bold">{role ? 'تعديل دور' : 'دور جديد'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">اسم الدور *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">الوصف</label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>

          <div>
            <h4 className="font-bold text-lg mb-3">الصلاحيات</h4>
            <div className="overflow-x-auto">
              <table className="w-full border">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-right border">الموديول</th>
                    <th className="px-4 py-2 text-center border">إضافة</th>
                    <th className="px-4 py-2 text-center border">عرض</th>
                    <th className="px-4 py-2 text-center border">تعديل</th>
                    <th className="px-4 py-2 text-center border">حذف</th>
                  </tr>
                </thead>
                <tbody>
                  {modules?.map((module: any) => (
                    <tr key={module.value} className="hover:bg-gray-50">
                      <td className="px-4 py-2 border font-medium">{module.label}</td>
                      <td className="px-4 py-2 border text-center">
                        <input
                          type="checkbox"
                          checked={getPermissionValue(module.value, 'canCreate')}
                          onChange={(e) =>
                            handlePermissionChange(module.value, 'canCreate', e.target.checked)
                          }
                          className="w-4 h-4 rounded"
                        />
                      </td>
                      <td className="px-4 py-2 border text-center">
                        <input
                          type="checkbox"
                          checked={getPermissionValue(module.value, 'canRead')}
                          onChange={(e) =>
                            handlePermissionChange(module.value, 'canRead', e.target.checked)
                          }
                          className="w-4 h-4 rounded"
                        />
                      </td>
                      <td className="px-4 py-2 border text-center">
                        <input
                          type="checkbox"
                          checked={getPermissionValue(module.value, 'canUpdate')}
                          onChange={(e) =>
                            handlePermissionChange(module.value, 'canUpdate', e.target.checked)
                          }
                          className="w-4 h-4 rounded"
                        />
                      </td>
                      <td className="px-4 py-2 border text-center">
                        <input
                          type="checkbox"
                          checked={getPermissionValue(module.value, 'canDelete')}
                          onChange={(e) =>
                            handlePermissionChange(module.value, 'canDelete', e.target.checked)
                          }
                          className="w-4 h-4 rounded"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Users Management Component
const UsersManagement = () => {
  const [showForm, setShowForm] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: users, isLoading } = useQuery({
    queryKey: ['users-management'],
    queryFn: async () => {
      const response = await api.get('/users');
      return response.data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/users/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users-management'] });
      toast.success('تم حذف المستخدم بنجاح');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حذف المستخدم');
    },
  });

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المستخدم؟')) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) return <div className="text-center py-8">جاري التحميل...</div>;

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold">قائمة المستخدمين ({users?.length || 0})</h3>
          <button
            onClick={() => {
              setSelectedUser(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <Plus className="w-4 h-4" />
            مستخدم جديد
          </button>
        </div>

        <div className="overflow-x-auto bg-white rounded-lg border">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-right text-sm font-medium">الاسم</th>
                <th className="px-4 py-3 text-right text-sm font-medium">البريد</th>
                <th className="px-4 py-3 text-right text-sm font-medium">الدور</th>
                <th className="px-4 py-3 text-right text-sm font-medium">الحالة</th>
                <th className="px-4 py-3 text-right text-sm font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {users?.map((item: any) => (
                <tr key={item.user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm font-medium">{item.user.name}</td>
                  <td className="px-4 py-3 text-sm">{item.user.email}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                      {item.role?.name || 'N/A'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${item.user.isActive
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                        }`}
                    >
                      {item.user.isActive ? 'نشط' : 'معطل'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedUser(item);
                          setShowForm(true);
                        }}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.user.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <UserFormModal
          user={selectedUser}
          onClose={() => {
            setShowForm(false);
            setSelectedUser(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['users-management'] });
          }}
        />
      )}
    </>
  );
};

// Roles Management Component
const RolesManagement = () => {
  const [showForm, setShowForm] = useState(false);
  const [selectedRole, setSelectedRole] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: roles, isLoading } = useQuery({
    queryKey: ['roles-management'],
    queryFn: async () => {
      const response = await api.get('/roles');
      return response.data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/roles/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles-management'] });
      toast.success('تم حذف الدور بنجاح');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حذف الدور');
    },
  });

  const handleDelete = (id: number, name: string) => {
    if (name === 'Admin') {
      toast.error('لا يمكن حذف دور المدير');
      return;
    }
    if (window.confirm('هل أنت متأكد من حذف هذا الدور؟')) {
      deleteMutation.mutate(id);
    }
  };

  const handleEdit = async (role: any) => {
    // Fetch role with permissions
    const response = await api.get(`/roles/${role.id}`);
    setSelectedRole(response.data.data);
    setShowForm(true);
  };

  if (isLoading) return <div className="text-center py-8">جاري التحميل...</div>;

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold">الأدوار والصلاحيات ({roles?.length || 0})</h3>
          <button
            onClick={() => {
              setSelectedRole(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            <Plus className="w-4 h-4" />
            دور جديد
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {roles?.map((role: any) => (
            <div
              key={role.id}
              className="bg-white border-2 border-gray-200 p-4 rounded-xl hover:border-primary-500 transition-all hover:shadow-md"
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-bold text-lg">{role.name}</h4>
                  <p className="text-sm text-gray-600">{role.description || 'لا يوجد وصف'}</p>
                </div>
                <Shield className="w-6 h-6 text-primary-600" />
              </div>
              <div className="flex items-center gap-2 pt-3 border-t">
                <button
                  onClick={() => handleEdit(role)}
                  className="flex-1 px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                >
                  تعديل الصلاحيات
                </button>
                {role.name !== 'Admin' && (
                  <button
                    onClick={() => handleDelete(role.id, role.name)}
                    className="px-3 py-2 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition-colors"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showForm && (
        <RoleFormModal
          role={selectedRole}
          onClose={() => {
            setShowForm(false);
            setSelectedRole(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['roles-management'] });
          }}
        />
      )}
    </>
  );
};

export const Settings = () => {
  const [activeTab, setActiveTab] = useState<'company' | 'users' | 'roles' | 'whatsapp'>('company');
  const queryClient = useQueryClient();

  const { data: settings } = useQuery({
    queryKey: ['settings'],
    queryFn: async () => {
      const response = await api.get('/settings');
      return response.data.data;
    },
  });

  const [companySettings, setCompanySettings] = useState({
    company_name: '',
    company_address: '',
    company_phone: '',
    company_email: '',
    receipt_policy: '',
    receipt_header: '',
    customer_code_template: 'C-YYYYMM-####',
    booking_code_template: 'B-YYYYMM-####',
  });

  useEffect(() => {
    if (settings && Array.isArray(settings)) {
      const settingsMap = settings.reduce((acc: any, setting: any) => {
        acc[setting.key] = setting.value;
        return acc;
      }, {});

      setCompanySettings({
        company_name: settingsMap.company_name || '',
        company_address: settingsMap.company_address || '',
        company_phone: settingsMap.company_phone || '',
        company_email: settingsMap.company_email || '',
        receipt_policy: settingsMap.receipt_policy || '',
        receipt_header: settingsMap.receipt_header || '',
        customer_code_template: settingsMap.customer_code_template || 'C-YYYYMM-####',
        booking_code_template: settingsMap.booking_code_template || 'B-YYYYMM-####',
      });
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      // Update each setting individually
      const promises = Object.entries(data).map(([key, value]) =>
        api.put(`/settings/${key}`, { value })
      );
      return await Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      toast.success('تم حفظ الإعدادات بنجاح');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ الإعدادات');
    },
  });

  const handleSave = () => {
    saveMutation.mutate(companySettings);
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-l from-purple-50 to-white p-6 rounded-2xl shadow-md border-r-4 border-purple-500">
        <div className="flex items-center gap-3">
          <SettingsIcon className="w-10 h-10 text-purple-600" />
          <div>
            <h1 className="text-4xl font-bold text-gray-800">⚙️ الإعدادات العامة</h1>
            <p className="text-gray-600">إدارة إعدادات النظام والمستخدمين والصلاحيات</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('company')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'company'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-600 hover:bg-gray-50'
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <FileText className="w-5 h-5" />
              بيانات الشركة
            </div>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'users'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-600 hover:bg-gray-50'
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Users className="w-5 h-5" />
              المستخدمون
            </div>
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'roles'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-600 hover:bg-gray-50'
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <Shield className="w-5 h-5" />
              الأدوار والصلاحيات
            </div>
          </button>
          <button
            onClick={() => setActiveTab('whatsapp')}
            className={`flex-1 px-6 py-4 font-medium transition-colors ${activeTab === 'whatsapp'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-600 hover:bg-gray-50'
              }`}
          >
            <div className="flex items-center justify-center gap-2">
              <MessageCircle className="w-5 h-5" />
              WhatsApp
            </div>
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'company' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">اسم الشركة</label>
                <input
                  type="text"
                  value={companySettings.company_name}
                  onChange={(e) =>
                    setCompanySettings({ ...companySettings, company_name: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">العنوان</label>
                <input
                  type="text"
                  value={companySettings.company_address}
                  onChange={(e) =>
                    setCompanySettings({ ...companySettings, company_address: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">الهاتف</label>
                  <input
                    type="text"
                    value={companySettings.company_phone}
                    onChange={(e) =>
                      setCompanySettings({ ...companySettings, company_phone: e.target.value })
                    }
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">البريد الإلكتروني</label>
                  <input
                    type="email"
                    value={companySettings.company_email}
                    onChange={(e) =>
                      setCompanySettings({ ...companySettings, company_email: e.target.value })
                    }
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">ترويسة الإيصال</label>
                <textarea
                  value={companySettings.receipt_header}
                  onChange={(e) =>
                    setCompanySettings({ ...companySettings, receipt_header: e.target.value })
                  }
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">سياسة الشركة (في الإيصال)</label>
                <textarea
                  value={companySettings.receipt_policy}
                  onChange={(e) =>
                    setCompanySettings({ ...companySettings, receipt_policy: e.target.value })
                  }
                  rows={5}
                  placeholder="أدخل سياسة الشركة التي ستظهر في أسفل الإيصال..."
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    قالب كود العميل
                    <span className="text-xs text-gray-500 mr-2">(YYYY=سنة، MM=شهر، #=رقم)</span>
                  </label>
                  <input
                    type="text"
                    value={companySettings.customer_code_template}
                    onChange={(e) =>
                      setCompanySettings({
                        ...companySettings,
                        customer_code_template: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">قالب كود الحجز</label>
                  <input
                    type="text"
                    value={companySettings.booking_code_template}
                    onChange={(e) =>
                      setCompanySettings({
                        ...companySettings,
                        booking_code_template: e.target.value,
                      })
                    }
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  onClick={handleSave}
                  disabled={saveMutation.isPending}
                  className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  <Save className="w-5 h-5" />
                  {saveMutation.isPending ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'users' && <UsersManagement />}
          {activeTab === 'roles' && <RolesPermissions />}
          {activeTab === 'whatsapp' && <WhatsAppSettings />}
        </div>
      </div>
    </div>
  );
};
