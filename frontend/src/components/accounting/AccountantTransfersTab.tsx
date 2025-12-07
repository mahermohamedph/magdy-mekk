import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { 
  ArrowRightLeft, CheckCircle2, Clock, RefreshCcw, XCircle,
  Plane, Bus, Users, Building2, FileText, Wallet, Eye, 
  AlertCircle, TrendingUp, DollarSign
} from 'lucide-react';

const TRANSFER_GROUPS = [
  { id: 'all', label: 'الكل', sourceType: '', icon: Wallet, color: 'indigo' },
  { id: 'booking', label: 'حجوزات فنادق', sourceType: 'booking', icon: Building2, color: 'blue' },
  { id: 'company_booking', label: 'حجوزات شركات', sourceType: 'company_booking', icon: Users, color: 'purple' },
  { id: 'b2b_transport', label: 'حجوزات شركات - النقل', sourceType: 'b2b_transport', icon: Bus, color: 'orange' },
  { id: 'b2b_hajj_umrah_visa', label: 'حجوزات شركات - الحج والعمرة', sourceType: 'b2b_hajj_umrah_visa', icon: FileText, color: 'emerald' },
  { id: 'b2b_flight', label: 'حجوزات شركات - الطيران', sourceType: 'b2b_flight', icon: Plane, color: 'sky' },
  { id: 'b2b_room', label: 'حجوزات شركات - الغرف', sourceType: 'b2b_room', icon: Building2, color: 'purple' },
  { id: 'flight_individual', label: 'طيران أفراد', sourceType: 'flight_individual', icon: Plane, color: 'cyan' },
  { id: 'flight_corporate', label: 'طيران شركات', sourceType: 'flight_corporate', icon: Plane, color: 'teal' },
  { id: 'pilgrimage_hajj', label: 'الحج', sourceType: 'pilgrimage_hajj', icon: FileText, color: 'amber' },
  { id: 'pilgrimage_umrah', label: 'العمرة', sourceType: 'pilgrimage_umrah', icon: FileText, color: 'yellow' },
  { id: 'visa', label: 'التأشيرات', sourceType: 'visa', icon: FileText, color: 'pink' },
  { id: 'bus_private', label: 'حافلات أفراد', sourceType: 'bus_private', icon: Bus, color: 'rose' },
  { id: 'bus_corporate', label: 'حافلات شركات', sourceType: 'bus_corporate', icon: Bus, color: 'red' },
];

const STATUS_FILTERS: Array<{ id: 'pending' | 'confirmed' | 'returned' | 'all'; label: string; color: string; icon: any }> = [
  { id: 'all', label: 'الكل', color: 'bg-gray-100 text-gray-700', icon: Wallet },
  { id: 'pending', label: 'قيد الانتظار', color: 'bg-yellow-100 text-yellow-700', icon: Clock },
  { id: 'confirmed', label: 'تم التنفيذ', color: 'bg-green-100 text-green-700', icon: CheckCircle2 },
  { id: 'returned', label: 'مُرتجع', color: 'bg-red-100 text-red-700', icon: XCircle },
];

