import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { extractB2BRoomTransferData } from '@/utils/departmentTransferHelpers';
import { Hotel, Receipt, ArrowRightLeft, Search, Calendar, Building2, User, DollarSign } from 'lucide-react';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';

/**
 * قائمة حجوزات الغرف B2B
 */
export function RoomBookingsList() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'we_sell' | 'we_buy'>('all');

  // Fetch bookings
  const { data: bookings, isLoading } = useQuery({
    queryKey: ['b2b-room-bookings', companyFilter, typeFilter],
    queryFn: async () => {
      const params: any = {};
      if (companyFilter) params.companyId = companyFilter;
      if (typeFilter !== 'all') params.bookingType = typeFilter;
      const response = await api.get('/b2b/room/bookings', { params });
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

  // Fetch pending transfers
  const { data: pendingTransfers } = usePendingTransfers('b2b_room');

  const pendingMap = useMemo(() => {
    const map = new Map<number, any>();
    pendingTransfers?.forEach((row: any) => {
      if (row.transfer.sourceId) {
        map.set(row.transfer.sourceId, row.transfer);
      }
    });
    return map;
  }, [pendingTransfers]);

  // Transfer mutation
  const transferMutation = useMutation({
    mutationFn: createAccountantTransfer,
    onSuccess: () => {
      toast.success('تم إرسال التحويل للمحاسب');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'b2b_room'] });
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل إرسال التحويل');
    },
  });

  const handleTransfer = (booking: any) => {
    if (pendingMap.has(booking.id)) {
      toast.error('يوجد تحويل قيد المراجعة لهذا الحجز');
      return;
    }

    if (booking.sellingPrice <= 0) {
      toast.error('لا يوجد مبلغ صالح للتحويل');
      return;
    }

    const typeLabels: any = {
      we_sell: 'نبيع للشركة',
      we_buy: 'نشتري من الشركة',
    };

    transferMutation.mutate({
      sourceType: 'b2b_room',
      sourceId: booking.id,
      sourceCode: booking.receiptNumber || `B2B-ROOM-${booking.id}`,
      customerName: booking.customerName,
      amount: booking.sellingPrice,
      notes: `حجز غرف B2B - ${typeLabels[booking.bookingType] || booking.bookingType} - ${booking.hotelName || ''} - ${booking.company?.name || ''}`,
      meta: {
        bookingType: booking.bookingType,
        companyId: booking.companyId,
        companyName: booking.company?.name,
        hotelName: booking.hotelName,
        roomType: booking.roomType,
        boardType: booking.boardType,
        travelDate: booking.travelDate,
        nights: booking.nights,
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
        b.hotelName?.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }, [bookings, search]);

  const getTypeLabel = (type: string) => {
    const labels: any = {
      we_sell: 'نبيع للشركة',
      we_buy: 'نشتري من الشركة',
    };
    return labels[type] || type;
  };

  const getTypeColor = (type: string) => {
    return type === 'we_sell' ? 'green' : 'blue';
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
          <Receipt className="w-6 h-6" />
          قائمة حجوزات الغرف B2B
        </h2>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div>
            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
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
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
            >
              <option value="all">جميع الأنواع</option>
              <option value="we_sell">نبيع للشركة</option>
              <option value="we_buy">نشتري من الشركة</option>
            </select>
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
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">النوع</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الشركة</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">العميل</th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-600 uppercase">الفندق</th>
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
                    <Hotel className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                    <p>لا توجد حجوزات</p>
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking: any) => (
                  <tr key={booking.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-orange-600" />
                        <span className="font-mono font-bold text-orange-600">
                          {booking.receiptNumber || '-'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 bg-${getTypeColor(booking.bookingType)}-100 text-${getTypeColor(booking.bookingType)}-700 rounded-lg text-xs font-bold`}>
                        {getTypeLabel(booking.bookingType)}
                      </span>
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
                        <p className="font-bold text-gray-900">{booking.hotelName || '-'}</p>
                        {booking.roomType && booking.boardType && (
                          <p className="text-xs text-gray-500 mt-1">
                            {booking.roomType} - {booking.boardType}
                          </p>
                        )}
                        {booking.travelDate && (
                          <div className="flex items-center gap-2 text-gray-600 mt-1">
                            <Calendar className="w-3 h-3" />
                            <span>{booking.travelDate} ({booking.nights || 1} ليلة)</span>
                          </div>
                        )}
                        {(booking.adults > 0 || booking.children > 0) && (
                          <p className="text-xs text-gray-500 mt-1">
                            {booking.adults || 0} بالغ + {booking.children || 0} طفل
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="font-bold text-green-600">{booking.sellingPrice?.toLocaleString() || 0} ج.م</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="font-bold text-blue-600">{booking.paidAmount?.toLocaleString() || 0} ج.م</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className={`font-bold ${booking.remainingAmount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {booking.remainingAmount?.toLocaleString() || booking.sellingPrice?.toLocaleString() || 0} ج.م
                      </p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {booking.sellingPrice > 0 && (
                        <div className="flex items-center justify-center gap-2">
                          <DepartmentTransferButton
                            {...extractB2BRoomTransferData(booking)}
                            size="sm"
                            disabled={pendingMap.has(booking.id)}
                          />
                          <button
                            onClick={() => handleTransfer(booking)}
                            disabled={pendingMap.has(booking.id) || transferMutation.isPending}
                            className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-all ${
                              pendingMap.has(booking.id)
                                ? 'bg-red-100 text-red-600 cursor-not-allowed'
                                : 'bg-red-600 text-white hover:bg-red-700'
                            }`}
                          >
                            <ArrowRightLeft className="w-3 h-3" />
                            {pendingMap.has(booking.id) ? 'بانتظار المحاسب' : 'تحويل للمحاسب'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

