/**
 * Customer Bus Bookings Page
 * صفحة عرض تفاصيل حجوزات العملاء في الحافلات
 * مع الفصل بين الرحلات الداخلية والخارجية
 */

import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { 
  Bus, Calendar, MapPin, Clock, Users, Building2, 
  Filter, Search, Download, Eye, Ticket, ArrowRightLeft 
} from 'lucide-react';
import dayjs from 'dayjs';
import 'dayjs/locale/ar';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';
import { extractBusBookingTransferData } from '@/utils/departmentTransferHelpers';
import toast from 'react-hot-toast';

dayjs.locale('ar');

type BookingType = 'all' | 'internal' | 'external';

export const CustomerBusBookings = () => {
  const queryClient = useQueryClient();
  const [bookingType, setBookingType] = useState<BookingType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [activeTab, setActiveTab] = useState<'bookings' | 'transfers'>('bookings');

  // Fetch all reservations
  const { data: reservationsData, isLoading } = useQuery({
    queryKey: ['bus-reservations-all', bookingType],
    queryFn: async () => {
      const params: any = {};
      if (bookingType !== 'all') {
        params.type = bookingType;
      }
      const response = await api.get('/buses/reservations/all', { params });
      return response.data.data;
    },
  });

  // Fetch pending transfers for bus reservations
  const { data: pendingPrivate } = usePendingTransfers('bus_private');
  const { data: pendingCorporate } = usePendingTransfers('bus_corporate');

  const pendingMap = useMemo(() => {
    const map = new Map<number, any>();
    pendingPrivate?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
    pendingCorporate?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
    return map;
  }, [pendingPrivate, pendingCorporate]);

  // Transfer mutation
  const transferMutation = useMutation({
    mutationFn: createAccountantTransfer,
    onSuccess: () => {
      toast.success('✅ تم إرسال التحويل للمحاسب بنجاح');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
      queryClient.invalidateQueries({ queryKey: ['bus-reservations-all'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.error || 'فشل إرسال التحويل';
      toast.error(message);
    },
  });

  // Filter reservations
  const filteredReservations = reservationsData?.filter((res: any) => {
    const matchesSearch = !searchTerm || 
      res.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.customerPhone?.includes(searchTerm) ||
      res.seatNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.routeFrom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      res.routeTo?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDate = !dateFilter || res.tripDate === dateFilter;
    
    return matchesSearch && matchesDate;
  }) || [];

  // Statistics
  const stats = {
    total: reservationsData?.length || 0,
    internal: reservationsData?.filter((r: any) => r.isInternal).length || 0,
    external: reservationsData?.filter((r: any) => r.isExternal).length || 0,
  };

  const exportToCSV = () => {
    const headers = ['اسم العميل', 'الهاتف', 'رقم المقعد', 'نوع الحجز', 'الشركة', 'الرحلة', 'التاريخ', 'من', 'إلى', 'الحافلة', 'السعر', 'التكلفة'];
    const rows = filteredReservations.map((r: any) => [
      r.customerName,
      r.customerPhone,
      r.seatNumber,
      r.isInternal ? 'داخلي' : 'خارجي',
      r.partnerName || '-',
      `${r.routeFrom} → ${r.routeTo}`,
      r.tripDate,
      r.routeFrom,
      r.routeTo,
      r.busName,
      r.pricePerSeat,
      r.costPrice || 0,
    ]);

    const csv = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `حجوزات_الحافلات_${dayjs().format('YYYY-MM-DD')}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-xl shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2 flex items-center gap-3">
              <Bus className="w-8 h-8" />
              حجوزات العملاء في الحافلات
            </h1>
            <p className="text-blue-100">عرض تفاصيل جميع حجوزات العملاء مع الفصل بين الرحلات الداخلية والخارجية</p>
          </div>
          <button
            onClick={() => setActiveTab(activeTab === 'bookings' ? 'transfers' : 'bookings')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'transfers'
                ? 'bg-white text-blue-600'
                : 'bg-blue-500 text-white hover:bg-blue-400'
            }`}
          >
            {activeTab === 'bookings' ? 'التحويلات' : 'الحجوزات'}
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <Ticket className="w-8 h-8 opacity-80" />
            <span className="text-3xl font-bold">{stats.total}</span>
          </div>
          <p className="text-blue-100 text-sm font-medium">إجمالي الحجوزات</p>
        </div>
        
        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <Bus className="w-8 h-8 opacity-80" />
            <span className="text-3xl font-bold">{stats.internal}</span>
          </div>
          <p className="text-green-100 text-sm font-medium">رحلات داخلية</p>
        </div>
        
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <Building2 className="w-8 h-8 opacity-80" />
            <span className="text-3xl font-bold">{stats.external}</span>
          </div>
          <p className="text-purple-100 text-sm font-medium">رحلات خارجية</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-4">
        <div className="flex flex-wrap items-center gap-4">
          {/* Booking Type Filter */}
          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg">
            <Filter className="w-5 h-5 text-gray-600" />
            <button
              onClick={() => setBookingType('all')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                bookingType === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              الكل ({stats.total})
            </button>
            <button
              onClick={() => setBookingType('internal')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                bookingType === 'internal'
                  ? 'bg-green-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              داخلية ({stats.internal})
            </button>
            <button
              onClick={() => setBookingType('external')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                bookingType === 'external'
                  ? 'bg-purple-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              خارجية ({stats.external})
            </button>
          </div>

          {/* Search */}
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="ابحث بالاسم، الهاتف، المقعد، أو المسار..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pr-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Date Filter */}
          <div>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Export Button */}
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download className="w-5 h-5" />
            تصدير CSV
          </button>
        </div>
      </div>

      {/* Reservations Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            <p className="text-gray-500 mt-2">جاري تحميل البيانات...</p>
          </div>
        ) : filteredReservations.length === 0 ? (
          <div className="text-center py-12">
            <Bus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-xl text-gray-600 font-medium">لا توجد حجوزات</p>
            <p className="text-sm text-gray-500 mt-2">لا توجد حجوزات مطابقة للبحث</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">#</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">العميل</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">رقم المقعد</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">نوع الحجز</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">الشركة</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">الرحلة</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">التاريخ</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">من</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">إلى</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">الحافلة</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">السعر</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">التكلفة</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">الربح</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-gray-700">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredReservations.map((reservation: any, index: number) => {
                  const profit = (reservation.pricePerSeat || 0) - (reservation.costPrice || 0);
                  return (
                    <tr key={reservation.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-900">{index + 1}</td>
                      <td className="px-6 py-4">
                        {reservation.customerName ? (
                          <div>
                            <p className="font-bold text-gray-900">{reservation.customerName}</p>
                            {reservation.customerPhone && (
                              <p className="text-sm text-gray-500">{reservation.customerPhone}</p>
                            )}
                            {reservation.isB2B && reservation.companyName && (
                              <p className="text-xs text-purple-600 mt-1">
                                <Building2 className="w-3 h-3 inline mr-1" />
                                {reservation.companyName}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="text-gray-400">
                            {reservation.isB2B && reservation.companyName ? (
                              <>
                                <p className="text-sm font-medium text-purple-600">
                                  <Building2 className="w-4 h-4 inline mr-1" />
                                  حجز شركة: {reservation.companyName}
                                </p>
                                {reservation.passengers && Array.isArray(reservation.passengers) && reservation.passengers.length > 0 && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    {reservation.passengers.length} مسافر
                                  </p>
                                )}
                              </>
                            ) : reservation.partnerName ? (
                              <p className="text-sm font-medium text-orange-600">
                                <Building2 className="w-4 h-4 inline mr-1" />
                                شركة نقل خارجية: {reservation.partnerName}
                              </p>
                            ) : (
                              <p className="text-sm">-</p>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-lg font-bold">
                          <Ticket className="w-4 h-4" />
                          {reservation.seatNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg font-bold text-sm ${
                          reservation.isInternal
                            ? 'bg-green-100 text-green-700'
                            : 'bg-purple-100 text-purple-700'
                        }`}>
                          {reservation.isInternal ? (
                            <>
                              <Bus className="w-4 h-4" />
                              داخلي
                            </>
                          ) : (
                            <>
                              <Building2 className="w-4 h-4" />
                              خارجي
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {reservation.companyName ? (
                          <div>
                            <p className="font-medium text-purple-600">{reservation.companyName}</p>
                            <p className="text-xs text-gray-500">(B2B)</p>
                          </div>
                        ) : reservation.partnerName ? (
                          <div>
                            <p className="font-medium text-orange-600">{reservation.partnerName}</p>
                            <p className="text-xs text-gray-500">(شركة نقل)</p>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-blue-600" />
                          <span className="font-bold text-gray-900">
                            {reservation.routeFrom} → {reservation.routeTo}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-green-600" />
                          <span className="text-sm text-gray-900">{reservation.tripDate}</span>
                        </div>
                        {reservation.departureTime && (
                          <div className="flex items-center gap-2 mt-1">
                            <Clock className="w-3 h-3 text-gray-500" />
                            <span className="text-xs text-gray-500">{reservation.departureTime}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{reservation.routeFrom}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{reservation.routeTo}</td>
                      <td className="px-6 py-4">
                        <div>
                          <p className="font-bold text-gray-900">{reservation.busName}</p>
                          <p className="text-xs text-gray-500">{reservation.busCode}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-green-600">
                          {reservation.pricePerSeat?.toLocaleString()} ج.م
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {reservation.costPrice > 0 ? (
                          <span className="font-bold text-red-600">
                            {reservation.costPrice.toLocaleString()} ج.م
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {profit > 0 ? (
                          <span className="font-bold text-blue-600">
                            {profit.toLocaleString()} ج.م
                          </span>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {reservation.pricePerSeat > 0 && (
                          <div className="flex items-center gap-2">
                            <DepartmentTransferButton
                              {...extractBusBookingTransferData(reservation)}
                              size="sm"
                              disabled={pendingMap.has(reservation.id)}
                            />
                            <button
                              onClick={() => {
                                const amount = Number(reservation.pricePerSeat || 0);
                                if (amount <= 0) {
                                  toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
                                  return;
                                }
                                
                                const sourceType = reservation.isInternal ? 'bus_private' : 'bus_corporate';
                                const isPending = pendingMap.has(reservation.id);
                                
                                if (isPending) {
                                  toast('هذا الحجز في انتظار موافقة المحاسب', { icon: 'ℹ️' });
                                  return;
                                }

                                transferMutation.mutate({
                                  sourceType,
                                  sourceId: reservation.id,
                                  sourceCode: `SEAT-${reservation.seatNumber}-${reservation.id}`,
                                  customerName: reservation.customerName,
                                  amount,
                                  notes: `دفعة حجز مقعد ${reservation.seatNumber} - رحلة ${reservation.routeFrom} → ${reservation.routeTo}`,
                                  meta: {
                                    seatNumber: reservation.seatNumber,
                                    tripId: (reservation as any).trip?.id,
                                    tripDate: reservation.tripDate,
                                    routeFrom: reservation.routeFrom,
                                    routeTo: reservation.routeTo,
                                  },
                                });
                              }}
                              disabled={transferMutation.isPending || pendingMap.has(reservation.id)}
                              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                                pendingMap.has(reservation.id)
                                  ? 'bg-yellow-100 text-yellow-700 cursor-not-allowed'
                                  : 'bg-blue-600 text-white hover:bg-blue-700'
                              }`}
                              title={pendingMap.has(reservation.id) ? 'في انتظار موافقة المحاسب' : 'تحويل للمحاسب'}
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                              {pendingMap.has(reservation.id) ? 'قيد المراجعة' : 'تحويل للمحاسب'}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Transfers Tab */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <DepartmentTransfersTabs department="buses" showOutgoing={true} />
        </div>
      )}
    </div>
  );
};

