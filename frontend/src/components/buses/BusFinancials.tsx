import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, Building2, DollarSign, FileText, TrendingUp, ArrowUpRight, ArrowDownLeft, Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';

export const BusFinancials = () => {
    const [activeTab, setActiveTab] = useState<'partners' | 'statements' | 'settlements' | 'reports'>('partners');

    return (
        <div className="space-y-6">
            {/* Sub Tabs */}
            <div className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex gap-3 overflow-x-auto">
                    <button
                        onClick={() => setActiveTab('partners')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'partners' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                    >
                        <Building2 className="w-4 h-4" />
                        الشركات
                    </button>
                    <button
                        onClick={() => setActiveTab('statements')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'statements' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                    >
                        <FileText className="w-4 h-4" />
                        كشوف الحسابات
                    </button>
                    <button
                        onClick={() => setActiveTab('settlements')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'settlements' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                    >
                        <DollarSign className="w-4 h-4" />
                        التسويات المالية
                    </button>
                    <button
                        onClick={() => setActiveTab('reports')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'reports' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'}`}
                    >
                        <TrendingUp className="w-4 h-4" />
                        تقارير الأرباح
                    </button>
                </div>
            </div>

            {/* Content */}
            {activeTab === 'partners' && <PartnersTab />}
            {activeTab === 'statements' && <StatementsTab />}
            {activeTab === 'settlements' && <SettlementsTab />}
            {activeTab === 'reports' && <ReportsTab />}
        </div>
    );
};

// ==========================================
// PARTNERS TAB
// ==========================================
function PartnersTab() {
    const queryClient = useQueryClient();
    const [showCreateModal, setShowCreateModal] = useState(false);

    const { data: partners, isLoading } = useQuery({
        queryKey: ['bus-partners'],
        queryFn: async () => {
            const res = await api.get('/bus-financials/partners');
            return res.data.data;
        }
    });

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-gray-800">شركات النقل الخارجية</h2>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2"
                >
                    <Plus className="w-5 h-5" />
                    إضافة شركة
                </button>
            </div>

            {isLoading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                </div>
            ) : partners?.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">لا توجد شركات مسجلة</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {partners?.map((partner: any) => (
                        <div key={partner.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h3 className="font-bold text-lg text-gray-900">{partner.name}</h3>
                                    <p className="text-sm text-gray-500">{partner.contactPerson}</p>
                                </div>
                                <span className={`px-2 py-1 rounded text-xs font-bold ${partner.currentBalance > 0 ? 'bg-red-100 text-red-700' : partner.currentBalance < 0 ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                                    {partner.currentBalance > 0 ? 'مدين (لنا)' : partner.currentBalance < 0 ? 'دائن (له)' : 'متزن'}
                                </span>
                            </div>

                            <div className="space-y-2 mb-4">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">رصيد حالي:</span>
                                    <span dir="ltr" className={`font-bold ${partner.currentBalance > 0 ? 'text-red-600' : partner.currentBalance < 0 ? 'text-green-600' : 'text-gray-900'}`}>
                                        {Math.abs(partner.currentBalance).toLocaleString()} ج.م
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">الهاتف:</span>
                                    <span className="font-mono">{partner.phone || '-'}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {showCreateModal && (
                <CreatePartnerModal
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['bus-partners'] });
                        setShowCreateModal(false);
                    }}
                />
            )}
        </div>
    );
}

function CreatePartnerModal({ onClose, onSuccess }: any) {
    const [formData, setFormData] = useState({
        name: '',
        contactPerson: '',
        phone: '',
        email: '',
        address: '',
        notes: '',
    });

    const createMutation = useMutation({
        mutationFn: async (data: any) => api.post('/bus-financials/partners', data),
        onSuccess: () => {
            toast.success('تم إضافة الشركة بنجاح');
            onSuccess();
        },
        onError: () => toast.error('فشل إضافة الشركة')
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createMutation.mutate(formData);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                <h3 className="text-xl font-bold mb-4">إضافة شركة نقل جديدة</h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">اسم الشركة *</label>
                        <input
                            type="text"
                            required
                            className="w-full px-3 py-2 border rounded-lg"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">الشخص المسؤول</label>
                        <input
                            type="text"
                            className="w-full px-3 py-2 border rounded-lg"
                            value={formData.contactPerson}
                            onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">رقم الهاتف</label>
                        <input
                            type="text"
                            className="w-full px-3 py-2 border rounded-lg"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">العنوان</label>
                        <input
                            type="text"
                            className="w-full px-3 py-2 border rounded-lg"
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        />
                    </div>
                    <div className="flex gap-3 pt-4">
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="flex-1 bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700"
                        >
                            {createMutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                        >
                            إلغاء
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ==========================================
// STATEMENTS TAB
// ==========================================
function StatementsTab() {
    const queryClient = useQueryClient();
    const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
    const [dateRange, setDateRange] = useState({
        startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
        endDate: dayjs().endOf('month').format('YYYY-MM-DD')
    });

    const { data: partners } = useQuery({
        queryKey: ['bus-partners'],
        queryFn: async () => {
            const res = await api.get('/bus-financials/partners');
            return res.data.data;
        }
    });

    const { data: statement, isLoading } = useQuery({
        queryKey: ['bus-partner-statement', selectedPartnerId, dateRange.startDate, dateRange.endDate],
        queryFn: async () => {
            const res = await api.get(`/bus-financials/partners/${selectedPartnerId}/statement`, {
                params: {
                    startDate: dateRange.startDate,
                    endDate: dateRange.endDate
                }
            });
            return res.data.data;
        },
        enabled: !!selectedPartnerId
    });

    const deleteMutation = useMutation({
        mutationFn: async (txId: number) => {
            return api.delete(`/bus-financials/partners/${selectedPartnerId}/transactions/${txId}`);
        },
        onSuccess: () => {
            toast.success('تم حذف المعاملة بنجاح');
            queryClient.invalidateQueries({ queryKey: ['bus-partner-statement'] });
            queryClient.invalidateQueries({ queryKey: ['bus-partners'] });
        },
        onError: () => toast.error('فشل حذف المعاملة')
    });

    const handleDelete = (txId: number) => {
        const password = window.prompt('أدخل كلمة المرور لحذف المعاملة:');
        if (password === '100200') {
            if (window.confirm('هل أنت متأكد من حذف هذه المعاملة؟ سيتم إعادة حساب الرصيد.')) {
                deleteMutation.mutate(txId);
            }
        } else if (password !== null) {
            toast.error('كلمة المرور غير صحيحة');
        }
    };

    return (
        <div className="space-y-6">
            <div className="bg-white p-4 rounded-xl shadow-sm space-y-4">
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">اختر الشركة لعرض كشف الحساب</label>
                    <select
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={selectedPartnerId}
                        onChange={(e) => setSelectedPartnerId(e.target.value)}
                    >
                        <option value="">اختر شركة...</option>
                        {partners?.map((p: any) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">من تاريخ</label>
                        <input
                            type="date"
                            value={dateRange.startDate}
                            onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">إلى تاريخ</label>
                        <input
                            type="date"
                            value={dateRange.endDate}
                            onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                    </div>
                </div>
            </div>

            {selectedPartnerId && isLoading ? (
                <div className="text-center p-8 bg-white rounded-xl shadow-sm">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                    <p className="mt-2 text-gray-500">جاري تحميل البيانات...</p>
                </div>
            ) : selectedPartnerId && statement && (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <div className="p-6 bg-gray-50 border-b flex justify-between items-center">
                        <div>
                            <h3 className="text-lg font-bold text-gray-900">كشف حساب: {statement.partner.name}</h3>
                            <p className="text-sm text-gray-500">الرصيد الحالي: <span dir="ltr" className="font-bold text-blue-600">{statement.partner.currentBalance?.toLocaleString()} ج.م</span></p>
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">التاريخ</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">البيان</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">تفاصيل الحجز</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">بواسطة</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">مدين (لنا)</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">دائن (علينا)</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">النوع</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {statement.transactions?.map((tx: any) => (
                                    <tr key={tx.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {dayjs(tx.transactionDate).format('DD/MM/YYYY HH:mm')}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-900">
                                            {tx.description || '-'}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-900">
                                            {tx.customerName ? (
                                                <div className="flex flex-col">
                                                    <span className="font-bold">{tx.customerName}</span>
                                                    <span className="text-xs text-gray-500">{tx.tripInfo}</span>
                                                    {tx.seatNumber && <span className="text-xs text-blue-600">مقعد: {tx.seatNumber}</span>}
                                                </div>
                                            ) : '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {tx.employeeName || '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-600">
                                            {tx.debit > 0 ? tx.debit.toLocaleString() : '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                                            {tx.credit > 0 ? tx.credit.toLocaleString() : '-'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2 py-1 text-xs rounded-full ${tx.transactionType.includes('payment') ? 'bg-blue-100 text-blue-800' :
                                                tx.transactionType.includes('booking') ? 'bg-purple-100 text-purple-800' :
                                                    'bg-gray-100 text-gray-800'
                                                }`}>
                                                {tx.transactionType === 'payment_out' ? 'دفع لهم' :
                                                    tx.transactionType === 'payment_in' ? 'قبض منهم' :
                                                        tx.transactionType === 'booking_out' ? 'حجز لديهم' :
                                                            tx.transactionType === 'booking_in' ? 'حجز لدينا' : 'تسوية'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            <button
                                                onClick={() => handleDelete(tx.id)}
                                                className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50 transition-colors"
                                                title="حذف المعاملة"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

// ==========================================
// SETTLEMENTS TAB
// ==========================================
function SettlementsTab() {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({
        partnerId: '',
        transactionType: 'payment_out',
        amount: 0,
        description: '',
        notes: '',
        transactionDate: dayjs().format('YYYY-MM-DD'),
    });

    const { data: partners } = useQuery({
        queryKey: ['bus-partners'],
        queryFn: async () => {
            const res = await api.get('/bus-financials/partners');
            return res.data.data;
        }
    });

    const createMutation = useMutation({
        mutationFn: async (data: any) => {
            return api.post(`/bus-financials/partners/${data.partnerId}/transactions`, data);
        },
        onSuccess: () => {
            toast.success('تم تسجيل المعاملة بنجاح');
            setFormData({ ...formData, amount: 0, description: '', notes: '' });
            queryClient.invalidateQueries({ queryKey: ['bus-partners'] });
            queryClient.invalidateQueries({ queryKey: ['bus-partner-statement'] });
        },
        onError: () => toast.error('فشل تسجيل المعاملة')
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createMutation.mutate(formData);
    };

    return (
        <div className="max-w-2xl mx-auto bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-800 mb-6">تسجيل معاملة مالية / تسوية</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">الشركة</label>
                    <select
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.partnerId}
                        onChange={(e) => setFormData({ ...formData, partnerId: e.target.value })}
                    >
                        <option value="">اختر شركة...</option>
                        {partners?.map((p: any) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">نوع المعاملة</label>
                    <div className="grid grid-cols-2 gap-4">
                        <button
                            type="button"
                            onClick={() => setFormData({ ...formData, transactionType: 'payment_out' })}
                            className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 ${formData.transactionType === 'payment_out' ? 'border-red-500 bg-red-50 text-red-700' : 'border-gray-200 hover:border-red-200'}`}
                        >
                            <ArrowUpRight className="w-6 h-6" />
                            <span className="font-bold">دفع للشركة (صرف)</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setFormData({ ...formData, transactionType: 'payment_in' })}
                            className={`p-4 rounded-lg border-2 flex flex-col items-center gap-2 ${formData.transactionType === 'payment_in' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 hover:border-green-200'}`}
                        >
                            <ArrowDownLeft className="w-6 h-6" />
                            <span className="font-bold">قبض من الشركة (تحصيل)</span>
                        </button>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">المبلغ</label>
                    <input
                        type="number"
                        required
                        min="0"
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.amount}
                        onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })}
                    />
                </div>

                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">التاريخ</label>
                    <input
                        type="date"
                        required
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.transactionDate}
                        onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })}
                    />
                </div>

                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">البيان (الوصف)</label>
                    <input
                        type="text"
                        required
                        placeholder="مثال: دفعة تحت الحساب، تسوية رحلة..."
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                </div>

                <button
                    type="submit"
                    disabled={createMutation.isPending || !formData.partnerId || formData.amount <= 0}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold disabled:opacity-50"
                >
                    {createMutation.isPending ? 'جاري التسجيل...' : 'تسجيل المعاملة'}
                </button>
            </form>
        </div>
    );
}

// ==========================================
// REPORTS TAB
// ==========================================
function ReportsTab() {
    const { data: report, isLoading } = useQuery({
        queryKey: ['bus-profit-report'],
        queryFn: async () => {
            const res = await api.get('/bus-financials/reports/profit');
            return res.data.data;
        }
    });

    return (
        <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-green-500">
                    <p className="text-gray-500 text-sm mb-1">إجمالي الإيرادات</p>
                    <p className="text-2xl font-bold text-green-600">{report?.summary.totalRevenue?.toLocaleString() || 0} ج.م</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-red-500">
                    <p className="text-gray-500 text-sm mb-1">إجمالي التكاليف (للموردين)</p>
                    <p className="text-2xl font-bold text-red-600">{report?.summary.totalCost?.toLocaleString() || 0} ج.م</p>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border-l-4 border-blue-500">
                    <p className="text-gray-500 text-sm mb-1">صافي الربح</p>
                    <p className="text-2xl font-bold text-blue-600">{report?.summary.totalProfit?.toLocaleString() || 0} ج.م</p>
                </div>
            </div>

            {/* Detailed Table */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                <div className="p-6 border-b">
                    <h3 className="text-lg font-bold text-gray-800">تفاصيل الحجوزات الخارجية</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">التاريخ</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الرحلة</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">العميل</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الشركة الموردة</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">سعر البيع</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">التكلفة</th>
                                <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الربح</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {report?.bookings?.map((booking: any) => (
                                <tr key={booking.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {booking.tripDate}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {booking.routeFrom} ➔ {booking.routeTo}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                        {booking.customerName}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-bold">
                                        {booking.partnerName}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                                        {booking.price?.toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-600">
                                        {booking.cost?.toLocaleString()}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-blue-600">
                                        {((booking.price || 0) - (booking.cost || 0)).toLocaleString()}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
