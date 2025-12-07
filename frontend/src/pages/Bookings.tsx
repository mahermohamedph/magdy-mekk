import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Plus, Search, Edit, Trash, Printer, Filter, MessageCircle, XCircle, ArrowRightLeft, Zap, Share2, Calendar, DollarSign, CreditCard, Clock, TrendingUp } from 'lucide-react';
import { BookingForm } from '@/components/BookingForm';
import { BookingReceipt } from '@/components/BookingReceipt';
import { AdvancedFiltersModal } from '@/components/AdvancedFiltersModal';
import { BookingCancellationModal } from '@/components/BookingCancellationModal';
import { BusBookingModal } from '@/components/buses/BusBookingModal';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';
import { extractBookingTransferData } from '@/utils/departmentTransferHelpers';

export const Bookings = () => {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showCancellation, setShowCancellation] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState<Record<string, any>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [showSpecialSeatBooking, setShowSpecialSeatBooking] = useState(false);
  const [activeTab, setActiveTab] = useState<'bookings' | 'transfers'>('bookings');
  const queryClient = useQueryClient();

  // 📊 جلب إحصائيات الداشبورد
  const { data: statsData } = useQuery({
    queryKey: ['bookings-stats-summary'],
    queryFn: async () => {
      try {
        const response = await api.get('/bookings/stats/summary');
        return response.data.data;
      } catch {
        return null;
      }
    },
    refetchInterval: 60000, // تحديث كل دقيقة
  });

  const filterFields = [
    {
      name: 'status', label: 'الحالة', type: 'select' as const, options: [
        { value: 'pending', label: 'معلق' },
        { value: 'confirmed', label: 'مؤكد' },
        { value: 'partially_paid', label: 'مدفوع جزئياً' },
        { value: 'paid', label: 'مدفوع' },
        { value: 'cancelled', label: 'ملغي' },
      ]
    },
    { name: 'location', label: 'الموقع', type: 'text' as const, placeholder: 'شرم الشيخ...' },
    { name: 'tripDate', label: 'تاريخ الرحلة', type: 'daterange' as const },
    { name: 'minPrice', label: 'أقل سعر', type: 'number' as const },
    { name: 'maxPrice', label: 'أعلى سعر', type: 'number' as const },
  ];

  const { data, isLoading } = useQuery({
    queryKey: ['bookings', search, appliedFilters],
    queryFn: async () => {
      const response = await api.get('/bookings', {
        params: { search, page: 1, pageSize: 50, ...appliedFilters },
      });
      return response.data;
    },
  });

  const { data: pendingTransfers } = usePendingTransfers('booking');

  const pendingMap = useMemo(() => {
    const map = new Map<number, any>();
    pendingTransfers?.forEach((row: any) => {
      map.set(row.transfer.sourceId, row.transfer);
    });
    return map;
  }, [pendingTransfers]);

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/bookings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('تم حذف الحجز بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف الحجز');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(ids.map(id => api.delete(`/bookings/${id}`)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      setSelectedIds([]);
      toast.success(`تم حذف ${selectedIds.length} حجز بنجاح`);
    },
    onError: () => {
      toast.error('فشل الحذف المتعدد');
    },
  });

  const whatsappMutation = useMutation({
    mutationFn: async (bookingId: number) => {
      const response = await api.post(`/whatsapp/send-booking-receipt/${bookingId}`);
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success && data.data.link) {
        window.open(data.data.link, '_blank');
        toast.success('📱 تم فتح WhatsApp');
      }
    },
    onError: () => {
      toast.error('فشل إرسال الرسالة');
    },
  });

  const handleEdit = (booking: any) => {
    // تمرير الكائن الكامل (booking + customer + employee + hotel)
    setSelectedBooking(booking);
    setShowForm(true);
  };

  const handleSendWhatsApp = (bookingId: number) => {
    whatsappMutation.mutate(bookingId);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الحجز؟')) {
      deleteMutation.mutate(id);
    }
  };

  const handlePrint = (booking: any) => {
    setSelectedBooking(booking);
    setShowReceipt(true);
  };

  const handleCancel = (booking: any) => {
    if (booking.booking.status === 'cancelled') {
      toast.error('هذا الحجز ملغي بالفعل');
      return;
    }
    setSelectedBooking(booking);
    setShowCancellation(true);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === data?.data?.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(data?.data?.map((item: any) => item.booking.id) || []);
    }
  };

  const handleSelectOne = (id: number) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) {
      toast.error('يرجى اختيار حجوزات للحذف');
      return;
    }
    if (window.confirm(`هل أنت متأكد من حذف ${selectedIds.length} حجز؟`)) {
      bulkDeleteMutation.mutate(selectedIds);
    }
  };

  const transferMutation = useMutation({
    mutationFn: createAccountantTransfer,
    onSuccess: () => {
      toast.success('تم إرسال التحويل للمحاسب');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'booking'] });
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.error || 'فشل إرسال التحويل';
      toast.error(message);
    },
  });

  const handleTransfer = (bookingRow: any) => {
    const amount = Number(bookingRow.booking.paidAmount || 0);
    if (amount <= 0) {
      toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
      return;
    }

    transferMutation.mutate({
      sourceType: 'booking',
      sourceId: bookingRow.booking.id,
      sourceCode: bookingRow.booking.bookingCode,
      customerName: bookingRow.customer?.name || 'عميل',
      amount,
      suggestedPaymentMethodId: bookingRow.booking.paymentMethodId || undefined,
      notes: bookingRow.booking.notes || undefined,
      meta: {
        remainingAmount: bookingRow.booking.remainingAmount,
        location: bookingRow.booking.location,
        tripDate: bookingRow.booking.tripDate,
      },
    });
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-gradient-to-r from-yellow-100 to-yellow-50 text-yellow-800 border border-yellow-300',
      confirmed: 'bg-gradient-to-r from-primary-100 to-primary-50 text-primary-800 border border-primary-300',
      partially_paid: 'bg-gradient-to-r from-gold-100 to-gold-50 text-gold-800 border border-gold-300',
      paid: 'bg-gradient-to-r from-success-100 to-success-50 text-success-800 border border-success-300',
      cancelled: 'bg-gradient-to-r from-danger-100 to-danger-50 text-danger-800 border border-danger-300',
    };
    return colors[status] || 'bg-slate-100 text-slate-800';
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      pending: 'قيد الانتظار',
      confirmed: 'مؤكد',
      partially_paid: 'مدفوع جزئياً',
      paid: 'مدفوع',
      cancelled: 'ملغي',
    };
    return labels[status] || status;
  };

  return (
    <div className="space-y-5">
      {/* Professional Header */}
      <div className="bg-primary-900 p-6 rounded-xl shadow-prominent text-white relative overflow-hidden">
        {/* Accent line */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500"></div>

        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-1 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gold-500 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-white" />
              </div>
              إدارة حجوزات العملاء
            </h1>
            <p className="text-primary-300 text-sm">إدارة جميع الحجوزات والرحلات السياحية</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab(activeTab === 'bookings' ? 'transfers' : 'bookings')}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${activeTab === 'transfers'
                ? 'bg-white text-primary-900'
                : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
                }`}
            >
              {activeTab === 'bookings' ? 'التحويلات' : 'الحجوزات'}
            </button>
            <button
              onClick={() => setShowSpecialSeatBooking(true)}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
              title="حجز كرسي خاص"
            >
              <Zap className="w-4 h-4" />
              حجز كرسي خاص
            </button>
            <button
              onClick={() => {
                setSelectedBooking(null);
                setShowForm(true);
              }}
              className="flex items-center gap-2 bg-gold-500 text-white px-5 py-2.5 rounded-lg hover:bg-gold-600 transition-colors font-semibold shadow-lg"
            >
              <Plus className="w-4 h-4" />
              حجز جديد
            </button>
          </div>
        </div>
      </div>

      {/* 📊 Mini Dashboard Stats */}
      {statsData && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {/* حجوزات اليوم */}
          <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 hover:shadow-elevated transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-slate-500 text-xs font-medium">حجوزات اليوم</p>
                <p className="text-xl font-bold text-slate-900">{statsData.todayBookingsCount || 0}</p>
              </div>
            </div>
          </div>

          {/* إجمالي الإيرادات */}
          <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 hover:shadow-elevated transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-slate-500 text-xs font-medium">إيرادات اليوم</p>
                <p className="text-xl font-bold text-slate-900">{(statsData.todayRevenue || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* إجمالي التحصيلات */}
          <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 hover:shadow-elevated transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-slate-500 text-xs font-medium">تحصيلات اليوم</p>
                <p className="text-xl font-bold text-slate-900">{(statsData.todayCollections || 0).toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* مدفوعات معلقة */}
          <div className="bg-white p-4 rounded-xl shadow-card border border-red-100 hover:shadow-elevated transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-slate-500 text-xs font-medium">مدفوعات معلقة</p>
                <p className="text-xl font-bold text-red-600">{(statsData.pendingPaymentsAmount || 0).toLocaleString()}</p>
                <p className="text-xs text-slate-400">{statsData.pendingPaymentsCount || 0} حجز</p>
              </div>
            </div>
          </div>

          {/* تحويلات معلقة */}
          <div className="bg-white p-4 rounded-xl shadow-card border border-slate-100 hover:shadow-elevated transition-all">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <ArrowRightLeft className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-slate-500 text-xs font-medium">تحويلات معلقة</p>
                <p className="text-xl font-bold text-slate-900">{statsData.pendingTransfersCount || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white p-5 rounded-xl shadow-soft border border-slate-200">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث بكود الحجز أو اسم العميل..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-3 border-2 border-slate-200 rounded-xl focus:ring-4 focus:ring-gold-400/20 focus:border-gold-500 transition-all duration-300 bg-white/90 backdrop-blur-sm"
            />
          </div>
          {selectedIds.length > 0 && (
            <button
              onClick={handleBulkDelete}
              disabled={bulkDeleteMutation.isPending}
              className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-danger-500 to-danger-600 text-white rounded-xl hover:from-danger-400 hover:to-danger-500 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 font-semibold"
            >
              <Trash className="w-5 h-5" />
              حذف المحدد ({selectedIds.length})
            </button>
          )}
          <button
            onClick={() => setShowFilters(true)}
            className="flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-primary-800 to-primary-900 text-white rounded-xl hover:from-primary-700 hover:to-primary-800 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 font-semibold"
          >
            <Filter className="w-5 h-5" />
            فلاتر متقدمة
            {Object.keys(appliedFilters).length > 0 && (
              <span className="bg-gold-500 text-white text-xs px-2 py-1 rounded-full shadow-glow">
                {Object.keys(appliedFilters).length}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'bookings' && (
        <>
          {isLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-gold-500 mb-4"></div>
              <p className="text-primary-700 font-semibold">جاري التحميل...</p>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-soft overflow-hidden border border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-primary-50 to-slate-50 border-b-2 border-primary-100">
                    <tr>
                      <th className="px-4 py-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.length === data?.data?.length && data?.data?.length > 0}
                          onChange={handleSelectAll}
                          className="w-4 h-4 rounded"
                        />
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                        كود الحجز
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                        العميل
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                        تاريخ الرحلة
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                        الموقع
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                        الإجمالي
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                        المتبقي
                      </th>
                      <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                        الحالة
                      </th>
                      <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">
                        إجراءات
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data?.data?.map((item: any) => (
                      <tr key={item.booking.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(item.booking.id)}
                            onChange={() => handleSelectOne(item.booking.id)}
                            className="w-4 h-4 rounded"
                          />
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-primary-600">
                          {item.booking.bookingCode}
                        </td>
                        <td className="px-6 py-4 text-sm">{item.customer?.name}</td>
                        <td className="px-6 py-4 text-sm">{item.booking.tripDate}</td>
                        <td className="px-6 py-4 text-sm">{item.booking.location}</td>
                        <td className="px-6 py-4 text-sm font-medium">
                          {item.booking.totalPrice} جنيه
                        </td>
                        <td className="px-6 py-4 text-sm font-medium text-red-600">
                          {item.booking.remainingAmount} جنيه
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                              item.booking.status
                            )}`}
                          >
                            {getStatusLabel(item.booking.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            <DepartmentTransferButton
                              {...extractBookingTransferData(item)}
                              size="sm"
                              disabled={pendingMap.has(item.booking.id)}
                            />
                            <button
                              onClick={() => handleTransfer(item)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${pendingMap.has(item.booking.id)
                                ? 'bg-red-100 text-red-600 cursor-not-allowed'
                                : 'bg-red-600 text-white hover:bg-red-500'
                                }`}
                              disabled={pendingMap.has(item.booking.id) || transferMutation.isPending}
                              title="إرسال للمحاسب"
                            >
                              <ArrowRightLeft className="w-3.5 h-3.5" />
                              {pendingMap.has(item.booking.id) ? 'بانتظار المحاسب' : 'تحويل للمحاسب'}
                            </button>
                            <button
                              onClick={() => handlePrint(item)}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                              title="طباعة"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleSendWhatsApp(item.booking.id)}
                              className="p-1 text-green-600 hover:bg-green-50 rounded"
                              title="إرسال عبر WhatsApp"
                              disabled={whatsappMutation.isPending}
                            >
                              <MessageCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleCancel(item)}
                              className="p-1 text-orange-600 hover:bg-orange-50 rounded"
                              title="إلغاء حجز"
                              disabled={item.booking.status === 'cancelled'}
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleEdit(item)}
                              className="p-1 text-yellow-600 hover:bg-yellow-50 rounded"
                              title="تعديل"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(item.booking.id)}
                              className="p-1 text-red-600 hover:bg-red-50 rounded"
                              title="حذف"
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
          )}
        </>
      )}

      {showForm && (
        <BookingForm
          booking={selectedBooking}
          onClose={() => {
            setShowForm(false);
            setSelectedBooking(null);
          }}
        />
      )}

      {showReceipt && selectedBooking && (
        <BookingReceipt
          booking={selectedBooking}
          onClose={() => {
            setShowReceipt(false);
            setSelectedBooking(null);
          }}
        />
      )}

      {showCancellation && selectedBooking && (
        <BookingCancellationModal
          booking={selectedBooking}
          onClose={() => {
            setShowCancellation(false);
            setSelectedBooking(null);
          }}
        />
      )}

      {/* Modal حجز الكرسي الخاص - اختصار سريع */}
      {showSpecialSeatBooking && (
        <BusBookingModal
          tripId={undefined}
          customerName={undefined}
          customerPhone={undefined}
          onClose={() => {
            setShowSpecialSeatBooking(false);
            queryClient.invalidateQueries({ queryKey: ['bus-reservations-all'] });
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
          }}
        />
      )}

      <AdvancedFiltersModal
        isOpen={showFilters}
        onClose={() => setShowFilters(false)}
        fields={filterFields}
        onApply={setAppliedFilters}
        initialValues={appliedFilters}
      />

      {/* Transfers Tab */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <DepartmentTransfersTabs department="bookings" showOutgoing={true} />
        </div>
      )}
    </div>
  );
};

