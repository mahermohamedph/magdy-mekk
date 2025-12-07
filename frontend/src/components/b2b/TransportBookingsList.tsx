import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { extractB2BTransportTransferData } from '@/utils/departmentTransferHelpers';
import { Bus, Receipt, ArrowRightLeft, Printer, Search, Calendar, Building2, User, DollarSign, Edit, CheckCircle2, Clock, Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { B2BTransportReceipt } from './B2BTransportReceipt';

/**
 * قائمة حجوزات النقل B2B
 * تعرض جميع الحجوزات مع رقم الإيصال وزر التحويل للمحاسب
 */
export function TransportBookingsList() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedBookingForReceipt, setSelectedBookingForReceipt] = useState<any>(null);

  // Fetch bookings
  const { data: bookings, isLoading } = useQuery({
    queryKey: ['b2b-transport-bookings', companyFilter],
    queryFn: async () => {
      const params: any = {};
      if (companyFilter) params.companyId = companyFilter;
      const response = await api.get('/b2b/transport/bookings', { params });
      return response.data.data || [];
    },
  });

  // Fetch companies for filter
  const { data: companies } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const response = await api.get('/companies');
      return response.data.data || [];
    },
  });

  // Fetch all transfers (pending and confirmed) for this source type
  const { data: allTransfers } = useQuery({
    queryKey: ['accountant-transfers', 'b2b_transport', 'all'],
    queryFn: async () => {
      const response = await api.get('/accountant-transfers', {
        params: { sourceType: 'b2b_transport' },
      });
      return response.data.data || [];
    },
  });

  // Create maps for pending and confirmed transfers
  const transferMap = useMemo(() => {
    const map = new Map<number, any>();
    allTransfers?.forEach((row: any) => {
      const transfer = row.transfer || row;
      if (transfer.sourceId) {
        map.set(transfer.sourceId, transfer);
      }
    });
    return map;
  }, [allTransfers]);

  // Transfer mutation
  const transferMutation = useMutation({
    mutationFn: createAccountantTransfer,
    onSuccess: () => {
      toast.success('تم إرسال التحويل للمحاسب');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'b2b_transport'] });
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'b2b_transport', 'all'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل إرسال التحويل');
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (bookingId: number) => {
      const response = await api.delete(`/b2b/transport/bookings/${bookingId}`);
      return response.data;
    },
    onSuccess: () => {
      toast.success('تم حذف الحجز بنجاح');
      queryClient.invalidateQueries({ queryKey: ['b2b-transport-bookings'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل حذف الحجز');
    },
  });

  const handleDelete = (booking: any) => {
    if (!booking.receiptNumber) {
      if (confirm('هل أنت متأكد من حذف هذا الحجز؟ (لا يحتوي على رقم إيصال)')) {
        deleteMutation.mutate(booking.id);
      }
    } else {
      toast.error('لا يمكن حذف الحجز لأنه يحتوي على رقم إيصال');
    }
  };

  const handleTransfer = (booking: any) => {
    const existingTransfer = transferMap.get(booking.id);
    
    if (existingTransfer) {
      if (existingTransfer.status === 'pending') {
        toast.error('يوجد تحويل قيد المراجعة لهذا الحجز');
        return;
      } else if (existingTransfer.status === 'confirmed') {
        toast.error('تم إكمال التحويل بالفعل');
        return;
      }
    }

    const amount = booking.sellingPrice * (booking.seatNumbers?.length || 1);
    if (amount <= 0) {
      toast.error('لا يوجد مبلغ صالح للتحويل');
      return;
    }

    transferMutation.mutate({
      sourceType: 'b2b_transport',
      sourceId: booking.id,
      sourceCode: booking.receiptNumber || `B2B-TRANS-${booking.id}`,
      customerName: booking.customerName,
      amount,
      notes: `حجز نقل B2B - ${booking.seatNumbers?.join(', ') || booking.seatNumber} - ${booking.trip?.routeFrom} → ${booking.trip?.routeTo}`,
      meta: {
        bookingType: 'transport',
        companyId: booking.companyId,
        companyName: booking.company?.name,
        busTripId: booking.busTripId,
        seatNumbers: booking.seatNumbers || [booking.seatNumber],
        sellingPrice: booking.sellingPrice,
      },
    });
  };

  // Filter bookings
  const filteredBookings = useMemo(() => {
    if (!bookings) return [];
    let filtered = bookings;

    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter((b: any) =>
        b.customerName?.toLowerCase().includes(searchLower) ||
        b.receiptNumber?.toLowerCase().includes(searchLower) ||
        b.company?.name?.toLowerCase().includes(searchLower) ||
        b.trip?.routeFrom?.toLowerCase().includes(searchLower) ||
        b.trip?.routeTo?.toLowerCase().includes(searchLower)
      );
    }

    if (dateFilter) {
      filtered = filtered.filter((b: any) => b.trip?.tripDate === dateFilter);
    }

    return filtered;
  }, [bookings, search, dateFilter]);

  if (isLoading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-blue-100 p-4 rounded-xl border border-blue-200">
        <h2 className="text-xl font-bold text-blue-900 flex items-center gap-2">
          <Receipt className="w-6 h-6" />
          قائمة حجوزات النقل B2B
        </h2>
        <p className="text-sm text-blue-700 mt-1">
          جميع حجوزات النقل للشركات مع أرقام الإيصالات
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث بالاسم، رقم الإيصال، الشركة..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">جميع الشركات</option>
              {companies?.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">رقم الإيصال</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الشركة</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">العميل</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الرحلة</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">المقاعد</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">سعر البيع</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">المدفوع</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">المتبقي</th>
                <th className="px-6 py-3 text-center text-xs font-bold text-gray-600 uppercase">إجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                    <Bus className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>لا توجد حجوزات</p>
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking: any) => {
                  const seatNumbers = booking.seatNumbers || [booking.seatNumber];
                  const totalAmount = booking.sellingPrice * seatNumbers.length;
                  
                  return (
                    <tr key={booking.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-blue-600" />
                          <span className="font-mono font-bold text-blue-600">
                            {booking.receiptNumber || '-'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-gray-400" />
                          <span className="font-bold text-gray-900">{booking.company?.name || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <p className="font-bold text-gray-900">{booking.customerName}</p>
                          {booking.customerPhone && (
                            <p className="text-sm text-gray-500">{booking.customerPhone}</p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <p className="font-bold text-gray-900">
                            {booking.trip?.routeFrom} → {booking.trip?.routeTo}
                          </p>
                          <div className="flex items-center gap-2 mt-1 text-gray-500">
                            <Calendar className="w-3 h-3" />
                            <span>{booking.trip?.tripDate}</span>
                          </div>
                          {booking.bus && (
                            <p className="text-xs text-gray-400 mt-1">
                              {booking.bus.name} ({booking.bus.busCode})
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-wrap gap-1">
                          {seatNumbers.map((seat: string) => (
                            <span
                              key={seat}
                              className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold"
                            >
                              {seat}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{seatNumbers.length} مقعد</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-right">
                          <p className="font-bold text-green-600">{totalAmount.toLocaleString()} ج.م</p>
                          <p className="text-xs text-gray-500">
                            {booking.sellingPrice.toLocaleString()} × {seatNumbers.length}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-bold text-blue-600">{booking.paidAmount?.toLocaleString() || 0} ج.م</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className={`font-bold ${booking.remainingAmount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {booking.remainingAmount?.toLocaleString() || totalAmount.toLocaleString()} ج.م
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <div className="flex justify-center gap-2 flex-wrap">
                          {/* Delete Button - Only show if no receipt number */}
                          {!booking.receiptNumber && (
                            <button
                              onClick={() => handleDelete(booking)}
                              disabled={deleteMutation.isPending}
                              className="px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                              title="حذف الحجز (لا يحتوي على رقم إيصال)"
                            >
                              <Trash2 className="w-3 h-3" />
                              {deleteMutation.isPending ? 'جاري...' : 'حذف'}
                            </button>
                          )}

                          {/* Print Receipt Button */}
                          {booking.receiptNumber && (
                            <button
                              onClick={() => setSelectedBookingForReceipt(booking)}
                              className="px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1 bg-blue-600 text-white hover:bg-blue-700"
                              title="طباعة الإيصال"
                            >
                              <Printer className="w-3 h-3" />
                              طباعة
                            </button>
                          )}
                          
                          {/* Transfer Button */}
                          {(() => {
                            const transfer = transferMap.get(booking.id);
                            const transferStatus = transfer?.status;
                            
                            if (transferStatus === 'confirmed') {
                              // التحويل مكتمل
                              return (
                                <span className="px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1 bg-green-100 text-green-700">
                                  <CheckCircle2 className="w-3 h-3" />
                                  مكتمل
                                </span>
                              );
                            } else if (transferStatus === 'pending') {
                              // التحويل قيد الانتظار
                              return (
                                <button
                                  disabled
                                  className="px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1 bg-yellow-100 text-yellow-700 cursor-not-allowed"
                                  title="بانتظار اعتماد المحاسب"
                                >
                                  <Clock className="w-3 h-3" />
                                  بانتظار المحاسب
                                </button>
                              );
                            } else if (transferStatus === 'returned') {
                              // التحويل تم إرجاعه
                              return (
                                <button
                                  onClick={() => handleTransfer(booking)}
                                  disabled={transferMutation.isPending}
                                  className="px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1 bg-orange-600 text-white hover:bg-orange-700"
                                  title="إعادة تحويل (تم إرجاعه سابقاً)"
                                >
                                  <ArrowRightLeft className="w-3 h-3" />
                                  إعادة تحويل
                                </button>
                              );
                            } else {
                              // لا يوجد تحويل - عرض زر التحويل العادي
                              return totalAmount > 0 ? (
                                <div className="flex items-center gap-2">
                                  <DepartmentTransferButton
                                    {...extractB2BTransportTransferData(booking)}
                                    size="sm"
                                  />
                                  <button
                                    onClick={() => handleTransfer(booking)}
                                    disabled={transferMutation.isPending}
                                    className="px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1 bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                                    title="تحويل للمحاسب"
                                  >
                                    <ArrowRightLeft className="w-3 h-3" />
                                    {transferMutation.isPending ? 'جاري...' : 'تحويل للمحاسب'}
                                  </button>
                                </div>
                              ) : null;
                            }
                          })()}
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

      {/* Summary */}
      {filteredBookings.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-xl border border-blue-200">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-sm text-gray-600">إجمالي الحجوزات</p>
              <p className="text-2xl font-bold text-gray-900">{filteredBookings.length}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">إجمالي المقاعد</p>
              <p className="text-2xl font-bold text-blue-600">
                {filteredBookings.reduce((sum: number, b: any) => sum + (b.seatNumbers?.length || 1), 0)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">إجمالي المبيعات</p>
              <p className="text-2xl font-bold text-green-600">
                {filteredBookings
                  .reduce(
                    (sum: number, b: any) =>
                      sum + b.sellingPrice * (b.seatNumbers?.length || 1),
                    0
                  )
                  .toLocaleString()}{' '}
                ج.م
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">إجمالي المدفوع</p>
              <p className="text-2xl font-bold text-purple-600">
                {filteredBookings
                  .reduce((sum: number, b: any) => sum + (b.paidAmount || 0), 0)
                  .toLocaleString()}{' '}
                ج.م
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Receipt Modal */}
      {selectedBookingForReceipt && (
        <B2BTransportReceipt
          booking={selectedBookingForReceipt}
          onClose={() => setSelectedBookingForReceipt(null)}
        />
      )}
    </div>
  );
}

