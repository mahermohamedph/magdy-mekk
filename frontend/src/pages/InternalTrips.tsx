import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Search, Eye, Edit, Trash, ArrowRightLeft, Calendar, Users, MapPin, Ship, Waves, Mountain, X } from 'lucide-react';
import dayjs from 'dayjs';
import { useAuthStore } from '@/store/auth';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';
import { extractInternalTripTransferData } from '@/utils/departmentTransferHelpers';

interface InternalTrip {
  id: number;
  city: string;
  tripType: 'banana_boat' | 'safari' | 'snorkeling' | 'diving' | 'parasailing' | 'quad_bike' | 'camel_ride' | 'other';
  tripName?: string;
  customerName: string;
  customerPhone: string;
  customerId?: number;
  companyId?: number;
  companyName?: string;
  isPartnership: boolean;
  tripDate: string;
  participants: number;
  pricePerPerson: number;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  paymentMethodId?: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  notes?: string;
  createdAt: string;
  createdBy: number;
}

const CITIES = [
  { value: 'sharm_el_sheikh', label: 'شرم الشيخ' },
  { value: 'hurghada', label: 'الغردقة' },
  { value: 'dahab', label: 'دهب' },
  { value: 'marsa_alam', label: 'مرسى علم' },
  { value: 'taba', label: 'طابا' },
  { value: 'nuweiba', label: 'نويبع' },
  { value: 'el_gouna', label: 'الجونة' },
  { value: 'sahl_hasheesh', label: 'سهل حشيش' },
  { value: 'makadi_bay', label: 'مكادي باي' },
  { value: 'soma_bay', label: 'سوما باي' },
  { value: 'other', label: 'أخرى' },
];

const TRIP_TYPES = [
  { value: 'banana_boat', label: 'بانانا بوت', icon: Ship },
  { value: 'safari', label: 'سفاري', icon: Mountain },
  { value: 'snorkeling', label: 'سنوركلينج', icon: Waves },
  { value: 'diving', label: 'غوص', icon: Waves },
  { value: 'parasailing', label: 'باراسيلينج', icon: Ship },
  { value: 'quad_bike', label: 'كواد بيك', icon: Mountain },
  { value: 'camel_ride', label: 'ركوب جمال', icon: Mountain },
  { value: 'other', label: 'أخرى', icon: MapPin },
];

