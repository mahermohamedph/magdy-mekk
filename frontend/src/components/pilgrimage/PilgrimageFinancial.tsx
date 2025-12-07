import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { DollarSign, TrendingUp, Building2, FileText, Plus, Eye } from 'lucide-react';
import dayjs from 'dayjs';

export default function PilgrimageFinancial() {
    const [activeSubTab, setActiveSubTab] = useState<'suppliers' | 'statements' | 'settlements' | 'reports'>('suppliers');

    return (
        <div className="space-y-6">
            {/* Sub Tabs */}
            <div className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex gap-3 overflow-x-auto">
                    <button
                        onClick={() => setActiveSubTab('suppliers')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'suppliers' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <Building2 className="w-4 h-4" />
                        الشركات المزودة
                    </button>
                    <button
                        onClick={() => setActiveSubTab('statements')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'statements' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <FileText className="w-4 h-4" />
                        كشوف الحسابات
                    </button>
                    <button
                        onClick={() => setActiveSubTab('settlements')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'settlements' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <DollarSign className="w-4 h-4" />
                        التسويات
                    </button>
                    <button
                        onClick={() => setActiveSubTab('reports')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeSubTab === 'reports' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <TrendingUp className="w-4 h-4" />
                        تقارير الأرباح
                    </button>
                </div>
            </div>

            {/* Content */}
            {activeSubTab === 'suppliers' && <SuppliersTab />}
            {activeSubTab === 'statements' && <StatementsTab />}
            {activeSubTab === 'settlements' && <SettlementsTab />}
            {activeSubTab === 'reports' && <ProfitReportsTab />}
        </div>
    );
}

// ============= SUPPLIERS TAB =============
function SuppliersTab() {
    const [showCreateModal, setShowCreateModal] = useState(false);

    const { data: suppliers, isLoading } = useQuery({
        queryKey: ['pilgrimage-suppliers-all'],
        queryFn: async () => {
            const res = await api.get('/suppliers');
            return res.data.data;
        }
    });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                            <Building2 className="w-7 h-7 text-red-600" />
                            الشركات المزودة
                        </h2>
                        <p className="text-gray-500 mt-1">إدارة شركات الحج والعمرة والتأشيرات</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        شركة جديدة
                    </button>
                </div>
            </div>

            {/* Suppliers Grid */}
            {isLoading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
                </div>
            ) : suppliers?.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">لا توجد شركات بعد</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {suppliers?.map((supplier: any) => {
                        const balance = supplier.currentBalance || 0;
                        const isDebt = balance < 0; // Negative = we owe them

                        return (
                            <div key={supplier.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all">
                                {/* Header */}
                                <div className={`p-4 rounded-t-xl ${isDebt ? 'bg-red-500' : 'bg-green-500'}`}>
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <h3 className="font-bold text-white text-lg">{supplier.name}</h3>
                                            <p className="text-white text-opacity-90 text-sm mt-1">{supplier.nameEn}</p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${supplier.isActive ? 'bg-white bg-opacity-20 text-white' : 'bg-gray-700 text-white'
                                            }`}>
                                            {supplier.isActive ? 'نشط' : 'غير نشط'}
                                        </span>
                                    </div>
                                </div>

                                {/* Body */}
                                <div className="p-4 space-y-3">
                                    {/* Type */}
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-600">النوع:</span>
                                        <span className="font-bold text-gray-900">
                                            {supplier.type === 'hajj' ? 'حج' :
                                                supplier.type === 'umrah' ? 'عمرة' :
                                                    supplier.type === 'both' ? 'حج وعمرة' : 'تأشيرات'}
                                        </span>
                                    </div>

                                    {/* Contact */}
                                    {supplier.phone && (
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-gray-600">الهاتف:</span>
                                            <span className="font-bold text-gray-900">{supplier.phone}</span>
                                        </div>
                                    )}

                                    {/* Financial Summary */}
                                    <div className="border-t pt-3 space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">مدين (لنا):</span>
                                            <span className="font-bold text-green-600">{supplier.totalDebit?.toLocaleString() || 0} ج.م</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-gray-600">دائن (علينا):</span>
                                            <span className="font-bold text-red-600">{supplier.totalCredit?.toLocaleString() || 0} ج.م</span>
                                        </div>
                                        <div className={`flex justify-between text-lg font-bold pt-2 border-t ${isDebt ? 'text-red-600' : 'text-green-600'
                                            }`}>
                                            <span>الرصيد:</span>
                                            <span>{Math.abs(balance).toLocaleString()} ج.م</span>
                                        </div>
                                        <p className="text-xs text-gray-500 text-center">
                                            {isDebt ? '(علينا ندفع)' : '(لنا نستلم)'}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {showCreateModal && (
                <CreateSupplierModal onClose={() => setShowCreateModal(false)} />
            )}
        </div>
    );
}

// ============= STATEMENTS TAB =============
function StatementsTab() {
    const [selectedSupplierId, setSelectedSupplierId] = useState<number | null>(null);

    const { data: suppliers } = useQuery({
        queryKey: ['suppliers-list'],
        queryFn: async () => {
            const res = await api.get('/suppliers');
            return res.data.data;
        }
    });

    const { data: statement, isLoading } = useQuery({
        queryKey: ['supplier-statement', selectedSupplierId],
        queryFn: async () => {
            if (!selectedSupplierId) return null;
            const res = await api.get(`/suppliers/${selectedSupplierId}/statement`);
            return res.data.data;
        },
        enabled: !!selectedSupplierId
    });

    return (
        <div className="space-y-6">
            {/* Header & Supplier Selection */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <FileText className="w-7 h-7 text-red-600" />
                    كشوف حسابات الشركات
                </h2>

                <select
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                    value={selectedSupplierId || ''}
                    onChange={(e) => setSelectedSupplierId(e.target.value ? parseInt(e.target.value) : null)}
                >
                    <option value="">-- اختر شركة --</option>
                    {suppliers?.map((s: any) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
            </div>

            {/* Statement Display */}
            {!selectedSupplierId ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">اختر شركة لعرض كشف الحساب</p>
                </div>
            ) : isLoading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm">
                    {/* Supplier Info */}
                    <div className="p-6 border-b bg-gradient-to-r from-red-50 to-orange-50">
                        <h3 className="text-xl font-bold text-gray-900">{statement?.supplier.name}</h3>
                        <div className="grid grid-cols-3 gap-4 mt-4">
                            <div>
                                <p className="text-sm text-gray-600">إجمالي المدين</p>
                                <p className="text-lg font-bold text-green-600">{statement?.supplier.totalDebit?.toLocaleString() || 0} ج.م</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">إجمالي الدائن</p>
                                <p className="text-lg font-bold text-red-600">{statement?.supplier.totalCredit?.toLocaleString() || 0} ج.م</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">الرصيد الحالي</p>
                                <p className={`text-lg font-bold ${statement?.supplier.currentBalance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                    {Math.abs(statement?.supplier.currentBalance || 0).toLocaleString()} ج.م
                                    <span className="text-xs mr-1">
                                        {statement?.supplier.currentBalance < 0 ? '(علينا)' : '(لنا)'}
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Transactions */}
                    <div className="p-6">
                        <h4 className="font-bold text-gray-800 mb-4">المعاملات</h4>
                        {statement?.transactions?.length === 0 ? (
                            <p className="text-gray-500 text-center py-8">لا توجد معاملات</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-2 text-right text-xs font-bold text-gray-500">التاريخ</th>
                                            <th className="px-4 py-2 text-right text-xs font-bold text-gray-500">النوع</th>
                                            <th className="px-4 py-2 text-right text-xs font-bold text-gray-500">الوصف</th>
                                            <th className="px-4 py-2 text-right text-xs font-bold text-gray-500">مدين</th>
                                            <th className="px-4 py-2 text-right text-xs font-bold text-gray-500">دائن</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {statement?.transactions?.map((trans: any) => (
                                            <tr key={trans.id} className="hover:bg-gray-50">
                                                <td className="px-4 py-3 text-sm">{dayjs(trans.transactionDate).format('DD/MM/YYYY')}</td>
                                                <td className="px-4 py-3 text-sm">
                                                    <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                                                        {trans.transactionType}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-sm text-gray-600">{trans.description}</td>
                                                <td className="px-4 py-3 text-sm font-bold text-green-600">
                                                    {trans.debit > 0 ? `${trans.debit.toLocaleString()} ج.م` : '-'}
                                                </td>
                                                <td className="px-4 py-3 text-sm font-bold text-red-600">
                                                    {trans.credit > 0 ? `${trans.credit.toLocaleString()} ج.م` : '-'}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// ============= SETTLEMENTS TAB =============
function SettlementsTab() {
    const queryClient = useQueryClient();
    const [selectedSupplierId, setSelectedSupplierId] = useState('');
    const [amount, setAmount] = useState('');
    const [paymentMethodId, setPaymentMethodId] = useState('');
    const [notes, setNotes] = useState('');

    const { data: suppliers } = useQuery({
        queryKey: ['suppliers-settlements'],
        queryFn: async () => {
            const res = await api.get('/suppliers');
            return res.data.data;
        }
    });

    const { data: paymentMethods } = useQuery({
        queryKey: ['payment-methods-settlements'],
        queryFn: async () => {
            const res = await api.get('/treasury/summary');
            return res.data.data.byMethod;
        }
    });

    const settlementMutation = useMutation({
        mutationFn: async (data: any) => {
            return api.post(`/suppliers/${data.supplierId}/transactions`, {
                transactionType: 'payment',
                credit: data.amount,
                debit: 0,
                description: data.description,
                transactionDate: new Date().toISOString(),
                notes: data.notes,
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            alert('تم تسجيل التسوية بنجاح');
            setSelectedSupplierId('');
            setAmount('');
            setPaymentMethodId('');
            setNotes('');
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const supplier = suppliers.find((s: any) => s.id === parseInt(selectedSupplierId));
        settlementMutation.mutate({
            supplierId: parseInt(selectedSupplierId),
            amount: parseFloat(amount),
            description: `دفعة تسوية - ${supplier?.name}`,
            notes,
        });
    };

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                    <DollarSign className="w-7 h-7 text-red-600" />
                    تسجيل تسوية مع شركة
                </h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">الشركة *</label>
                        <select
                            required
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                            value={selectedSupplierId}
                            onChange={(e) => setSelectedSupplierId(e.target.value)}
                        >
                            <option value="">اختر شركة...</option>
                            {suppliers?.map((s: any) => (
                                <option key={s.id} value={s.id}>
                                    {s.name} - رصيد: {Math.abs(s.currentBalance || 0).toLocaleString()} ج.م
                                    {s.currentBalance < 0 ? ' (علينا)' : ' (لنا)'}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">المبلغ *</label>
                            <input
                                type="number"
                                required
                                step="0.01"
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0.00"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">طريقة الدفع</label>
                            <select
                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                                value={paymentMethodId}
                                onChange={(e) => setPaymentMethodId(e.target.value)}
                            >
                                <option value="">لا تخصم من الخزينة</option>
                                {paymentMethods?.map((m: any) => (
                                    <option key={m.id} value={m.id}>{m.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات</label>
                        <textarea
                            rows={3}
                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={settlementMutation.isPending}
                        className="w-full bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold disabled:opacity-50"
                    >
                        {settlementMutation.isPending ? 'جاري التسجيل...' : '✅ تسجيل التسوية'}
                    </button>
                </form>
            </div>
        </div>
    );
}

// ============= PROFIT REPORTS TAB =============
function ProfitReportsTab() {
    const { data: bookings } = useQuery({
        queryKey: ['all-pilgrimage-bookings'],
        queryFn: async () => {
            const res = await api.get('/pilgrimage/bookings');
            return res.data.data;
        }
    });

    const { data: visaApps } = useQuery({
        queryKey: ['all-visa-applications'],
        queryFn: async () => {
            const res = await api.get('/visas/applications');
            return res.data.data;
        }
    });

    const totalRevenue = (bookings?.reduce((sum: number, b: any) => sum + (b.packagePrice || 0), 0) || 0) +
        (visaApps?.reduce((sum: number, v: any) => sum + (v.sellingPrice || 0), 0) || 0);

    const totalCost = (bookings?.reduce((sum: number, b: any) => {
        // Get supplier cost from group
        return sum;
    }, 0) || 0) + (visaApps?.reduce((sum: number, v: any) => sum + (v.supplierCost || 0), 0) || 0);

    const totalProfit = totalRevenue - totalCost;

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                    <TrendingUp className="w-7 h-7 text-red-600" />
                    تقرير الأرباح الإجمالي
                </h2>

                <div className="grid grid-cols-3 gap-6">
                    <div className="bg-blue-50 p-6 rounded-xl border-l-4 border-blue-500">
                        <p className="text-sm text-blue-600 font-bold mb-2">إجمالي الإيرادات</p>
                        <p className="text-3xl font-bold text-blue-900">{totalRevenue.toLocaleString()} ج.م</p>
                    </div>

                    <div className="bg-red-50 p-6 rounded-xl border-l-4 border-red-500">
                        <p className="text-sm text-red-600 font-bold mb-2">إجمالي التكاليف</p>
                        <p className="text-3xl font-bold text-red-900">{totalCost.toLocaleString()} ج.م</p>
                    </div>

                    <div className="bg-green-50 p-6 rounded-xl border-l-4 border-green-500">
                        <p className="text-sm text-green-600 font-bold mb-2">صافي الربح</p>
                        <p className="text-3xl font-bold text-green-900">{totalProfit.toLocaleString()} ج.م</p>
                    </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4">
                    <div className="bg-purple-50 p-4 rounded-lg">
                        <p className="text-sm text-purple-600">عدد حجوزات الحج/العمرة</p>
                        <p className="text-2xl font-bold text-purple-900">{bookings?.length || 0}</p>
                    </div>

                    <div className="bg-orange-50 p-4 rounded-lg">
                        <p className="text-sm text-orange-600">عدد طلبات التأشيرات</p>
                        <p className="text-2xl font-bold text-orange-900">{visaApps?.length || 0}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ============= CREATE SUPPLIER MODAL =============
function CreateSupplierModal({ onClose }: any) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({
        name: '',
        nameEn: '',
        type: 'hajj',
        phone: '',
        email: '',
        address: '',
        licenseNumber: '',
        notes: '',
    });

    const createMutation = useMutation({
        mutationFn: async (data: any) => api.post('/suppliers', data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['pilgrimage-suppliers-all'] });
            alert('تم إضافة الشركة بنجاح');
            onClose();
        }
    });

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full">
                <div className="bg-gradient-to-r from-red-600 to-red-700 p-6 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white">🏢 شركة مزودة جديدة</h2>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); createMutation.mutate(formData); }} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">الاسم بالعربي *</label>
                            <input
                                type="text"
                                required
                                className="w-full px-4 py-2 border rounded-lg"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">الاسم بالإنجليزي</label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border rounded-lg"
                                value={formData.nameEn}
                                onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">النوع *</label>
                            <select
                                required
                                className="w-full px-4 py-2 border rounded-lg"
                                value={formData.type}
                                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                            >
                                <option value="hajj">حج</option>
                                <option value="umrah">عمرة</option>
                                <option value="both">حج وعمرة</option>
                                <option value="visa">تأشيرات</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">الهاتف</label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border rounded-lg"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">البريد</label>
                            <input
                                type="email"
                                className="w-full px-4 py-2 border rounded-lg"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">رقم الترخيص</label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border rounded-lg"
                                value={formData.licenseNumber}
                                onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">العنوان</label>
                        <input
                            type="text"
                            className="w-full px-4 py-2 border rounded-lg"
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات</label>
                        <textarea
                            rows={2}
                            className="w-full px-4 py-2 border rounded-lg"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        />
                    </div>

                    <div className="flex gap-3">
                        <button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 text-white px-6 py-3 rounded-lg font-bold">
                            ✅ إضافة الشركة
                        </button>
                        <button type="button" onClick={onClose} className="px-6 py-3 border rounded-lg">
                            إلغاء
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
