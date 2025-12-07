import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Check, DollarSign, FileText, X } from 'lucide-react';
import dayjs from 'dayjs';

export default function AirlineSettlementsSection() {
    const queryClient = useQueryClient();
    const [selectedAirline, setSelectedAirline] = useState<any>(null);
    const [amount, setAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('');
    const [settlementDate, setSettlementDate] = useState(dayjs().format('YYYY-MM-DD'));
    const [transactionCode, setTransactionCode] = useState('');
    const [notes, setNotes] = useState('');

    const { data: airlines, isLoading } = useQuery({
        queryKey: ['airlines-settlements'],
        queryFn: async () => {
            const res = await api.get('/flights/airlines');
            return res.data.data;
        }
    });

    const { data: treasuryMethods } = useQuery({
        queryKey: ['treasury-methods'],
        queryFn: async () => {
            const res = await api.get('/treasury/summary');
            return res.data.data.byMethod;
        }
    });

    const settlementMutation = useMutation({
        mutationFn: async (data: any) => {
            await api.post(`/flights/airlines/${data.airlineId}/transactions`, {
                transactionType: 'payment',
                credit: data.amount,
                debit: 0,
                description: data.description,
                transactionDate: data.settlementDate,
                transactionCode: data.transactionCode,
                notes: data.notes,
            });

            if (data.paymentMethodId) {
                await api.post('/treasury/transactions', {
                    paymentMethodId: data.paymentMethodId,
                    type: 'out',
                    amount: data.amount,
                    referenceType: 'airline_payment',
                    description: data.description,
                    transactionDate: data.settlementDate,
                });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['airlines-settlements'] });
            alert('تم تسجيل التسوية بنجاح ✅');
            setSelectedAirline(null);
            setAmount('');
            setPaymentMethod('');
            setTransactionCode('');
            setNotes('');
        },
        onError: (err: any) => {
            alert(`فشل تسجيل التسوية: ${err.message}`);
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedAirline || !amount) {
            alert('يرجى اختيار الشركة وإدخال المبلغ');
            return;
        }

        settlementMutation.mutate({
            airlineId: selectedAirline.id,
            amount: parseFloat(amount),
            paymentMethodId: paymentMethod ? parseInt(paymentMethod) : null,
            settlementDate,
            transactionCode: transactionCode || `PAY-${Date.now()}`,
            description: `دفعة تسوية لشركة ${selectedAirline.nameAr}`,
            notes,
        });
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <DollarSign className="w-7 h-7 text-blue-600" />
                    تسويات حسابات الشركات
                </h2>
                <p className="text-gray-500 mt-1">تسجيل دفعات والمدفوعات لشركات الطيران</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                        <FileText className="w-5 h-5" />
                        اختر الشركة
                    </h3>

                    {isLoading ? (
                        <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-[600px] overflow-y-auto">
                            {airlines?.map((airline: any) => {
                                const balance = airline.currentBalance || 0;
                                const isDebt = balance < 0;

                                return (
                                    <button
                                        key={airline.id}
                                        onClick={() => setSelectedAirline(airline)}
                                        className={`w-full text-right p-3 rounded-lg border transition-all ${selectedAirline?.id === airline.id
                                                ? 'border-blue-500 bg-blue-50'
                                                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                            }`}
                                    >
                                        <div className="font-bold text-gray-900">{airline.nameAr}</div>
                                        <div className="text-xs text-gray-500 mt-1">{airline.code}</div>
                                        <div className={`text-sm font-bold mt-2 ${isDebt ? 'text-red-600' : 'text-green-600'}`}>
                                            الرصيد: {Math.abs(balance).toLocaleString()} ج.م
                                            <span className="text-xs mr-1">{isDebt ? '(علينا)' : '(لنا)'}</span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    {!selectedAirline ? (
                        <div className="text-center py-16 text-gray-500">
                            <DollarSign className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                            <p className="text-lg">اختر شركة طيران لبدء التسوية</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h3 className="font-bold text-blue-900 text-lg">{selectedAirline.nameAr}</h3>
                                        <p className="text-blue-700 text-sm">{selectedAirline.nameEn}</p>
                                    </div>
                                    <button type="button" onClick={() => setSelectedAirline(null)} className="text-blue-600 hover:text-blue-800">
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                                <div className="mt-3 flex justify-between items-center">
                                    <span className="text-sm text-blue-700">الرصيد الحالي:</span>
                                    <span className={`text-xl font-bold ${selectedAirline.currentBalance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {Math.abs(selectedAirline.currentBalance || 0).toLocaleString()} ج.م
                                        <span className="text-sm mr-2">{selectedAirline.currentBalance < 0 ? '(علينا ندفع)' : '(لنا نستلم)'}</span>
                                    </span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">المبلغ <span className="text-red-500">*</span></label>
                                    <input type="number" step="0.01" required className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" placeholder="أدخل المبلغ" value={amount} onChange={(e) => setAmount(e.target.value)} />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">طريقة الدفع</label>
                                    <select className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                                        <option value="">بدون (لا تخصم من الخزينة)</option>
                                        {treasuryMethods?.map((method: any) => (
                                            <option key={method.id} value={method.id}>
                                                {method.name} ({method.currentBalance?.toLocaleString()} ج.م)
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">التاريخ</label>
                                    <input type="date" className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" value={settlementDate} onChange={(e) => setSettlementDate(e.target.value)} />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">كود المعاملة (اختياري)</label>
                                    <input type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" placeholder="مثال: INV-2025-001" value={transactionCode} onChange={(e) => setTransactionCode(e.target.value)} />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات (اختياري)</label>
                                <textarea rows={3} className="w-full px-4 py-2 border border-gray-300 rounded-lg outline-none focus:border-blue-500" placeholder="أي ملاحظات إضافية..." value={notes} onChange={(e) => setNotes(e.target.value)} />
                            </div>

                            <div className="flex gap-3">
                                <button type="submit" disabled={settlementMutation.isPending} className="flex-1 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-bold disabled:opacity-50 flex items-center justify-center gap-2">
                                    <Check className="w-5 h-5" />
                                    {settlementMutation.isPending ? 'جاري الحفظ...' : 'تسجيل التسوية'}
                                </button>
                                <button type="button" onClick={() => setSelectedAirline(null)} className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-bold">
                                    إلغاء
                                </button>
                            </div>

                            {amount && paymentMethod && (
                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                    <p className="text-sm text-yellow-800">
                                        ⚠️ سيتم خصم <span className="font-bold">{parseFloat(amount).toLocaleString()} ج.م</span> من الخزينة
                                    </p>
                                </div>
                            )}
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
