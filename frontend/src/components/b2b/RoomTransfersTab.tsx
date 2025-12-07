import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { ArrowRightLeft, Receipt, Building2, User, DollarSign, CheckCircle2, XCircle, Clock, Hotel } from 'lucide-react';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';

/**
 * تاب التحويلات للغرف B2B
 */
export function RoomTransfersTab() {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'returned'>('all');

  // Fetch transfers
  const { data: transfers, isLoading } = useQuery({
    queryKey: ['accountant-transfers', 'b2b_room', statusFilter],
    queryFn: async () => {
      const params: any = { sourceType: 'b2b_room' };
      if (statusFilter !== 'all') params.status = statusFilter;
      const response = await api.get('/accountant-transfers', { params });
      return response.data.data || [];
    },
  });

  // Fetch bookings
  const { data: bookings } = useQuery({
    queryKey: ['b2b-room-bookings'],
    queryFn: async () => {
      const response = await api.get('/b2b/room/bookings');
      return response.data.data || [];
    },
  });

  // Combine transfers with booking details
  const transfersWithDetails = useMemo(() => {
    if (!transfers || !bookings) return [];
    return transfers.map((row: any) => {
      const transfer = row.transfer || row;
      const booking = bookings.find((b: any) => b.id === transfer.sourceId);
      return {
        transfer,
        booking,
      };
    });
  }, [transfers, bookings]);

  const getTypeLabel = (type: string) => {
    const labels: any = {
      we_sell: 'نبيع للشركة',
      we_buy: 'نشتري من الشركة',
    };
    return labels[type] || type;
  };

  if (isLoading) {
    return (
      <div className="text-center py-20">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-50 to-orange-100 p-4 rounded-xl border border-orange-200">
        <h2 className="text-xl font-bold text-orange-900 flex items-center gap-2">
          <ArrowRightLeft className="w-6 h-6" />
          تحويلات الغرف B2B للمحاسب
        </h2>
      </div>

      {/* Status Filter */}
      <div className="bg-white p-4 rounded-xl border shadow-sm">
        <div className="flex gap-2">
          {[
            { value: 'all', label: 'الكل', color: 'gray' },
            { value: 'pending', label: 'قيد المراجعة', color: 'yellow' },
            { value: 'confirmed', label: 'معتمد', color: 'green' },
            { value: 'returned', label: 'مرفوض', color: 'red' },
          ].map((status) => (
            <button
              key={status.value}
              onClick={() => setStatusFilter(status.value as any)}
              className={`px-4 py-2 rounded-lg font-bold transition-all ${
                statusFilter === status.value
                  ? `bg-${status.color}-600 text-white`
                  : `bg-${status.color}-100 text-${status.color}-700 hover:bg-${status.color}-200`
              }`}
            >
              {status.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transfers Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">رقم الإيصال</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">النوع</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الشركة</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">العميل</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الفندق</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">المبلغ</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">سعر التكلفة</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الربح</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الحالة</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">التاريخ</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transfersWithDetails.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-gray-500">
                    <Hotel className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>لا توجد تحويلات</p>
                  </td>
                </tr>
              ) : (
                transfersWithDetails.map((item: any) => {
                  const transfer = item.transfer;
                  const booking = item.booking;
                  const costPrice = booking?.costPrice || 0;
                  const sellingPrice = booking?.sellingPrice || transfer.amount;
                  const profit = sellingPrice - costPrice;

                  return (
                    <tr key={transfer.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Receipt className="w-4 h-4 text-orange-600" />
                          <span className="font-mono font-bold text-orange-600">
                            {transfer.sourceCode || booking?.receiptNumber || '-'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 bg-${booking?.bookingType === 'we_sell' ? 'green' : 'blue'}-100 text-${booking?.bookingType === 'we_sell' ? 'green' : 'blue'}-700 rounded-lg text-xs font-bold`}>
                          {getTypeLabel(booking?.bookingType || transfer.meta?.bookingType || '')}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-gray-400" />
                          <span className="font-bold text-gray-900">
                            {transfer.meta?.companyName || booking?.company?.name || '-'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-400" />
                          <span className="font-bold text-gray-900">{transfer.customerName || booking?.customerName || '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <p className="font-bold text-gray-900">{booking?.hotelName || transfer.meta?.hotelName || '-'}</p>
                          {booking?.roomType && booking?.boardType && (
                            <p className="text-xs text-gray-500 mt-1">
                              {booking.roomType} - {booking.boardType}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="font-bold text-green-600">{transfer.amount?.toLocaleString() || 0} ج.م</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {costPrice > 0 ? (
                          <p className="font-bold text-purple-600">{costPrice.toLocaleString()} ج.م</p>
                        ) : (
                          <p className="text-sm text-gray-400">لم يتم تحديد</p>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {costPrice > 0 ? (
                          <p className={`font-bold ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                            {profit.toLocaleString()} ج.م
                          </p>
                        ) : (
                          <p className="text-sm text-gray-400">-</p>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {transfer.status === 'pending' && (
                          <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
                            <Clock className="w-3 h-3" />
                            قيد المراجعة
                          </span>
                        )}
                        {transfer.status === 'confirmed' && (
                          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
                            <CheckCircle2 className="w-3 h-3" />
                            معتمد
                          </span>
                        )}
                        {transfer.status === 'returned' && (
                          <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-xs font-bold flex items-center gap-1 w-fit">
                            <XCircle className="w-3 h-3" />
                            مرفوض
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {dayjs(transfer.createdAt).format('DD/MM/YYYY HH:mm')}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