export function AccountantTransfersTab() {
  const queryClient = useQueryClient();
  const [activeGroupId, setActiveGroupId] = useState(TRANSFER_GROUPS[0].id);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'confirmed' | 'returned' | 'all'>('pending');
  const [confirmTarget, setConfirmTarget] = useState<any>(null);
  const [returnTarget, setReturnTarget] = useState<any>(null);
  const [viewTarget, setViewTarget] = useState<any>(null);
  const [confirmForm, setConfirmForm] = useState({ paymentMethodId: '', amount: '', notes: '' });
  const [returnReason, setReturnReason] = useState('');

  const activeGroup = useMemo(
    () => TRANSFER_GROUPS.find((group) => group.id === activeGroupId) ?? TRANSFER_GROUPS[0],
    [activeGroupId]
  );

  const { data: transfers, isLoading } = useQuery({
    queryKey: ['accountant-transfers', activeGroup.sourceType, statusFilter],
    queryFn: async () => {
      const params: Record<string, string> = {};
      if (activeGroup.sourceType) params.sourceType = activeGroup.sourceType;
      if (statusFilter !== 'all') params.status = statusFilter;
      const response = await api.get('/accountant-transfers', { params });
      return response.data.data || [];
    },
  });

  // إحصائيات سريعة
  const { data: stats } = useQuery({
    queryKey: ['accountant-transfers-stats'],
    queryFn: async () => {
      const [pending, confirmed, returned] = await Promise.all([
        api.get('/accountant-transfers', { params: { status: 'pending' } }),
        api.get('/accountant-transfers', { params: { status: 'confirmed' } }),
        api.get('/accountant-transfers', { params: { status: 'returned' } }),
      ]);
      const pendingData = pending.data.data || [];
      const confirmedData = confirmed.data.data || [];
      const returnedData = returned.data.data || [];
      
      return {
        pendingCount: pendingData.length,
        pendingAmount: pendingData.reduce((sum: number, t: any) => sum + (t.transfer?.amount || 0), 0),
        confirmedCount: confirmedData.length,
        confirmedAmount: confirmedData.reduce((sum: number, t: any) => sum + (t.transfer?.confirmedAmount || t.transfer?.amount || 0), 0),
        returnedCount: returnedData.length,
      };
    },
  });

  const { data: paymentMethods } = useQuery({
    queryKey: ['payment-methods', 'active'],
    queryFn: async () => {
      const response = await api.get('/payment-methods', { params: { active: 'true' } });
      return response.data.data || [];
    },
  });

  const confirmMutation = useMutation({
    mutationFn: async (payload: { paymentMethodId: number; amount?: number; notes?: string }) => {
      if (!confirmTarget) throw new Error('لا يوجد تحويل محدد');
      return api.patch(`/accountant-transfers/${confirmTarget.transfer.id}/confirm`, payload);
    },
    onSuccess: () => {
      toast.success('تم تأكيد التحويل وتسجيله في الخزنة');
      setConfirmTarget(null);
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.error || 'فشل تأكيد التحويل';
      toast.error(message);
    },
  });

  const returnMutation = useMutation({
    mutationFn: async (payload: { reason: string }) => {
      if (!returnTarget) throw new Error('لا يوجد تحويل محدد');
      return api.patch(`/accountant-transfers/${returnTarget.transfer.id}/return`, payload);
    },
    onSuccess: () => {
      toast.success('تم إرجاع التحويل للموظف');
      setReturnTarget(null);
      setReturnReason('');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.error || 'فشل إرجاع التحويل';
      toast.error(message);
    },
  });

  useEffect(() => {
    if (confirmTarget) {
      setConfirmForm({
        paymentMethodId: confirmTarget.transfer.suggestedPaymentMethodId
          ? String(confirmTarget.transfer.suggestedPaymentMethodId)
          : '',
        amount: confirmTarget.transfer.amount?.toString() || '',
        notes: '',
      });
    }
  }, [confirmTarget]);

  const transfersList = transfers || [];

  const statusBadge = (status: string) => {
    if (status === 'confirmed') return <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700">تم التنفيذ</span>;
    if (status === 'returned') return <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700">مُعاد</span>;
    return <span className="px-2 py-1 text-xs rounded-full bg-yellow-100 text-yellow-700">قيد الانتظار</span>;
  };

  const refreshData = () => {
    queryClient.invalidateQueries({ queryKey: ['accountant-transfers', activeGroup.sourceType, statusFilter] });
  };

  return (
    <div className="space-y-6">
      {/* بطاقات الإحصائيات */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-5 border border-yellow-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-700 text-sm font-medium">قيد الانتظار</p>
              <p className="text-2xl font-bold text-yellow-800">{stats?.pendingCount || 0}</p>
              <p className="text-xs text-yellow-600 mt-1">{(stats?.pendingAmount || 0).toLocaleString()} ج.م</p>
            </div>
            <Clock className="w-10 h-10 text-yellow-500" />
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-5 border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-700 text-sm font-medium">تم التنفيذ</p>
              <p className="text-2xl font-bold text-green-800">{stats?.confirmedCount || 0}</p>
              <p className="text-xs text-green-600 mt-1">{(stats?.confirmedAmount || 0).toLocaleString()} ج.م</p>
            </div>
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-5 border border-red-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-700 text-sm font-medium">مُرتجع</p>
              <p className="text-2xl font-bold text-red-800">{stats?.returnedCount || 0}</p>
            </div>
            <XCircle className="w-10 h-10 text-red-500" />
          </div>
        </div>
        
        <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-xl p-5 border border-indigo-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-indigo-700 text-sm font-medium">إجمالي المُنفذ</p>
              <p className="text-2xl font-bold text-indigo-800">{(stats?.confirmedAmount || 0).toLocaleString()}</p>
              <p className="text-xs text-indigo-600 mt-1">جنيه مصري</p>
            </div>
            <TrendingUp className="w-10 h-10 text-indigo-500" />
          </div>
        </div>
      </div>

      {/* تبويبات الأنواع */}
      <div className="bg-white rounded-xl shadow-sm border p-4">
        <p className="text-sm font-bold text-gray-600 mb-3">تصفية حسب النوع:</p>
        <div className="flex flex-wrap gap-2">
          {TRANSFER_GROUPS.map((group) => {
            const Icon = group.icon;
            return (
              <button
                key={group.id}
                onClick={() => setActiveGroupId(group.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  activeGroupId === group.id 
                    ? 'bg-indigo-600 text-white shadow-lg scale-105' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {group.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* فلتر الحالة وزر التحديث */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex gap-2">
          {STATUS_FILTERS.map((status) => {
            const Icon = status.icon;
            return (
              <button
                key={status.id}
                onClick={() => setStatusFilter(status.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  statusFilter === status.id 
                    ? `${status.color} ring-2 ring-offset-2` 
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <Icon className="w-4 h-4" />
                {status.label}
              </button>
            );
          })}
        </div>
        <button
          onClick={refreshData}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-100 text-indigo-700 hover:bg-indigo-200 font-bold"
        >
          <RefreshCcw className="w-4 h-4" />
          تحديث البيانات
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
            <p className="mt-4 text-gray-500">جاري تحميل التحويلات...</p>
          </div>
        ) : transfersList.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            لا توجد تحويلات ضمن هذا التصنيف حالياً
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">المرجع</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">الشركة</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">العميل / الجهة</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">الموظف</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">المبلغ</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">طريقة الدفع المقترحة</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">الحالة</th>
                  <th className="px-4 py-3 text-right font-bold text-gray-600">تاريخ الإنشاء</th>
                  <th className="px-4 py-3 text-center font-bold text-gray-600">إجراءات</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {transfersList.map((row: any) => {
                  const sourceTypeLabel = TRANSFER_GROUPS.find(g => g.sourceType === row.transfer.sourceType)?.label || row.transfer.sourceType;
                  const companyName = row.transfer.meta?.companyName || '-';
                  return (
                    <tr key={row.transfer.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono text-blue-600 font-bold">{row.transfer.sourceCode || '-'}</span>
                        <p className="text-xs text-gray-500 mt-1">{sourceTypeLabel}</p>
                      </td>
                      <td className="px-4 py-3">
                        {companyName !== '-' ? (
                          <div className="flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-gray-400" />
                            <span className="font-bold text-gray-900">{companyName}</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-sm">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-gray-900">{row.transfer.customerName || '-'}</p>
                        {row.transfer.notes && (
                          <p className="text-xs text-gray-500 mt-1 max-w-xs truncate" title={row.transfer.notes}>
                            {row.transfer.notes}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-gray-700">{row.employee?.name || '-'}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-bold text-lg text-gray-900">{row.transfer.amount?.toLocaleString()}</span>
                        <span className="text-xs text-gray-500 mr-1">ج.م</span>
                      </td>
                      <td className="px-4 py-3">
                        {row.suggestedMethod?.name ? (
                          <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded text-xs">
                            {row.suggestedMethod.name}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">لم يحدد</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{statusBadge(row.transfer.status)}</td>
                      <td className="px-4 py-3 text-gray-500 text-sm">
                        {dayjs(row.transfer.createdAt).format('DD/MM/YYYY')}
                        <br />
                        <span className="text-xs">{dayjs(row.transfer.createdAt).format('HH:mm')}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-center gap-1">
                          <button
                            onClick={() => setViewTarget(row)}
                            className="p-2 rounded-lg text-gray-600 hover:bg-gray-100"
                            title="عرض التفاصيل"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {row.transfer.status === 'pending' && (
                            <>
                              <button
                                onClick={() => setConfirmTarget(row)}
                                className="p-2 rounded-lg text-green-600 hover:bg-green-50"
                                title="تأكيد وإدخال للخزنة"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setReturnTarget(row)}
                                className="p-2 rounded-lg text-red-600 hover:bg-red-50"
                                title="إرجاع للموظف"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirm Modal */}
      {confirmTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">تأكيد تحويل #{confirmTarget.transfer.sourceCode || confirmTarget.transfer.id}</h3>
              <button onClick={() => setConfirmTarget(null)} className="text-gray-400 hover:text-gray-700">
                ✕
              </button>
            </div>
            <p className="text-sm text-gray-500">
              المبلغ المطلوب: <span className="font-bold text-gray-900">{confirmTarget.transfer.amount?.toLocaleString()} ج.م</span>
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">اختر الحساب / الخزنة</label>
                <select
                  value={confirmForm.paymentMethodId}
                  onChange={(e) => setConfirmForm({ ...confirmForm, paymentMethodId: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option value="">-- اختر طريقة الدفع --</option>
                  {paymentMethods?.map((method: any) => (
                    <option key={method.id} value={method.id}>
                      {method.name} ({method.type})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">المبلغ</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border rounded-lg"
                  value={confirmForm.amount}
                  onChange={(e) => setConfirmForm({ ...confirmForm, amount: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">ملاحظات (اختياري)</label>
                <textarea
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg"
                  value={confirmForm.notes}
                  onChange={(e) => setConfirmForm({ ...confirmForm, notes: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  if (!confirmForm.paymentMethodId) {
                    toast.error('يرجى اختيار الحساب');
                    return;
                  }
                  const amountNumber = Number(confirmForm.amount);
                  if (isNaN(amountNumber) || amountNumber <= 0) {
                    toast.error('يرجى إدخال مبلغ صحيح');
                    return;
                  }
                  confirmMutation.mutate({
                    paymentMethodId: Number(confirmForm.paymentMethodId),
                    amount: amountNumber,
                    notes: confirmForm.notes || undefined,
                  });
                }}
                disabled={confirmMutation.isPending}
                className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-500 disabled:opacity-60"
              >
                {confirmMutation.isPending ? 'جارٍ التأكيد...' : 'تأكيد التحويل'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {returnTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-red-700">إرجاع تحويل للموظف</h3>
              <button onClick={() => setReturnTarget(null)} className="text-gray-400 hover:text-gray-700">
                ✕
              </button>
            </div>
            <div className="bg-red-50 p-4 rounded-lg">
              <p className="text-sm text-red-700">
                <strong>كود الحجز:</strong> {returnTarget.transfer.sourceCode || returnTarget.transfer.id}
              </p>
              <p className="text-sm text-red-700">
                <strong>المبلغ:</strong> {returnTarget.transfer.amount?.toLocaleString()} ج.م
              </p>
              <p className="text-sm text-red-700">
                <strong>الموظف:</strong> {returnTarget.employee?.name || '-'}
              </p>
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">
                سبب الإرجاع <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={4}
                className="w-full px-3 py-2 border border-red-200 rounded-lg focus:ring-2 focus:ring-red-500"
                placeholder="اكتب سبب واضح للإرجاع ليفهم الموظف المطلوب..."
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setReturnTarget(null)}
                className="px-4 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                إلغاء
              </button>
              <button
                onClick={() => {
                  if (!returnReason || returnReason.trim().length < 3) {
                    toast.error('يرجى كتابة سبب يوضح المطلوب');
                    return;
                  }
                  returnMutation.mutate({ reason: returnReason });
                }}
                disabled={returnMutation.isPending}
                className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-500 disabled:opacity-60"
              >
                {returnMutation.isPending ? 'جارٍ الإرجاع...' : '❌ إرجاع للموظف'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Details Modal */}
      {viewTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-l from-indigo-600 to-purple-600 text-white p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <DollarSign className="w-8 h-8" />
                  <div>
                    <h3 className="text-xl font-bold">تفاصيل التحويل</h3>
                    <p className="text-indigo-100 text-sm">{viewTarget.transfer.sourceCode || `#${viewTarget.transfer.id}`}</p>
                  </div>
                </div>
                <button onClick={() => setViewTarget(null)} className="p-2 hover:bg-white/20 rounded-full">
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* معلومات أساسية */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">النوع</p>
                  <p className="font-bold text-gray-900">
                    {TRANSFER_GROUPS.find(g => g.sourceType === viewTarget.transfer.sourceType)?.label || viewTarget.transfer.sourceType}
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">الحالة</p>
                  {statusBadge(viewTarget.transfer.status)}
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">الشركة</p>
                  <p className="font-bold text-gray-900">
                    {viewTarget.transfer.meta?.companyName ? (
                      <span className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        {viewTarget.transfer.meta.companyName}
                      </span>
                    ) : '-'}
                  </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">العميل / الجهة</p>
                  <p className="font-bold text-gray-900">{viewTarget.transfer.customerName || '-'}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">الموظف المُنشئ</p>
                  <p className="font-bold text-gray-900">{viewTarget.employee?.name || '-'}</p>
                </div>
              </div>

              {/* المبلغ */}
              <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200">
                <p className="text-sm text-green-700 mb-2">المبلغ المطلوب</p>
                <p className="text-4xl font-bold text-green-800">
                  {viewTarget.transfer.amount?.toLocaleString()} <span className="text-lg">ج.م</span>
                </p>
                {viewTarget.transfer.confirmedAmount && viewTarget.transfer.confirmedAmount !== viewTarget.transfer.amount && (
                  <p className="text-sm text-green-600 mt-2">
                    المبلغ المُنفذ: {viewTarget.transfer.confirmedAmount?.toLocaleString()} ج.م
                  </p>
                )}
              </div>

              {/* طريقة الدفع */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-700 mb-1">طريقة الدفع المقترحة</p>
                  <p className="font-bold text-blue-900">{viewTarget.suggestedMethod?.name || 'لم يحدد'}</p>
                </div>
                {viewTarget.transfer.status === 'confirmed' && (
                  <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                    <p className="text-sm text-green-700 mb-1">الحساب المُستخدم</p>
                    <p className="font-bold text-green-900">{viewTarget.destinationMethod?.name || '-'}</p>
                  </div>
                )}
              </div>

              {/* الملاحظات */}
              {viewTarget.transfer.notes && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 mb-1">ملاحظات</p>
                  <p className="text-gray-700">{viewTarget.transfer.notes}</p>
                </div>
              )}

              {/* سبب الإرجاع */}
              {viewTarget.transfer.status === 'returned' && viewTarget.transfer.returnReason && (
                <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                  <p className="text-sm text-red-700 mb-1">سبب الإرجاع</p>
                  <p className="text-red-900 font-medium">{viewTarget.transfer.returnReason}</p>
                </div>
              )}

              {/* ملاحظات المحاسب */}
              {viewTarget.transfer.accountantNotes && (
                <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                  <p className="text-sm text-purple-700 mb-1">ملاحظات المحاسب</p>
                  <p className="text-purple-900">{viewTarget.transfer.accountantNotes}</p>
                </div>
              )}

              {/* التواريخ */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">تاريخ الإنشاء</p>
                  <p className="font-medium">{dayjs(viewTarget.transfer.createdAt).format('DD/MM/YYYY HH:mm')}</p>
                </div>
                {viewTarget.transfer.confirmedAt && (
                  <div>
                    <p className="text-gray-500">تاريخ التأكيد</p>
                    <p className="font-medium text-green-700">{dayjs(viewTarget.transfer.confirmedAt).format('DD/MM/YYYY HH:mm')}</p>
                  </div>
                )}
                {viewTarget.transfer.returnedAt && (
                  <div>
                    <p className="text-gray-500">تاريخ الإرجاع</p>
                    <p className="font-medium text-red-700">{dayjs(viewTarget.transfer.returnedAt).format('DD/MM/YYYY HH:mm')}</p>
                  </div>
                )}
              </div>

              {/* أزرار الإجراءات */}
              {viewTarget.transfer.status === 'pending' && (
                <div className="flex gap-3 pt-4 border-t">
                  <button
                    onClick={() => {
                      setViewTarget(null);
                      setConfirmTarget(viewTarget);
                    }}
                    className="flex-1 px-4 py-3 rounded-lg bg-green-600 text-white hover:bg-green-500 font-bold flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-5 h-5" />
                    تأكيد وإدخال للخزنة
                  </button>
                  <button
                    onClick={() => {
                      setViewTarget(null);
                      setReturnTarget(viewTarget);
                    }}
                    className="flex-1 px-4 py-3 rounded-lg bg-red-600 text-white hover:bg-red-500 font-bold flex items-center justify-center gap-2"
                  >
                    <XCircle className="w-5 h-5" />
                    إرجاع للموظف
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}



