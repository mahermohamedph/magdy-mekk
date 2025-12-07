import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Lock, TrendingUp, AlertCircle, CheckCircle, FileText, Search, XCircle } from 'lucide-react';
import api from '@/lib/api';
import { AirlineStatementModal } from './AirlineStatementModal';
import { RefundBookingModal } from './RefundBookingModal';

export default function AccountingSection() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [selectedAirline, setSelectedAirline] = useState<any>(null);
    const [showStatement, setShowStatement] = useState(false);

    // Refund Modal State
    const [refundModalOpen, setRefundModalOpen] = useState(false);
    const [selectedBookingForRefund, setSelectedBookingForRefund] = useState<any>(null);

    // Filters
    const [pendingSearch, setPendingSearch] = useState('');
    const [airlineSearch, setAirlineSearch] = useState('');
    const [dateFilter, setDateFilter] = useState({ from: '', to: '' });

    const queryClient = useQueryClient();

    // Fetch Pending Bookings (Need Cost Entry)
    const { data: pendingBookings } = useQuery({
        queryKey: ['pending-bookings'],
        queryFn: async () => {
            const res = await api.get('/flight-bookings?status=pending_accounting');
            // Flatten the nested structure { booking, airline, flight } returned by Drizzle ORM
            // to a flat object for easier consumption by the UI components
            const flattened = res.data.data?.map((item: any) => ({
                ...item.booking,
                airlineName: item.airline?.nameAr || item.airline?.nameEn,
                flightNumber: item.flight?.flightNumber,
                // Ensure numeric values
                supplierCost: Number(item.booking.supplierCost || 0),
                totalAmount: Number(item.booking.totalAmount || 0),
                paidAmount: Number(item.booking.paidAmount || 0),
            })) || [];

            return flattened.filter((b: any) => !b.supplierCost || b.supplierCost === 0);
        },
        enabled: isAuthenticated
    });

    // Fetch Airlines with Balances
    const { data: airlines } = useQuery({
        queryKey: ['airlines-accounting'],
        queryFn: async () => {
            const res = await api.get('/flights/airlines');
            return res.data.data;
        },
        enabled: isAuthenticated
    });

    // Fetch Treasury Methods (Safes/Banks)
    const { data: treasuryMethods } = useQuery({
        queryKey: ['treasury-methods'],
        queryFn: async () => {
            const res = await api.get('/treasury/summary');
            return res.data.data.byMethod;
        },
        enabled: isAuthenticated
    });

    const updateCostMutation = useMutation({
        mutationFn: async (data: { id: number, cost: number, commission: number, isCommission: boolean }) => {
            return api.put(`/flight-bookings/${data.id}`, {
                supplierCost: data.cost,
                agentCommission: data.commission,
                isCommissionFromAirline: data.isCommission, // ✅ Send flag to backend
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['pending-bookings'] });
            queryClient.invalidateQueries({ queryKey: ['airlines-accounting'] });
            alert('تم تحديث التكلفة والأرصدة بنجاح ✅');
        }
    });

    // Cancel Booking Mutation with Refund
    const cancelBookingMutation = useMutation({
        mutationFn: async (data: {
            id: number;
            shouldRefund: boolean;
            refundAmount: number;
            refundMethodId: number | null;
            reason: string;
        }) => {
            return api.post(`/flight-bookings/cancel-with-refund/${data.id}`, data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['pending-bookings'] });
            setRefundModalOpen(false);
            setSelectedBookingForRefund(null);
            alert('تم إلغاء الحجز بنجاح');
        }
    });

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (password === '100200') {
            setIsAuthenticated(true);
        } else {
            alert('كلمة المرور غير صحيحة');
        }
    };

    // Filter Logic - Safer
    const filteredPendingBookings = pendingBookings?.filter((booking: any) => {
        const searchLower = pendingSearch.toLowerCase();
        const matchesSearch =
            (booking.customerName || '').toLowerCase().includes(searchLower) ||
            (booking.bookingReference || '').toLowerCase().includes(searchLower);

        const matchesDate =
            (!dateFilter.from || booking.bookingDate >= dateFilter.from) &&
            (!dateFilter.to || booking.bookingDate <= dateFilter.to);

        return matchesSearch && matchesDate;
    });

    const filteredAirlines = airlines?.filter((airline: any) =>
        (airline.nameAr || '').toLowerCase().includes(airlineSearch.toLowerCase()) ||
        (airline.nameEn || '').toLowerCase().includes(airlineSearch.toLowerCase()) ||
        (airline.code || '').toLowerCase().includes(airlineSearch.toLowerCase())
    );

    if (!isAuthenticated) {
        return (
            <div className="flex flex-col items-center justify-center h-[60vh] bg-gray-50 rounded-xl border border-gray-200 p-8">
                <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md w-full text-center">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Lock className="w-8 h-8 text-red-600" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-800 mb-2">منطقة محاسبة الطيران</h2>
                    <p className="text-gray-500 mb-6">هذه المنطقة مخصصة للمحاسبين فقط. يرجى إدخال كلمة المرور للمتابعة.</p>

                    <form onSubmit={handleLogin} className="space-y-4">
                        <input
                            type="password"
                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-red-500 outline-none text-center text-lg tracking-widest"
                            placeholder="••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoFocus
                        />
                        <button
                            type="submit"
                            className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-xl transition-colors"
                        >
                            دخول
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8">
            {/* Header Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm text-gray-500 mb-1">إجمالي المستحق للشركات</p>
                            <h3 className="text-2xl font-bold text-red-600">
                                {airlines?.reduce((sum: number, a: any) => sum + (a.totalCredit || 0) - (a.totalDebit || 0), 0).toLocaleString()} ج.م
                            </h3>
                            <p className="text-xs text-gray-400 mt-1">يتم التحديث بعد إدخال التكاليف</p>
                        </div>
                        <div className="p-3 bg-red-50 rounded-lg">
                            <TrendingUp className="w-6 h-6 text-red-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm text-gray-500 mb-1">حجوزات بانتظار التكلفة</p>
                            <h3 className="text-2xl font-bold text-orange-600">
                                {pendingBookings?.length || 0}
                            </h3>
                        </div>
                        <div className="p-3 bg-orange-50 rounded-lg">
                            <AlertCircle className="w-6 h-6 text-orange-600" />
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-sm text-gray-500 mb-1">عدد الشركات النشطة</p>
                            <h3 className="text-2xl font-bold text-blue-600">
                                {airlines?.length || 0}
                            </h3>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-lg">
                            <CheckCircle className="w-6 h-6 text-blue-600" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Pending Cost Entry Section */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 bg-orange-50 flex flex-col md:flex-row justify-between items-center gap-4">
                    <h3 className="text-lg font-bold text-orange-800 flex items-center gap-2">
                        <AlertCircle className="w-5 h-5" />
                        حجوزات تحتاج تحديد التكلفة (لإغلاق الحساب)
                    </h3>

                    {/* Filters Bar */}
                    <div className="flex gap-2 w-full md:w-auto">
                        <div className="relative flex-1 md:w-64">
                            <Search className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="بحث برقم الحجز أو اسم العميل..."
                                className="w-full pr-9 pl-4 py-2 text-sm border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                                value={pendingSearch}
                                onChange={(e) => setPendingSearch(e.target.value)}
                            />
                        </div>
                        <input
                            type="date"
                            className="px-3 py-2 text-sm border border-orange-200 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none"
                            value={dateFilter.from}
                            onChange={(e) => setDateFilter({ ...dateFilter, from: e.target.value })}
                        />
                    </div>
                </div>

                {filteredPendingBookings?.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50 text-gray-600 text-sm">
                                <tr>
                                    <th className="px-6 py-3 text-right">رقم الحجز</th>
                                    <th className="px-6 py-3 text-right">العميل</th>
                                    <th className="px-6 py-3 text-right">الماليات (للعميل)</th>
                                    <th className="px-6 py-3 text-right">تكلفة الشركة (أدخل هنا)</th>
                                    <th className="px-6 py-3 text-right">الإجراء</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filteredPendingBookings.map((booking: any) => (
                                    <CostEntryRow
                                        key={booking.id}
                                        booking={booking}
                                        onSave={(cost, commission, isCommission) => updateCostMutation.mutate({ id: booking.id, cost, commission, isCommission })}
                                        onCancel={() => {
                                            setSelectedBookingForRefund(booking);
                                            setRefundModalOpen(true);
                                        }}
                                        treasuryMethods={treasuryMethods}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="p-8 text-center text-gray-500">
                        لا توجد حجوزات معلقة تطابق البحث
                    </div>
                )}
            </div>

            {/* Airlines Balances List */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-center gap-4">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-blue-600" />
                        أرصدة شركات الطيران
                    </h3>

                    {/* Airline Search */}
                    <div className="relative w-full md:w-64">
                        <Search className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="بحث عن شركة..."
                            className="w-full pr-9 pl-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            value={airlineSearch}
                            onChange={(e) => setAirlineSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50 text-gray-600 text-sm">
                            <tr>
                                <th className="px-6 py-3 text-right">الشركة</th>
                                <th className="px-6 py-3 text-right">الكود</th>
                                <th className="px-6 py-3 text-right">إجمالي المستحق لهم (دائن)</th>
                                <th className="px-6 py-3 text-right">إجمالي المدفوع لهم (مدين)</th>
                                <th className="px-6 py-3 text-right">الرصيد الحالي</th>
                                <th className="px-6 py-3 text-right">الإجراء</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {filteredAirlines?.map((airline: any) => {
                                const balance = (airline.totalCredit || 0) - (airline.totalDebit || 0);
                                return (
                                    <tr key={airline.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 font-medium text-gray-900">{airline.nameAr}</td>
                                        <td className="px-6 py-4 text-gray-500">{airline.code}</td>
                                        <td className="px-6 py-4 text-red-600 font-medium">{(airline.totalCredit || 0).toLocaleString()}</td>
                                        <td className="px-6 py-4 text-green-600 font-medium">{(airline.totalDebit || 0).toLocaleString()}</td>
                                        <td className="px-6 py-4">
                                            <span className={`px-3 py-1 rounded-full text-sm font-bold ${balance > 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                                {balance > 0 ? `له ${balance.toLocaleString()}` : `عليه ${Math.abs(balance).toLocaleString()}`}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <button
                                                onClick={() => {
                                                    setSelectedAirline(airline);
                                                    setShowStatement(true);
                                                }}
                                                className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                                            >
                                                كشف حساب مفصل
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Statement Modal */}
            {selectedAirline && (
                <AirlineStatementModal
                    isOpen={showStatement}
                    onClose={() => {
                        setShowStatement(false);
                        setSelectedAirline(null);
                    }}
                    airline={selectedAirline}
                />
            )}

            {/* Refund Modal */}
            {selectedBookingForRefund && (
                <RefundBookingModal
                    isOpen={refundModalOpen}
                    onClose={() => {
                        setRefundModalOpen(false);
                        setSelectedBookingForRefund(null);
                    }}
                    booking={selectedBookingForRefund}
                    treasuryMethods={treasuryMethods || []}
                    onConfirm={(refundData) => {
                        cancelBookingMutation.mutate({
                            id: selectedBookingForRefund.id,
                            ...refundData
                        });
                    }}
                />
            )}
        </div>
    );
}

// Helper Component for Row Editing
function CostEntryRow({ booking, onSave, onCancel, treasuryMethods }: { booking: any, onSave: (cost: number, commission: number, isCommission: boolean) => void, onCancel: () => void, treasuryMethods: any[] }) {
    const [cost, setCost] = useState<number>(0);
    const [commission, setCommission] = useState<number>(0);
    const [transactionType, setTransactionType] = useState<'cost' | 'commission'>('cost');

    // Find payment method name
    const paymentMethodName = treasuryMethods?.find((m: any) => m.id === booking.paymentMethodId)?.name || 'غير محدد';

    return (
        <tr className="hover:bg-orange-50/50 transition-colors">
            <td className="px-6 py-4">
                <div className="font-mono text-sm font-bold text-gray-800">{booking.bookingReference || '-'}</div>
                <div className="text-xs text-gray-500">{booking.bookingDate || '-'}</div>
            </td>
            <td className="px-6 py-4">
                <div className="font-medium text-gray-900">{booking.customerName || 'عميل غير معروف'}</div>
                <div className="text-xs text-blue-600">{booking.airlineName || booking.airlineId || '-'}</div>
            </td>
            <td className="px-6 py-4">
                <div className="text-sm">
                    <span className="text-gray-500">البيع:</span> <span className="font-bold text-green-600">{(booking.totalAmount || 0).toLocaleString()}</span>
                </div>
                <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                    <span>مدفوع: {(booking.paidAmount || 0).toLocaleString()}</span>
                    <span className="bg-gray-100 px-1 rounded text-[10px]">{paymentMethodName}</span>
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                    <div className="flex flex-col gap-2">
                        {/* Transaction Type Selector */}
                        <div className="flex gap-3 mb-1">
                            <label className="flex items-center gap-1 text-xs cursor-pointer">
                                <input
                                    type="radio"
                                    name={`type-${booking.id}`}
                                    checked={transactionType === 'cost'}
                                    onChange={() => setTransactionType('cost')}
                                    className="text-orange-600"
                                />
                                <span className="text-gray-700">تكلفة (أدفع للشركة)</span>
                            </label>
                            <label className="flex items-center gap-1 text-xs cursor-pointer">
                                <input
                                    type="radio"
                                    name={`type-${booking.id}`}
                                    checked={transactionType === 'commission'}
                                    onChange={() => setTransactionType('commission')}
                                    className="text-green-600"
                                />
                                <span className="text-gray-700">عمولة (الشركة تدفع لي)</span>
                            </label>
                        </div>

                        <input
                            type="number"
                            className={`w-40 px-3 py-1.5 border rounded text-sm focus:ring-1 outline-none ${transactionType === 'cost'
                                ? 'border-orange-300 focus:ring-orange-500'
                                : 'border-green-300 focus:ring-green-500'
                                }`}
                            placeholder={transactionType === 'cost' ? 'تكلفة المورد' : 'عمولة من الشركة'}
                            value={cost || ''}
                            onChange={(e) => setCost(parseFloat(e.target.value))}
                        />
                        <input
                            type="number"
                            className="w-40 px-3 py-1.5 border border-gray-300 rounded text-sm focus:ring-1 focus:ring-blue-500 outline-none"
                            placeholder="عمولتنا (اختياري)"
                            value={commission || ''}
                            onChange={(e) => setCommission(parseFloat(e.target.value))}
                        />
                    </div>
                </div>
            </td>
            <td className="px-6 py-4">
                <div className="flex flex-col gap-2">
                    <button
                        onClick={() => onSave(cost, commission, transactionType === 'commission')}
                        disabled={!cost}
                        className={`${transactionType === 'cost'
                            ? 'bg-orange-600 hover:bg-orange-700'
                            : 'bg-green-600 hover:bg-green-700'
                            } text-white px-3 py-1.5 rounded text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed w-full`}
                    >
                        {transactionType === 'cost' ? '💸 تكلفة (أدفع)' : '💰 عمولة (أستلم)'}
                    </button>
                    <button
                        onClick={onCancel}
                        className="text-red-600 hover:bg-red-50 px-3 py-1.5 rounded text-sm font-medium w-full border border-red-200 flex items-center justify-center gap-1"
                    >
                        <XCircle className="w-4 h-4" />
                        إلغاء الحجز
                    </button>
                </div>
            </td>
        </tr>
    );
}
