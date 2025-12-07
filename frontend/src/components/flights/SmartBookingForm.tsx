import React, { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Plane, User, CreditCard } from 'lucide-react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';

interface SmartBookingFormProps {
    onSuccess: () => void;
}

export default function SmartBookingForm({ onSuccess }: SmartBookingFormProps) {
    const queryClient = useQueryClient();
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Form State
    const [formData, setFormData] = useState({
        // Customer
        customerId: '',
        customerName: '',
        customerPhone: '',

        // Flight & Partner
        airlineId: '', // This is the Partner ID
        flightNumber: '',
        route: '',
        departureDate: dayjs().format('YYYY-MM-DD'),

        // Pricing (Sales View)
        totalPassengers: 1,
        sellingPrice: 0, // Per ticket
        totalAmount: 0,
        paidAmount: 0,
        paymentMethodId: '', // ID of the selected treasury/bank

        // Notes
        notes: ''
    });

    // Fetch Airlines (Partners)
    const { data: airlines } = useQuery({
        queryKey: ['airlines'],
        queryFn: async () => {
            const res = await api.get('/flights/airlines');
            return res.data.data;
        }
    });

    // Fetch Treasury Methods (Safes/Banks)
    const { data: treasuryMethods } = useQuery({
        queryKey: ['treasury-methods'],
        queryFn: async () => {
            const res = await api.get('/treasury/summary');
            return res.data.data.byMethod;
        }
    });

    const calculateTotal = (price: number, passengers: number) => {
        return price * passengers;
    };

    // Validation function
    const validateForm = (): boolean => {
        const newErrors: Record<string, string> = {};

        // Customer validation
        if (!formData.customerName.trim()) {
            newErrors.customerName = 'اسم العميل مطلوب';
        } else if (formData.customerName.trim().length < 3) {
            newErrors.customerName = 'اسم العميل يجب أن يكون 3 أحرف على الأقل';
        }

        if (!formData.customerPhone.trim()) {
            newErrors.customerPhone = 'رقم الهاتف مطلوب';
        } else if (!/^01[0-2,5]\d{8}$/.test(formData.customerPhone.trim())) {
            newErrors.customerPhone = 'رقم هاتف مصري غير صحيح (يجب أن يبدأ بـ 01)';
        }

        // Flight validation
        if (!formData.airlineId) {
            newErrors.airlineId = 'يرجى اختيار الشركة/الشريك';
        }

        if (!formData.route.trim()) {
            newErrors.route = 'خط السير مطلوب';
        }

        if (!formData.departureDate) {
            newErrors.departureDate = 'تاريخ السفر مطلوب';
        } else {
            const tripDate = new Date(formData.departureDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (tripDate < today) {
                newErrors.departureDate = 'تاريخ السفر يجب أن يكون في المستقبل';
            }
        }

        // Pricing validation
        if (formData.totalPassengers < 1) {
            newErrors.totalPassengers = 'يجب أن يكون عدد الركاب 1 على الأقل';
        } else if (formData.totalPassengers > 50) {
            newErrors.totalPassengers = 'عدد الركاب كبير جداً';
        }

        if (formData.sellingPrice < 0) {
            newErrors.sellingPrice = 'السعر لا يمكن أن يكون سالباً';
        }

        if (formData.paidAmount < 0) {
            newErrors.paidAmount = 'المبلغ المدفوع لا يمكن أن يكون سالباً';
        }

        if (formData.paidAmount > formData.totalAmount) {
            newErrors.paidAmount = 'المبلغ المدفوع لا يمكن أن يكون أكبر من الإجمالي';
        }

        if (formData.paidAmount > 0 && !formData.paymentMethodId) {
            newErrors.paymentMethodId = 'يرجى اختيار طريقة الدفع (الخزينة/البنك) للمبلغ المدفوع';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    // Mutation for creating booking
    const createMutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.post('/flight-bookings', {
                ...data,
                supplierCost: 0,
                agentCommission: 0,
                status: 'pending_accounting',
            });
        },
        onSuccess: async (res) => {
            const bookingId = res.data.data?.id || res.data.id;
            const bookingData = res.data.data || res.data;
            const bookingCode = bookingData.bookingReference || `FLT-${bookingId}`;

            queryClient.invalidateQueries({ queryKey: ['flight-bookings'] });

            // ✅ إرسال تلقائي للمحاسب إذا كان هناك مبلغ مدفوع
            if (formData.paidAmount > 0 && bookingId) {
                try {
                    const { createAccountantTransfer } = await import('@/lib/accountantTransfer');
                    await createAccountantTransfer({
                        sourceType: 'flight_individual',
                        sourceId: bookingId,
                        sourceCode: bookingCode,
                        customerName: formData.customerName,
                        amount: formData.paidAmount,
                        suggestedPaymentMethodId: formData.paymentMethodId ? parseInt(formData.paymentMethodId) : undefined,
                        notes: `دفعة حجز طيران ${bookingCode}${formData.notes ? ' - ' + formData.notes : ''}`,
                        meta: {
                            route: formData.route,
                            departureDate: formData.departureDate,
                            airlineId: formData.airlineId,
                            totalPassengers: formData.totalPassengers,
                            totalAmount: formData.totalAmount,
                        },
                    });
                    toast.success('✅ تم إرسال المبلغ المدفوع للمحاسب للمراجعة');
                } catch (error: any) {
                    console.error('فشل إرسال التحويل للمحاسب:', error);
                    toast.error('تم حفظ الحجز لكن فشل إرسال المبلغ للمحاسب. يرجى إرساله يدوياً');
                }
            }

            toast.success('تم إنشاء الحجز بنجاح');
            onSuccess();
            // Reset form
            setFormData({
                customerId: '',
                customerName: '',
                customerPhone: '',
                airlineId: '',
                flightNumber: '',
                route: '',
                departureDate: dayjs().format('YYYY-MM-DD'),
                totalPassengers: 1,
                sellingPrice: 0,
                totalAmount: 0,
                paidAmount: 0,
                paymentMethodId: '',
                notes: ''
            });
            setErrors({});
        },
        onError: (error: any) => {
            const errorMessage = error.response?.data?.error || error.response?.data?.message || 'فشل إنشاء الحجز';
            toast.error(errorMessage);
        },
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            toast.error('يرجى تصحيح الأخطاء في النموذج');
            return;
        }

        createMutation.mutate(formData);
    };

    return (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                <Plane className="w-6 h-6 text-blue-600" />
                حجز طيران جديد
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Customer Section */}
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                    <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                        <User className="w-4 h-4" />
                        بيانات العميل
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">اسم العميل <span className="text-red-500">*</span></label>
                            <input
                                type="text"
                                required
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${errors.customerName ? 'border-red-500' : ''}`}
                                value={formData.customerName}
                                onChange={e => {
                                    setFormData({ ...formData, customerName: e.target.value });
                                    if (errors.customerName) setErrors({ ...errors, customerName: '' });
                                }}
                                placeholder="أدخل اسم العميل"
                            />
                            {errors.customerName && <p className="text-xs text-red-500 mt-1">{errors.customerName}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">رقم الهاتف <span className="text-red-500">*</span></label>
                            <input
                                type="tel"
                                required
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${errors.customerPhone ? 'border-red-500' : ''}`}
                                value={formData.customerPhone}
                                onChange={e => {
                                    setFormData({ ...formData, customerPhone: e.target.value });
                                    if (errors.customerPhone) setErrors({ ...errors, customerPhone: '' });
                                }}
                                placeholder="01xxxxxxxxx"
                            />
                            {errors.customerPhone && <p className="text-xs text-red-500 mt-1">{errors.customerPhone}</p>}
                        </div>
                    </div>
                </div>

                {/* Flight & Partner Section */}
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
                    <h3 className="text-sm font-bold text-blue-800 mb-3 flex items-center gap-2">
                        <Plane className="w-4 h-4" />
                        تفاصيل الرحلة والشريك
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">الشركة / الشريك <span className="text-red-500">*</span></label>
                            <select
                                required
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${errors.airlineId ? 'border-red-500' : ''}`}
                                value={formData.airlineId}
                                onChange={e => {
                                    setFormData({ ...formData, airlineId: e.target.value });
                                    if (errors.airlineId) setErrors({ ...errors, airlineId: '' });
                                }}
                            >
                                <option value="">اختر الشركة...</option>
                                {airlines?.map((airline: any) => (
                                    <option key={airline.id} value={airline.id}>
                                        {airline.nameAr} ({airline.code})
                                    </option>
                                ))}
                            </select>
                            {errors.airlineId && <p className="text-xs text-red-500 mt-1">{errors.airlineId}</p>}
                            <p className="text-[10px] text-gray-500 mt-1">الشركة التي سيتم توجيه الحجز لها</p>
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">خط السير <span className="text-red-500">*</span></label>
                            <input
                                type="text"
                                required
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${errors.route ? 'border-red-500' : ''}`}
                                value={formData.route}
                                onChange={e => {
                                    setFormData({ ...formData, route: e.target.value });
                                    if (errors.route) setErrors({ ...errors, route: '' });
                                }}
                                placeholder="مثال: القاهرة - دبي"
                            />
                            {errors.route && <p className="text-xs text-red-500 mt-1">{errors.route}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">تاريخ السفر <span className="text-red-500">*</span></label>
                            <input
                                type="date"
                                required
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none ${errors.departureDate ? 'border-red-500' : ''}`}
                                value={formData.departureDate}
                                onChange={e => {
                                    setFormData({ ...formData, departureDate: e.target.value });
                                    if (errors.departureDate) setErrors({ ...errors, departureDate: '' });
                                }}
                            />
                            {errors.departureDate && <p className="text-xs text-red-500 mt-1">{errors.departureDate}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">رقم الرحلة (اختياري)</label>
                            <input
                                type="text"
                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.flightNumber}
                                onChange={e => setFormData({ ...formData, flightNumber: e.target.value })}
                                placeholder="MS777"
                            />
                        </div>
                    </div>
                </div>

                {/* Pricing Section (Sales View) */}
                <div className="bg-green-50 p-4 rounded-lg border border-green-100">
                    <h3 className="text-sm font-bold text-green-800 mb-3 flex items-center gap-2">
                        <CreditCard className="w-4 h-4" />
                        التسعير والدفع (للعميل)
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">عدد الركاب <span className="text-red-500">*</span></label>
                            <input
                                type="number"
                                min="1"
                                max="50"
                                required
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none ${errors.totalPassengers ? 'border-red-500' : ''}`}
                                value={formData.totalPassengers}
                                onChange={e => {
                                    const count = parseInt(e.target.value) || 1;
                                    setFormData({
                                        ...formData,
                                        totalPassengers: count,
                                        totalAmount: calculateTotal(formData.sellingPrice, count)
                                    });
                                    if (errors.totalPassengers) setErrors({ ...errors, totalPassengers: '' });
                                }}
                            />
                            {errors.totalPassengers && <p className="text-xs text-red-500 mt-1">{errors.totalPassengers}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">سعر التذكرة للعميل <span className="text-red-500">*</span></label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                required
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none ${errors.sellingPrice ? 'border-red-500' : ''}`}
                                value={formData.sellingPrice}
                                onChange={e => {
                                    const price = parseFloat(e.target.value) || 0;
                                    setFormData({
                                        ...formData,
                                        sellingPrice: price,
                                        totalAmount: calculateTotal(price, formData.totalPassengers)
                                    });
                                    if (errors.sellingPrice) setErrors({ ...errors, sellingPrice: '' });
                                }}
                            />
                            {errors.sellingPrice && <p className="text-xs text-red-500 mt-1">{errors.sellingPrice}</p>}
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">الإجمالي المطلوب</label>
                            <div className="w-full px-3 py-2 bg-white border border-green-200 rounded-lg font-bold text-green-700">
                                {formData.totalAmount.toLocaleString()} ج.م
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">المدفوع الآن</label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                max={formData.totalAmount}
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none ${errors.paidAmount ? 'border-red-500' : ''}`}
                                value={formData.paidAmount}
                                onChange={e => {
                                    const amount = parseFloat(e.target.value) || 0;
                                    setFormData({ ...formData, paidAmount: amount });
                                    if (errors.paidAmount) setErrors({ ...errors, paidAmount: '' });
                                }}
                            />
                            {errors.paidAmount && <p className="text-xs text-red-500 mt-1">{errors.paidAmount}</p>}
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">توجيه الدفعة إلى (الخزينة/الحساب)</label>
                            <select
                                className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none bg-yellow-50 ${errors.paymentMethodId ? 'border-red-500' : ''}`}
                                value={formData.paymentMethodId}
                                onChange={(e) => {
                                    setFormData({ ...formData, paymentMethodId: e.target.value });
                                    if (errors.paymentMethodId) setErrors({ ...errors, paymentMethodId: '' });
                                }}
                                disabled={formData.paidAmount <= 0}
                            >
                                <option value="">اختر الخزينة/البنك...</option>
                                {treasuryMethods?.map((method: any) => (
                                    <option key={method.id} value={method.id}>
                                        {method.name} (الرصيد: {method.balance?.toLocaleString()})
                                    </option>
                                ))}
                            </select>
                            {errors.paymentMethodId && <p className="text-xs text-red-500 mt-1">{errors.paymentMethodId}</p>}
                            <p className="text-[10px] text-gray-500 mt-1">حدد أين سيتم إيداع المبلغ المستلم (يظهر للمحاسب)</p>
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed text-white font-bold py-3 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                >
                    {createMutation.isPending ? (
                        <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            جاري الحفظ...
                        </>
                    ) : (
                        'تأكيد الحجز'
                    )}
                </button>
            </form>
        </div>
    );
}
