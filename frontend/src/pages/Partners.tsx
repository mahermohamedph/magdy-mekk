import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Plus, Search, Edit, Trash, UserCheck, Filter, FileText } from 'lucide-react';
import { PartnerForm } from '@/components/PartnerForm';

export const Partners = () => {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['partners', typeFilter],
    queryFn: async () => {
      const params = typeFilter ? { type: typeFilter } : {};
      const response = await api.get('/partners', { params });
      return response.data.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/partners/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      toast.success('تم حذف الشريك بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف الشريك');
    },
  });

  const handleEdit = (partner: any) => {
    setSelectedPartner(partner);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الشريك؟')) {
      deleteMutation.mutate(id);
    }
  };

  const filteredPartners = data?.filter((partner: any) => {
    if (!search) return true;
    return (
      partner.name.toLowerCase().includes(search.toLowerCase()) ||
      partner.partnerCode.toLowerCase().includes(search.toLowerCase())
    );
  });

  const partnerTypes = [
    { value: 'Supplier', label: 'مورد', color: 'blue' },
    { value: 'Channel', label: 'قناة تسويق', color: 'green' },
    { value: 'Transport', label: 'نقل', color: 'purple' },
    { value: 'Hotel', label: 'فندق', color: 'orange' },
    { value: 'Airline', label: 'طيران', color: 'cyan' },
    { value: 'Agency', label: 'وكالة', color: 'pink' },
  ];

  const getTypeLabel = (type: string) => {
    return partnerTypes.find(t => t.value === type)?.label || type;
  };

  const getTypeColor = (type: string) => {
    const colors: any = {
      Supplier: 'bg-blue-100 text-blue-800',
      Channel: 'bg-green-100 text-green-800',
      Transport: 'bg-purple-100 text-purple-800',
      Hotel: 'bg-orange-100 text-orange-800',
      Airline: 'bg-cyan-100 text-cyan-800',
      Agency: 'bg-pink-100 text-pink-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <UserCheck className="w-8 h-8 text-primary-600" />
          <h1 className="text-3xl font-bold">الشركاء</h1>
        </div>
        <button
          onClick={() => {
            setSelectedPartner(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          شريك جديد
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث بالاسم أو الكود..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-500" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="">كل الأنواع</option>
              {partnerTypes.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          <p className="mt-4 text-gray-600">جاري التحميل...</p>
        </div>
      ) : filteredPartners?.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <UserCheck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا يوجد شركاء</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners?.map((partner: any) => (
            <div
              key={partner.id}
              className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-gray-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-primary-600 mb-1">
                    {partner.name}
                  </h3>
                  <p className="text-sm text-gray-500">{partner.partnerCode}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeColor(partner.type)}`}>
                  {getTypeLabel(partner.type)}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                {partner.phones && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">الهاتف:</span>
                    <span className="font-medium">{partner.phones}</span>
                  </div>
                )}
                <div className="p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600 font-medium">نوع العمولة:</span>
                    <span className="font-bold">
                      {partner.commissionType === 'percent' ? 'نسبة مئوية' : 'قيمة ثابتة'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">قيمة العمولة:</span>
                    <span className="text-lg font-bold text-green-600">
                      {partner.commissionValue}
                      {partner.commissionType === 'percent' ? '%' : ' جنيه'}
                    </span>
                  </div>
                </div>
                {partner.notes && (
                  <div className="text-sm pt-2 border-t">
                    <p className="text-gray-600 mb-1">ملاحظات:</p>
                    <p className="text-gray-700">{partner.notes}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t">
                {partner.type === 'Transport' && (
                  <button
                    onClick={() => {
                      // Navigate to bus financials with partner selected
                      window.location.href = `/buses?tab=financials&partnerId=${partner.id}`;
                    }}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                    title="عرض الكشوفات المالية والتحويلات"
                  >
                    <UserCheck className="w-4 h-4" />
                    الكشوفات
                  </button>
                )}
                <button
                  onClick={() => handleEdit(partner)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                  تعديل
                </button>
                <button
                  onClick={() => handleDelete(partner.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  <Trash className="w-4 h-4" />
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <PartnerForm
          partnerData={selectedPartner}
          onClose={() => {
            setShowForm(false);
            setSelectedPartner(null);
          }}
        />
      )}
    </div>
  );
};



