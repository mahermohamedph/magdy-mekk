import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Search, Plus, Edit, Trash, Building2, Phone, Mail, MapPin, X } from 'lucide-react';

export const Companies = () => {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies', search],
    queryFn: async () => {
      const response = await api.get('/companies');
      return response.data.data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/companies/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast.success('تم حذف الشركة بنجاح');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل حذف الشركة');
    },
  });

  const filteredCompanies = companies?.filter((company: any) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      company.name?.toLowerCase().includes(searchLower) ||
      company.phone?.includes(search) ||
      company.email?.toLowerCase().includes(searchLower) ||
      company.ownerName?.toLowerCase().includes(searchLower)
    );
  }) || [];

  const handleEdit = (company: any) => {
    setSelectedCompany(company);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الشركة؟')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Building2 className="w-8 h-8 text-primary-600" />
            إدارة الشريكات
          </h1>
          <p className="text-gray-500 mt-1">إدارة الشركات والموردين والوكلاء</p>
        </div>
        <button
          onClick={() => {
            setSelectedCompany(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          إضافة شركة جديدة
        </button>
      </div>

      {/* Search */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="relative">
          <Search className="absolute right-3 top-2.5 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="بحث عن شركة..."
            className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Companies Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">اسم الشركة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">صاحب الشركة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المندوب</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الهاتف</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">البريد</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الموقع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  </td>
                </tr>
              ) : filteredCompanies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    {search ? 'لا توجد شركات مطابقة للبحث' : 'لا توجد شركات'}
                  </td>
                </tr>
              ) : (
                filteredCompanies.map((company: any) => (
                  <tr key={company.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-primary-600" />
                        <span className="font-medium text-gray-900">{company.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full font-bold ${
                        company.type === 'agent' ? 'bg-blue-100 text-blue-800' :
                        company.type === 'supplier' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {company.type === 'agent' ? 'وكيل' :
                         company.type === 'supplier' ? 'مورد' :
                         company.type || 'أخرى'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {company.ownerName || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {company.salesRepName || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {company.phone ? (
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <Phone className="w-4 h-4 text-gray-400" />
                          {company.phone}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {company.email ? (
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <Mail className="w-4 h-4 text-gray-400" />
                          {company.email}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {company.location ? (
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          {company.location}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(company)}
                          className="text-blue-600 hover:text-blue-800 p-1"
                          title="تعديل"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(company.id)}
                          className="text-red-600 hover:text-red-800 p-1"
                          title="حذف"
                        >
                          <Trash className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Company Form Modal */}
      {showForm && (
        <CompanyFormModal
          company={selectedCompany}
          onClose={() => {
            setShowForm(false);
            setSelectedCompany(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['companies'] });
            setShowForm(false);
            setSelectedCompany(null);
          }}
        />
      )}
    </div>
  );
};

// Company Form Modal Component
function CompanyFormModal({ company, onClose, onSuccess }: { company?: any; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    name: company?.name || '',
    type: company?.type || 'agent',
    ownerName: company?.ownerName || '',
    salesRepName: company?.salesRepName || '',
    phone: company?.phone || '',
    email: company?.email || '',
    address: company?.address || '',
    location: company?.location || '',
    notes: company?.notes || '',
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (company?.id) {
        return await api.put(`/companies/${company.id}`, data);
      }
      return await api.post('/companies', data);
    },
    onSuccess: () => {
      toast.success(company?.id ? 'تم تحديث الشركة بنجاح' : 'تم إضافة الشركة بنجاح');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الحفظ');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl flex justify-between items-center">
          <h3 className="text-xl font-bold">{company?.id ? 'تعديل شركة' : 'إضافة شركة جديدة'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">اسم الشركة *</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">نوع الشركة *</label>
              <select
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="agent">وكيل</option>
                <option value="supplier">مورد</option>
                <option value="partner">شريك</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">صاحب الشركة</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">المندوب</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.salesRepName}
                onChange={(e) => setFormData({ ...formData, salesRepName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الهاتف</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">العنوان</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الموقع</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">ملاحظات</label>
            <textarea
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'جاري الحفظ...' : company?.id ? 'تحديث' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

