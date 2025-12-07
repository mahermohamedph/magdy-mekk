import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  Plane,
  Plus,
  Search,
  Edit,
  Trash2,
  FileText,
  Users,
  Eye,
  Home,
  ArrowRightLeft
} from 'lucide-react';
import { VisaForm } from '@/components/VisaForm';
import { HajjManagement } from '@/components/visas/HajjManagement';
import { UmrahManagement } from '@/components/visas/UmrahManagement';
import { GroupsManagement } from '@/components/visas/GroupsManagement';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';

export const Visas = () => {
  const [activeTab, setActiveTab] = useState<'visas' | 'hajj' | 'umrah' | 'groups'>('visas');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedVisa, setSelectedVisa] = useState<any>(null);
  
  const queryClient = useQueryClient();
  const { data: pendingTransfers } = usePendingTransfers('visa');

  const pendingMap = useMemo(() => {
    const map = new Map<number, any>();
    pendingTransfers?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
    return map;
  }, [pendingTransfers]);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/visas/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['visas'] });
      toast.success('تم حذف التأشيرة بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف التأشيرة');
    },
  });

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذه التأشيرة؟')) {
      deleteMutation.mutate(id);
    }
  };

  const transferMutation = useMutation({
    mutationFn: createAccountantTransfer,
    onSuccess: () => {
      toast.success('تم إرسال التحويل للمحاسب');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'visa'] });
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.error || 'فشل إرسال التحويل';
      toast.error(message);
    },
  });

  const handleTransfer = (visa: any) => {
    const amount = Number(visa.paidAmount || 0);
    if (amount <= 0) {
      toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
      return;
    }

    transferMutation.mutate({
      sourceType: 'visa',
      sourceId: visa.id,
      sourceCode: visa.applicationNumber || String(visa.id),
      customerName: visa.customerName,
      amount,
      suggestedPaymentMethodId: visa.paymentMethodId || undefined,
      notes: visa.notes || undefined,
      meta: {
        visaType: visa.visaType,
        country: visa.country,
      },
    });
  };

  // Get visas
  const { data: visasData, isLoading: visasLoading } = useQuery({
    queryKey: ['visas', typeFilter, statusFilter, search],
    queryFn: async () => {
      const params: any = {};
      if (typeFilter !== 'all') params.type = typeFilter;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (search) params.search = search;

      const response = await api.get('/visas', { params });
      return response.data.data || [];
    },
  });

  // Get visas stats
  const { data: statsData } = useQuery({
    queryKey: ['visas-stats'],
    queryFn: async () => {
      const response = await api.get('/visas/stats');
      return response.data.data || {
        total: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        expired: 0,
      };
    },
  });

  const getStatusColor = (status: string) => {
    const colors: any = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      approved: 'bg-green-100 text-green-800 border-green-300',
      rejected: 'bg-red-100 text-red-800 border-red-300',
      expired: 'bg-gray-100 text-gray-800 border-gray-300',
      processing: 'bg-blue-100 text-blue-800 border-blue-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      pending: 'قيد الانتظار',
      processing: 'قيد المعالجة',
      approved: 'تمت الموافقة',
      rejected: 'مرفوض',
      expired: 'منتهي',
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels: any = {
      tourist: '🏖️ سياحة',
      hajj: '🕋 حج',
      umrah: '🕋 عمرة',
      business: '💼 أعمال',
      visit: '👨‍👩‍👧‍👦 زيارة',
      work: '🔨 عمل',
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-purple-50 to-white p-6 rounded-2xl shadow-md border-r-4 border-purple-500">
        <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
          <Plane className="w-10 h-10 text-purple-600" />
          ✈️ نظام التأشيرات والحج والعمرة
        </h1>
        <p className="text-gray-600">نظام شامل ومتكامل لإدارة التأشيرات ورحلات الحج والعمرة والوثائق</p>
      </div>

      {/* Stats */}
      {statsData && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-4 rounded-xl shadow-lg">
            <div className="text-xs opacity-90 mb-1">إجمالي التأشيرات</div>
            <div className="text-3xl font-bold">{statsData.total}</div>
          </div>
          <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 text-white p-4 rounded-xl shadow-lg">
            <div className="text-xs opacity-90 mb-1">قيد الانتظار</div>
            <div className="text-3xl font-bold">{statsData.pending}</div>
          </div>
          <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-4 rounded-xl shadow-lg">
            <div className="text-xs opacity-90 mb-1">تمت الموافقة</div>
            <div className="text-3xl font-bold">{statsData.approved}</div>
          </div>
          <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-4 rounded-xl shadow-lg">
            <div className="text-xs opacity-90 mb-1">مرفوض</div>
            <div className="text-3xl font-bold">{statsData.rejected}</div>
          </div>
          <div className="bg-gradient-to-br from-gray-500 to-gray-600 text-white p-4 rounded-xl shadow-lg">
            <div className="text-xs opacity-90 mb-1">منتهي</div>
            <div className="text-3xl font-bold">{statsData.expired}</div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-md p-2 flex gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('visas')}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeTab === 'visas'
              ? 'bg-gradient-to-l from-purple-500 to-purple-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <FileText className="w-5 h-5" />
          التأشيرات
        </button>
        <button
          onClick={() => setActiveTab('hajj')}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeTab === 'hajj'
              ? 'bg-gradient-to-l from-green-500 to-green-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <Home className="w-5 h-5" />
          🕋 الحج
        </button>
        <button
          onClick={() => setActiveTab('umrah')}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeTab === 'umrah'
              ? 'bg-gradient-to-l from-teal-500 to-teal-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <Plane className="w-5 h-5" />
          🕌 العمرة
        </button>
        <button
          onClick={() => setActiveTab('groups')}
          className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeTab === 'groups'
              ? 'bg-gradient-to-l from-orange-500 to-orange-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <Users className="w-5 h-5" />
          المجموعات
        </button>
      </div>

      {/* Visas Tab */}
      {activeTab === 'visas' && (
        <div className="space-y-6">
          {/* Filters & Actions */}
          <div className="bg-white rounded-xl shadow-md p-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث باسم العميل أو رقم الجواز..."
                    className="w-full pr-10 pl-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
                  />
                </div>
              </div>

              {/* Type Filter */}
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">كل الأنواع</option>
                <option value="tourist">سياحة</option>
                <option value="hajj">حج</option>
                <option value="umrah">عمرة</option>
                <option value="business">أعمال</option>
                <option value="visit">زيارة</option>
                <option value="work">عمل</option>
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500"
              >
                <option value="all">كل الحالات</option>
                <option value="pending">قيد الانتظار</option>
                <option value="processing">قيد المعالجة</option>
                <option value="approved">تمت الموافقة</option>
                <option value="rejected">مرفوض</option>
                <option value="expired">منتهي</option>
              </select>

              {/* Add Button */}
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-l from-purple-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
              >
                <Plus className="w-5 h-5" />
                إضافة تأشيرة
              </button>
            </div>
          </div>

          {/* Visas Table */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            {visasLoading ? (
              <div className="p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
              </div>
            ) : visasData?.length === 0 ? (
              <div className="p-12 text-center">
                <Plane className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 text-lg">لا توجد تأشيرات حالياً</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-l from-purple-100 to-purple-50 border-b-2 border-purple-200">
                    <tr>
                      <th className="px-4 py-4 text-right text-sm font-bold">العميل</th>
                      <th className="px-4 py-4 text-right text-sm font-bold">رقم الجواز</th>
                      <th className="px-4 py-4 text-right text-sm font-bold">النوع</th>
                      <th className="px-4 py-4 text-right text-sm font-bold">الدولة</th>
                      <th className="px-4 py-4 text-right text-sm font-bold">تاريخ التقديم</th>
                      <th className="px-4 py-4 text-right text-sm font-bold">تاريخ الانتهاء</th>
                      <th className="px-4 py-4 text-right text-sm font-bold">الحالة</th>
                      <th className="px-4 py-4 text-right text-sm font-bold">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {visasData?.map((visa: any) => (
                      <tr key={visa.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-gray-800">{visa.customerName}</div>
                        </td>
                        <td className="px-4 py-3 text-sm font-mono">{visa.passportNumber}</td>
                        <td className="px-4 py-3 text-sm">{getTypeLabel(visa.visaType)}</td>
                        <td className="px-4 py-3 text-sm">{visa.country}</td>
                        <td className="px-4 py-3 text-sm">{visa.applicationDate}</td>
                        <td className="px-4 py-3 text-sm">{visa.expiryDate || '-'}</td>
                        <td className="px-4 py-3">
                          <span className={`px-3 py-1 rounded-lg text-xs font-medium border ${getStatusColor(visa.status)}`}>
                            {getStatusLabel(visa.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleTransfer(visa)}
                              className={`px-3 py-1 bg-red-600 text-white rounded-lg text-sm flex items-center gap-1 ${
                                pendingMap.has(visa.id) ? 'opacity-60 cursor-not-allowed' : 'hover:bg-red-500'
                              }`}
                              disabled={pendingMap.has(visa.id) || transferMutation.isPending}
                              title="تحويل للمحاسب"
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                              {pendingMap.has(visa.id) ? 'بانتظار المحاسب' : 'تحويل'}
                            </button>
                            <button
                              onClick={() => {
                                setSelectedVisa(visa);
                                setShowAddModal(true);
                              }}
                              className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
                              title="عرض التفاصيل"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedVisa(visa);
                                setShowAddModal(true);
                              }}
                              className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                              title="تعديل"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(visa.visa?.id)}
                              className="px-3 py-1 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm"
                              title="حذف"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hajj Tab */}
      {activeTab === 'hajj' && (
        <HajjManagement />
      )}

      {/* Umrah Tab */}
      {activeTab === 'umrah' && (
        <UmrahManagement />
      )}

      {/* Groups Tab */}
      {activeTab === 'groups' && (
        <GroupsManagement />
      )}

      {/* Add/Edit Visa Modal */}
      {showAddModal && (
        <VisaForm 
          visaData={selectedVisa}
          onClose={() => {
            setShowAddModal(false);
            setSelectedVisa(null);
          }}
        />
      )}
    </div>
  );
};