export const InternalTrips = () => {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [tripTypeFilter, setTripTypeFilter] = useState('');
  const [clientTypeFilter, setClientTypeFilter] = useState<'all' | 'partnership' | 'private'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<InternalTrip | null>(null);
  const [editingTrip, setEditingTrip] = useState<InternalTrip | null>(null);
  const [activeMainTab, setActiveMainTab] = useState<'trips' | 'transfers'>('trips');

  const { data: trips, isLoading } = useQuery({
    queryKey: ['internal-trips', search, cityFilter, tripTypeFilter, clientTypeFilter, dateFrom, dateTo],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (cityFilter) params.append('city', cityFilter);
      if (tripTypeFilter) params.append('tripType', tripTypeFilter);
      if (clientTypeFilter !== 'all') params.append('isPartnership', clientTypeFilter === 'partnership' ? 'true' : 'false');
      if (dateFrom) params.append('fromDate', dateFrom);
      if (dateTo) params.append('toDate', dateTo);

      const res = await api.get(`/internal-trips?${params.toString()}`);
      return res.data.data || [];
    },
  });

  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const res = await api.get('/companies');
      return res.data.data || [];
    },
  });

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: async () => {
      const res = await api.get('/customers');
      return res.data.data || [];
    },
  });

  const { data: paymentMethods } = useQuery({
    queryKey: ['payment-methods'],
    queryFn: async () => {
      const res = await api.get('/payment-methods');
      return res.data.data || [];
    },
  });

  const { data: pendingPartnership } = usePendingTransfers('internal_trip_partnership');
  const { data: pendingPrivate } = usePendingTransfers('internal_trip_private');

  const pendingMap = new Map<number, any>();
  pendingPartnership?.forEach((row: any) => pendingMap.set(row.transfer.sourceId, row.transfer));
  pendingPrivate?.forEach((row: any) => pendingMap.set(row.transfer.sourceId, row.transfer));

  const transferMutation = useMutation({
    mutationFn: createAccountantTransfer,
    onSuccess: () => {
      toast.success('تم إرسال التحويل للمحاسب');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل إرسال التحويل');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/internal-trips/${id}`);
    },
    onSuccess: () => {
      toast.success('تم حذف الرحلة');
      queryClient.invalidateQueries({ queryKey: ['internal-trips'] });
    },
    onError: () => {
      toast.error('فشل حذف الرحلة');
    },
  });

  const handleTransfer = (trip: InternalTrip) => {
    const amount = trip.paidAmount || 0;
    if (amount <= 0) {
      toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
      return;
    }

    const sourceType = trip.isPartnership ? 'internal_trip_partnership' : 'internal_trip_private';

    transferMutation.mutate({
      sourceType,
      sourceId: trip.id,
      sourceCode: `INT-${trip.id}`,
      customerName: trip.customerName,
      amount,
      suggestedPaymentMethodId: trip.paymentMethodId || undefined,
      meta: {
        city: trip.city,
        tripType: trip.tripType,
        tripName: trip.tripName,
        tripDate: trip.tripDate,
        participants: trip.participants,
      },
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTripTypeInfo = (type: string) => {
    return TRIP_TYPES.find(t => t.value === type) || TRIP_TYPES[TRIP_TYPES.length - 1];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Ship className="w-8 h-8 text-primary-600" />
            الرحلات الداخلية
          </h1>
          <p className="text-gray-500 mt-1">إدارة الرحلات الاختيارية لجميع المدن (شرم، الغردقة، دهب، إلخ)</p>
        </div>
        {activeMainTab === 'trips' && (
          <button
            onClick={() => {
              setEditingTrip(null);
              setShowBookingModal(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            إضافة رحلة جديدة
          </button>
        )}
      </div>

      {/* Main Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveMainTab('trips')}
            className={`flex-1 px-6 py-4 font-medium flex items-center justify-center gap-2 transition-colors ${
              activeMainTab === 'trips'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <Ship className="w-5 h-5" />
            الرحلات
          </button>
          <button
            onClick={() => setActiveMainTab('transfers')}
            className={`flex-1 px-6 py-4 font-medium flex items-center justify-center gap-2 transition-colors ${
              activeMainTab === 'transfers'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
            }`}
          >
            <ArrowRightLeft className="w-5 h-5" />
            التحويلات
          </button>
        </div>
      </div>

      {/* Main Content */}
      {activeMainTab === 'trips' && (
        <>
      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">بحث</label>
            <div className="relative">
              <Search className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="اسم العميل، رقم الهاتف، اسم الرحلة..."
                className="w-full pr-9 pl-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">المدينة</label>
            <select
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
            >
              <option value="">جميع المدن</option>
              {CITIES.map(city => (
                <option key={city.value} value={city.value}>{city.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نوع الرحلة</label>
            <select
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={tripTypeFilter}
              onChange={(e) => setTripTypeFilter(e.target.value)}
            >
              <option value="">الكل</option>
              {TRIP_TYPES.map(type => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نوع العميل</label>
            <select
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={clientTypeFilter}
              onChange={(e) => setClientTypeFilter(e.target.value as any)}
            >
              <option value="all">الكل</option>
              <option value="partnership">شريكات</option>
              <option value="private">خاص</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">من تاريخ</label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">إلى تاريخ</label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Trips Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المدينة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">نوع الرحلة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">اسم الرحلة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">العميل</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">عدد المشاركين</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المبلغ الكلي</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المدفوع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  </td>
                </tr>
              ) : trips?.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-6 py-12 text-center text-gray-500">
                    لا توجد رحلات مطابقة
                  </td>
                </tr>
              ) : (
                trips?.map((trip: InternalTrip) => {
                  const tripTypeInfo = getTripTypeInfo(trip.tripType);
                  const Icon = tripTypeInfo.icon;
                  const cityInfo = CITIES.find(c => c.value === trip.city) || { label: trip.city || 'غير محدد' };

                  return (
                    <tr key={trip.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {dayjs(trip.tripDate).format('YYYY-MM-DD')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span className="font-medium text-gray-900">{cityInfo.label}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Icon className="w-5 h-5 text-primary-600" />
                          <span className="font-medium">{tripTypeInfo.label}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                        {trip.tripName || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{trip.customerName}</div>
                        <div className="text-xs text-gray-500">{trip.customerPhone}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {trip.isPartnership ? (
                          <span className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 font-bold">
                            شريكات
                            {trip.companyName && <span className="mr-1">- {trip.companyName}</span>}
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 font-bold">
                            خاص
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Users className="w-4 h-4 text-gray-400" />
                          <span className="font-bold">{trip.participants}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                        {trip.totalAmount.toLocaleString()} ج.م
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                        {trip.paidAmount.toLocaleString()} ج.م
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(trip.status)}`}>
                          {trip.status === 'confirmed' ? 'مؤكد' :
                           trip.status === 'pending' ? 'معلق' :
                           trip.status === 'completed' ? 'مكتمل' : 'ملغي'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <DepartmentTransferButton
                            {...extractInternalTripTransferData(trip)}
                            size="sm"
                            disabled={pendingMap.has(trip.id)}
                          />
                          <button
                            onClick={() => handleTransfer(trip)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                              pendingMap.has(trip.id)
                                ? 'bg-red-100 text-red-600 cursor-not-allowed'
                                : 'bg-red-600 text-white hover:bg-red-500'
                            }`}
                            disabled={pendingMap.has(trip.id) || transferMutation.isPending}
                            title="إرسال للمحاسب"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            {pendingMap.has(trip.id) ? 'بانتظار المحاسب' : 'تحويل للمحاسب'}
                          </button>
                          <button
                            onClick={() => {
                              setSelectedTrip(trip);
                              setShowBookingModal(true);
                            }}
                            className="text-blue-600 hover:text-blue-800 p-1"
                            title="عرض التفاصيل"
                          >
                            <Eye className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingTrip(trip);
                              setShowBookingModal(true);
                            }}
                            className="text-yellow-600 hover:text-yellow-800 p-1"
                            title="تعديل"
                          >
                            <Edit className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('هل أنت متأكد من حذف هذه الرحلة؟')) {
                                deleteMutation.mutate(trip.id);
                              }
                            }}
                            className="text-red-600 hover:text-red-800 p-1"
                            title="حذف"
                          >
                            <Trash className="w-5 h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Booking Modal - Simplified version for now */}
      {showBookingModal && (
        <InternalTripBookingModal
          trip={editingTrip || selectedTrip}
          companies={companies || []}
          customers={customers || []}
          paymentMethods={paymentMethods || []}
          onClose={() => {
            setShowBookingModal(false);
            setEditingTrip(null);
            setSelectedTrip(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['internal-trips'] });
            setShowBookingModal(false);
            setEditingTrip(null);
            setSelectedTrip(null);
          }}
        />
      )}
        </>
      )}

      {/* Transfers Tab */}
      {activeMainTab === 'transfers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <DepartmentTransfersTabs department="internal_trips" showOutgoing={true} />
        </div>
      )}
    </div>
  );
};

// Simplified Booking Modal Component
function InternalTripBookingModal({ trip, companies, customers, paymentMethods, onClose, onSuccess }: any) {
  const [formData, setFormData] = useState({
    city: trip?.city || '',
    tripType: trip?.tripType || 'banana_boat',
    tripName: trip?.tripName || '',
    customerName: trip?.customerName || '',
    customerPhone: trip?.customerPhone || '',
    customerId: trip?.customerId,
    companyId: trip?.companyId,
    companyName: trip?.companyName || '',
    isPartnership: trip?.isPartnership || false,
    tripDate: trip?.tripDate || dayjs().format('YYYY-MM-DD'),
    participants: trip?.participants || 1,
    pricePerPerson: trip?.pricePerPerson || 0,
    totalAmount: trip?.totalAmount || 0,
    paidAmount: trip?.paidAmount || 0,
    paymentMethodId: trip?.paymentMethodId,
    status: trip?.status || 'pending',
    notes: trip?.notes || '',
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      if (trip?.id) {
        return await api.put(`/internal-trips/${trip.id}`, data);
      }
      return await api.post('/internal-trips', data);
    },
    onSuccess: () => {
      toast.success(trip?.id ? 'تم تحديث الرحلة' : 'تم إنشاء الرحلة');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل العملية');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmount = formData.pricePerPerson * formData.participants;
    createMutation.mutate({
      ...formData,
      totalAmount,
      remainingAmount: totalAmount - formData.paidAmount,
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl flex justify-between items-center">
          <h3 className="text-xl font-bold">{trip?.id ? 'تعديل رحلة' : 'إضافة رحلة جديدة'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">المدينة *</label>
              <select
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              >
                <option value="">اختر المدينة</option>
                {CITIES.map(city => (
                  <option key={city.value} value={city.value}>{city.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">نوع الرحلة *</label>
              <select
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.tripType}
                onChange={(e) => setFormData({ ...formData, tripType: e.target.value })}
              >
                {TRIP_TYPES.map(type => (
                  <option key={type.value} value={type.value}>{type.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">اسم الرحلة (اختياري)</label>
              <input
                type="text"
                placeholder="مثال: رحلة بانانا بوت صباحية"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.tripName}
                onChange={(e) => setFormData({ ...formData, tripName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">تاريخ الرحلة *</label>
              <input
                type="date"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.tripDate}
                onChange={(e) => setFormData({ ...formData, tripDate: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">نوع العميل</label>
              <select
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.isPartnership ? 'partnership' : 'private'}
                onChange={(e) => setFormData({ ...formData, isPartnership: e.target.value === 'partnership' })}
              >
                <option value="private">خاص</option>
                <option value="partnership">شريكات</option>
              </select>
            </div>

            {formData.isPartnership ? (
              <div>
                <label className="block text-sm font-medium mb-2">الشركة</label>
                <select
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                  value={formData.companyId || ''}
                  onChange={(e) => {
                    const company = companies.find((c: any) => c.id === Number(e.target.value));
                    setFormData({
                      ...formData,
                      companyId: e.target.value ? Number(e.target.value) : undefined,
                      companyName: company?.name || '',
                    });
                  }}
                >
                  <option value="">اختر شركة</option>
                  {companies.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium mb-2">العميل</label>
                <select
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                  value={formData.customerId || ''}
                  onChange={(e) => {
                    const customer = customers.find((c: any) => c.id === Number(e.target.value));
                    setFormData({
                      ...formData,
                      customerId: e.target.value ? Number(e.target.value) : undefined,
                      customerName: customer?.name || '',
                      customerPhone: customer?.phone1 || '',
                    });
                  }}
                >
                  <option value="">اختر عميل</option>
                  {customers.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">اسم العميل *</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.customerName}
                onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">رقم الهاتف *</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.customerPhone}
                onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">عدد المشاركين *</label>
              <input
                type="number"
                min="1"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.participants}
                onChange={(e) => {
                  const participants = Number(e.target.value);
                  setFormData({
                    ...formData,
                    participants,
                    totalAmount: participants * formData.pricePerPerson,
                  });
                }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">السعر للفرد *</label>
              <input
                type="number"
                min="0"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.pricePerPerson}
                onChange={(e) => {
                  const pricePerPerson = Number(e.target.value);
                  setFormData({
                    ...formData,
                    pricePerPerson,
                    totalAmount: formData.participants * pricePerPerson,
                  });
                }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">المبلغ الكلي</label>
              <input
                type="number"
                readOnly
                className="w-full px-4 py-2 border rounded-lg bg-gray-50"
                value={formData.totalAmount}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">المدفوع</label>
              <input
                type="number"
                min="0"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.paidAmount}
                onChange={(e) => setFormData({ ...formData, paidAmount: Number(e.target.value) })}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">طريقة الدفع</label>
              <select
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.paymentMethodId || ''}
                onChange={(e) => setFormData({ ...formData, paymentMethodId: e.target.value ? Number(e.target.value) : undefined })}
              >
                <option value="">اختر طريقة الدفع</option>
                {paymentMethods.map((pm: any) => (
                  <option key={pm.id} value={pm.id}>{pm.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">الحالة</label>
              <select
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="pending">معلق</option>
                <option value="confirmed">مؤكد</option>
                <option value="completed">مكتمل</option>
                <option value="cancelled">ملغي</option>
              </select>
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
              disabled={createMutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {createMutation.isPending ? 'جاري الحفظ...' : trip?.id ? 'تحديث' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

