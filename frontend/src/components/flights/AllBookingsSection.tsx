import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Eye, X, Phone, Mail, Plane, DollarSign, ArrowRightLeft } from 'lucide-react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { extractFlightBookingTransferData } from '@/utils/departmentTransferHelpers';

export default function AllBookingsSection() {
    const queryClient = useQueryClient();
    const [search, setSearch] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [status, setStatus] = useState('');
    const [airlineId, setAirlineId] = useState('');
    const [selectedBooking, setSelectedBooking] = useState<any>(null);
    const [showDetailsModal, setShowDetailsModal] = useState(false);

    // Fetch bookings
    const { data: bookings, isLoading } = useQuery({
        queryKey: ['all-bookings', search, dateFrom, dateTo, status, airlineId],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (search) params.append('search', search);
            if (dateFrom) params.append('from', dateFrom);
            if (dateTo) params.append('to', dateTo);
            if (status) params.append('status', status);
            if (airlineId) params.append('airlineId', airlineId);

            const res = await api.get(`/flight-bookings?${params.toString()}`);
            return res.data.data;
        }
    });

    // Fetch airlines for filter
    const { data: airlines } = useQuery({
        queryKey: ['airlines'],
        queryFn: async () => {
            const res = await api.get('/flights/airlines');
            return res.data.data;
        }
    });

    const { data: pendingIndividuals } = usePendingTransfers('flight_individual');
    const { data: pendingCorporate } = usePendingTransfers('flight_corporate');

    const pendingMap = useMemo(() => {
        const map = new Map<number, any>();
        pendingIndividuals?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
        pendingCorporate?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
        return map;
    }, [pendingIndividuals, pendingCorporate]);

    const transferMutation = useMutation({
        mutationFn: createAccountantTransfer,
        onSuccess: () => {
            toast.success('تم إرسال التحويل للمحاسب');
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'flight_individual'] });
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'flight_corporate'] });
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
        },
        onError: (error: any) => {
            const message = error?.response?.data?.error || 'فشل إرسال التحويل';
            toast.error(message);
        }
    });

    const handleTransfer = (booking: any) => {
        const amount = Number(booking.paidAmount || 0);
        if (amount <= 0) {
            toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
            return;
        }
        const sourceType = booking.bookingType === 'corporate' ? 'flight_corporate' : 'flight_individual';

        transferMutation.mutate({
            sourceType,
            sourceId: booking.id,
            sourceCode: booking.bookingReference,
            customerName: booking.customerName,
            amount,
            suggestedPaymentMethodId: booking.paymentMethodId || undefined,
            meta: {
                route: booking.manualRoute,
                departureDate: booking.manualDepartureDate,
                airlineId: booking.airlineId,
            },
        });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'confirmed': return 'bg-green-100 text-green-800';
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'pending_accounting': return 'bg-purple-100 text-purple-800';
            case 'cancelled': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getPaymentStatusColor = (status: string) => {
        switch (status) {
            case 'paid': return 'bg-green-100 text-green-800';
            case 'partial': return 'bg-orange-100 text-orange-800';
            case 'unpaid': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    return (
        <div className="space-y-6">
            {/* Filters */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
                <div className="flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">بحث</label>
                        <div className="relative">
                            <Search className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="رقم الحجز، اسم العميل..."
                                className="w-full pr-9 pl-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="w-[150px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">من تاريخ</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                        />
                    </div>

                    <div className="w-[150px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">إلى تاريخ</label>
                        <input
                            type="date"
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                        />
                    </div>

                    <div className="w-[180px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">شركة الطيران</label>
                        <select
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                            value={airlineId}
                            onChange={(e) => setAirlineId(e.target.value)}
                        >
                            <option value="">الكل</option>
                            {airlines?.map((airline: any) => (
                                <option key={airline.id} value={airline.id}>{airline.nameAr}</option>
                            ))}
                        </select>
                    </div>

                    <div className="w-[150px]">
                        <label className="block text-sm font-medium text-gray-700 mb-1">الحالة</label>
                        <select
                            className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-blue-500"
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                        >
                            <option value="">الكل</option>
                            <option value="confirmed">مؤكد</option>
                            <option value="pending">معلق</option>
                            <option value="pending_accounting">بانتظار المحاسب</option>
                            <option value="cancelled">ملغي</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">رقم الحجز</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">العميل</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">شركة الطيران</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الوجهة</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المبلغ</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المدفوع</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {isLoading ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-12 text-center">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                                    </td>
                                </tr>
                            ) : bookings?.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-12 text-center text-gray-500">
                                        لا توجد حجوزات مطابقة
                                    </td>
                                </tr>
                            ) : (
                                bookings?.map((item: any) => {
                                    const booking = item.booking || item; // Handle flat or nested structure
                                    const airline = item.airline || {};

                                    return (
                                        <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                                            <td className="px-6 py-4 whitespace-nowrap font-medium text-blue-600">
                                                {booking.bookingReference}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {dayjs(booking.bookingDate).format('YYYY-MM-DD')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">{booking.customerName}</div>
                                                <div className="text-xs text-gray-500">{booking.customerPhone}</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {airline.nameAr || booking.airlineId}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {booking.manualRoute || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                                                {booking.totalAmount?.toLocaleString()} ج.م
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 text-xs rounded-full ${getPaymentStatusColor(booking.paymentStatus)}`}>
                                                    {booking.paidAmount?.toLocaleString()} ج.م
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(booking.status)}`}>
                                                    {booking.status === 'confirmed' ? 'مؤكد' :
                                                        booking.status === 'pending' ? 'معلق' :
                                                            booking.status === 'pending_accounting' ? 'بانتظار المحاسب' :
                                                                booking.status === 'cancelled' ? 'ملغي' : booking.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                <div className="flex items-center gap-2">
                                                    <DepartmentTransferButton
                                                        {...extractFlightBookingTransferData(booking)}
                                                        size="sm"
                                                        disabled={pendingMap.has(booking.id)}
                                                    />
                                                    <button
                                                        onClick={() => handleTransfer(booking)}
                                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                                                            pendingMap.has(booking.id)
                                                                ? 'bg-red-100 text-red-600 cursor-not-allowed'
                                                                : 'bg-red-600 text-white hover:bg-red-500'
                                                        }`}
                                                        disabled={pendingMap.has(booking.id) || transferMutation.isPending}
                                                        title="إرسال للمحاسب"
                                                    >
                                                        <ArrowRightLeft className="w-3.5 h-3.5" />
                                                        {pendingMap.has(booking.id) ? 'بانتظار المحاسب' : 'تحويل للمحاسب'}
                                                    </button>
                                                    <button 
                                                        onClick={() => {
                                                            setSelectedBooking({ ...booking, airline });
                                                            setShowDetailsModal(true);
                                                        }}
                                                        className="text-blue-600 hover:text-blue-800 p-1"
                                                        title="عرض التفاصيل"
                                                    >
                                                        <Eye className="w-5 h-5" />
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

            {/* Booking Details Modal */}
            {showDetailsModal && selectedBooking && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                        <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-t-2xl flex justify-between items-center">
                            <div className="flex items-center gap-3">
                                <Plane className="w-7 h-7" />
                                <div>
                                    <h3 className="text-xl font-bold">{selectedBooking.bookingReference}</h3>
                                    <p className="text-blue-100 text-sm">{dayjs(selectedBooking.bookingDate).format('YYYY-MM-DD')}</p>
                                </div>
                            </div>
                            <button onClick={() => setShowDetailsModal(false)} className="p-2 hover:bg-white/20 rounded-lg">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Customer Info */}
                            <div className="bg-gray-50 rounded-xl p-4">
                                <h4 className="font-bold text-gray-900 mb-3">بيانات العميل</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-500">الاسم</p>
                                        <p className="font-bold">{selectedBooking.customerName}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">الهاتف</p>
                                        <p className="font-bold flex items-center gap-2">
                                            <Phone className="w-4 h-4 text-gray-400" />
                                            {selectedBooking.customerPhone || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">البريد</p>
                                        <p className="font-bold flex items-center gap-2">
                                            <Mail className="w-4 h-4 text-gray-400" />
                                            {selectedBooking.customerEmail || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">شركة الطيران</p>
                                        <p className="font-bold">{selectedBooking.airline?.nameAr || '-'}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Flight Info */}
                            <div className="bg-blue-50 rounded-xl p-4">
                                <h4 className="font-bold text-blue-900 mb-3">بيانات الرحلة</h4>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-blue-600">رقم الرحلة</p>
                                        <p className="font-bold">{selectedBooking.manualFlightNumber || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-blue-600">الوجهة</p>
                                        <p className="font-bold">{selectedBooking.manualRoute || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-blue-600">تاريخ السفر</p>
                                        <p className="font-bold">{selectedBooking.manualDepartureDate || '-'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-blue-600">عدد الركاب</p>
                                        <p className="font-bold">{selectedBooking.totalPassengers || 1}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Financial Info */}
                            <div className="bg-green-50 rounded-xl p-4">
                                <h4 className="font-bold text-green-900 mb-3 flex items-center gap-2">
                                    <DollarSign className="w-5 h-5" />
                                    المعلومات المالية
                                </h4>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="text-center p-3 bg-white rounded-lg">
                                        <p className="text-sm text-gray-500">إجمالي المبلغ</p>
                                        <p className="text-xl font-bold text-blue-600">{(selectedBooking.totalAmount || 0).toLocaleString()}</p>
                                        <p className="text-xs text-gray-400">ج.م</p>
                                    </div>
                                    <div className="text-center p-3 bg-white rounded-lg">
                                        <p className="text-sm text-gray-500">المدفوع</p>
                                        <p className="text-xl font-bold text-green-600">{(selectedBooking.paidAmount || 0).toLocaleString()}</p>
                                        <p className="text-xs text-gray-400">ج.م</p>
                                    </div>
                                    <div className="text-center p-3 bg-white rounded-lg">
                                        <p className="text-sm text-gray-500">المتبقي</p>
                                        <p className="text-xl font-bold text-red-600">{(selectedBooking.remainingAmount || 0).toLocaleString()}</p>
                                        <p className="text-xs text-gray-400">ج.م</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 mt-4">
                                    <div className="text-center p-3 bg-white rounded-lg">
                                        <p className="text-sm text-gray-500">تكلفة المورد</p>
                                        <p className="text-lg font-bold text-orange-600">{(selectedBooking.supplierCost || 0).toLocaleString()}</p>
                                    </div>
                                    <div className="text-center p-3 bg-white rounded-lg">
                                        <p className="text-sm text-gray-500">صافي الربح</p>
                                        <p className="text-lg font-bold text-green-600">{(selectedBooking.netProfit || 0).toLocaleString()}</p>
                                    </div>
                                </div>
                            </div>

                            {/* Status */}
                            <div className="flex justify-between items-center">
                                <div>
                                    <span className="text-sm text-gray-500 ml-2">حالة الحجز:</span>
                                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${getStatusColor(selectedBooking.status)}`}>
                                        {selectedBooking.status === 'confirmed' ? 'مؤكد' :
                                            selectedBooking.status === 'pending' ? 'معلق' :
                                                selectedBooking.status === 'pending_accounting' ? 'بانتظار المحاسب' :
                                                    selectedBooking.status === 'cancelled' ? 'ملغي' : selectedBooking.status}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-sm text-gray-500 ml-2">حالة الدفع:</span>
                                    <span className={`px-3 py-1 rounded-full text-sm font-bold ${getPaymentStatusColor(selectedBooking.paymentStatus)}`}>
                                        {selectedBooking.paymentStatus === 'paid' ? 'مدفوع' :
                                            selectedBooking.paymentStatus === 'partial' ? 'جزئي' : 'غير مدفوع'}
                                    </span>
                                </div>
                            </div>

                            {/* Notes */}
                            {selectedBooking.notes && (
                                <div className="bg-yellow-50 rounded-xl p-4">
                                    <h4 className="font-bold text-yellow-900 mb-2">ملاحظات</h4>
                                    <p className="text-sm text-yellow-800">{selectedBooking.notes}</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 border-t flex justify-end gap-3">
                            <button
                                onClick={() => setShowDetailsModal(false)}
                                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                                إغلاق
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
