import { useState } from 'react';
import { X, Building2, DollarSign, Plus, FileText, Printer } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';

interface AirlineStatementModalProps {
    isOpen: boolean;
    onClose: () => void;
    airline: any;
}

export const AirlineStatementModal = ({ isOpen, onClose, airline }: AirlineStatementModalProps) => {
    const queryClient = useQueryClient();
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [showAddTransaction, setShowAddTransaction] = useState(false);

    const [transactionData, setTransactionData] = useState({
        transactionType: 'payment',
        amount: 0,
        paymentMethod: 'cash',
        referenceNumber: '',
        description: '',
        notes: '',
        isDebit: false,
    });

    // Fetch statement
    const { data: statementData, isLoading } = useQuery({
        queryKey: ['airline-statement', airline?.id, dateFrom, dateTo],
        queryFn: async () => {
            if (!airline) return null;
            const params = new URLSearchParams();
            if (dateFrom) params.append('from', dateFrom);
            if (dateTo) params.append('to', dateTo);

            const response = await api.get(`/flights/airlines/${airline.id}/statement?${params.toString()}`);
            return response.data.data;
        },
        enabled: !!airline,
    });

    // Fetch transactions
    const { data: transactionsData } = useQuery({
        queryKey: ['airline-transactions', airline?.id, dateFrom, dateTo],
        queryFn: async () => {
            if (!airline) return [];
            const params = new URLSearchParams();
            if (dateFrom) params.append('from', dateFrom);
            if (dateTo) params.append('to', dateTo);

            const response = await api.get(`/flights/airlines/${airline.id}/transactions?${params.toString()}`);
            return response.data.data;
        },
        enabled: !!airline,
    });

    // Add transaction mutation
    const addTransactionMutation = useMutation({
        mutationFn: async (data: any) => {
            const response = await api.post(`/flights/airlines/${airline.id}/transactions`, data);
            return response.data;
        },
        onSuccess: () => {
            toast.success('تم إضافة المعاملة بنجاح');
            queryClient.invalidateQueries({ queryKey: ['airline-statement'] });
            queryClient.invalidateQueries({ queryKey: ['airline-transactions'] });
            queryClient.invalidateQueries({ queryKey: ['airlines'] });
            setShowAddTransaction(false);
            setTransactionData({
                transactionType: 'payment',
                amount: 0,
                paymentMethod: 'cash',
                referenceNumber: '',
                description: '',
                notes: '',
                isDebit: false,
            });
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.error || 'حدث خطأ');
        },
    });

    const handleAddTransaction = (e: React.FormEvent) => {
        e.preventDefault();

        if (!transactionData.amount || transactionData.amount <= 0) {
            toast.error('يرجى إدخال مبلغ صحيح');
            return;
        }

        addTransactionMutation.mutate(transactionData);
    };

    const handlePrint = () => {
        window.print();
    };

    if (!isOpen || !airline) return null;

    const statement = statementData || {};
    const transactions = transactionsData || [];

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-lg print:hidden">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Building2 className="w-6 h-6" />
                            <div>
                                <h2 className="text-2xl font-bold">📊 كشف حساب شركة الطيران</h2>
                                <p className="text-blue-100 mt-1">{statement.airline?.nameAr} ({statement.airline?.code})</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={handlePrint}
                                className="flex items-center gap-2 bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-50 transition-colors"
                            >
                                <Printer className="w-5 h-5" />
                                طباعة
                            </button>
                            <button onClick={onClose} className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>
                    </div>
                </div>

                <div className="p-6">
                    {/* Filters */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 print:hidden">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">من تاريخ</label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">إلى تاريخ</label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div className="flex items-end">
                            <button
                                onClick={() => setShowAddTransaction(!showAddTransaction)}
                                className="w-full flex items-center justify-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                            >
                                <Plus className="w-5 h-5" />
                                إضافة معاملة
                            </button>
                        </div>
                    </div>

                    {/* Add Transaction Form */}
                    {showAddTransaction && (
                        <form onSubmit={handleAddTransaction} className="mb-6 p-4 border border-gray-200 rounded-lg print:hidden">
                            <h3 className="text-lg font-bold text-gray-900 mb-4">💳 إضافة معاملة جديدة</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">نوع المعاملة</label>
                                    <select
                                        value={transactionData.transactionType}
                                        onChange={(e) => setTransactionData({ ...transactionData, transactionType: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="payment">دفعة</option>
                                        <option value="settlement">تسوية</option>
                                        <option value="adjustment">تعديل</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">المبلغ (ج.م)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={transactionData.amount}
                                        onChange={(e) => setTransactionData({ ...transactionData, amount: parseFloat(e.target.value) })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">طريقة الدفع</label>
                                    <select
                                        value={transactionData.paymentMethod}
                                        onChange={(e) => setTransactionData({ ...transactionData, paymentMethod: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    >
                                        <option value="cash">نقدي</option>
                                        <option value="bank_transfer">تحويل بنكي</option>
                                        <option value="check">شيك</option>
                                        <option value="credit_card">بطاقة ائتمان</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">رقم المرجع</label>
                                    <input
                                        type="text"
                                        value={transactionData.referenceNumber}
                                        onChange={(e) => setTransactionData({ ...transactionData, referenceNumber: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>

                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-2">الوصف</label>
                                    <input
                                        type="text"
                                        value={transactionData.description}
                                        onChange={(e) => setTransactionData({ ...transactionData, description: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>

                                <div className="md:col-span-3">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={transactionData.isDebit}
                                            onChange={(e) => setTransactionData({ ...transactionData, isDebit: e.target.checked })}
                                            className="w-4 h-4 text-blue-600"
                                        />
                                        <span className="text-sm font-medium text-gray-700">
                                            مدين (علينا نقدر لهم) - إذا لم يتم التحديد سيكون دائن (لنا عندهم)
                                        </span>
                                    </label>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 mt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowAddTransaction(false)}
                                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                                >
                                    إلغاء
                                </button>
                                <button
                                    type="submit"
                                    disabled={addTransactionMutation.isPending}
                                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400"
                                >
                                    {addTransactionMutation.isPending ? 'جاري الإضافة...' : 'إضافة'}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="bg-red-50 rounded-lg p-4">
                            <p className="text-sm text-gray-600 mb-1">إجمالي المدين</p>
                            <p className="text-2xl font-bold text-red-600">{(statement.summary?.totalDebit || 0).toLocaleString()} ج.م</p>
                        </div>

                        <div className="bg-green-50 rounded-lg p-4">
                            <p className="text-sm text-gray-600 mb-1">إجمالي الدائن</p>
                            <p className="text-2xl font-bold text-green-600">{(statement.summary?.totalCredit || 0).toLocaleString()} ج.م</p>
                        </div>

                        <div className={`rounded-lg p-4 ${(statement.summary?.balance || 0) > 0 ? 'bg-green-50' :
                                (statement.summary?.balance || 0) < 0 ? 'bg-red-50' : 'bg-gray-50'
                            }`}>
                            <p className="text-sm text-gray-600 mb-1">الرصيد الجاري</p>
                            <p className={`text-2xl font-bold ${(statement.summary?.balance || 0) > 0 ? 'text-green-600' :
                                    (statement.summary?.balance || 0) < 0 ? 'text-red-600' : 'text-gray-600'
                                }`}>
                                {(statement.summary?.balance || 0).toLocaleString()} ج.م
                            </p>
                            <p className="text-xs text-gray-500 mt-1">{statement.summary?.balanceLabel || ''}</p>
                        </div>
                    </div>

                    {/* Transactions Table */}
                    {isLoading ? (
                        <div className="text-center py-12">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                            <p className="mt-4 text-gray-600">جاري التحميل...</p>
                        </div>
                    ) : transactions.length === 0 ? (
                        <div className="text-center py-12">
                            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                            <p className="text-gray-500">لا توجد معاملات</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الوصف</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المرجع</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">مدين</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">دائن</th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الرصيد</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {transactions.map((transaction: any) => (
                                        <tr key={transaction.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {dayjs(transaction.transactionDate).format('DD/MM/YYYY')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {transaction.transactionType}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-900">
                                                {transaction.description || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {transaction.referenceNumber || '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-600">
                                                {transaction.debit ? transaction.debit.toLocaleString() : '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                                                {transaction.credit ? transaction.credit.toLocaleString() : '-'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                                                {transaction.balance?.toLocaleString() || '-'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
