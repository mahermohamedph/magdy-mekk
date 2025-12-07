import React, { useState } from 'react';
import { X, AlertTriangle, DollarSign, TrendingDown } from 'lucide-react';

interface RefundBookingModalProps {
    isOpen: boolean;
    onClose: () => void;
    booking: any;
    treasuryMethods: any[];
    onConfirm: (refundData: {
        shouldRefund: boolean;
        refundAmount: number;
        refundMethodId: number | null;
        reason: string;
    }) => void;
}

export function RefundBookingModal({
    isOpen,
    onClose,
    booking,
    treasuryMethods,
    onConfirm
}: RefundBookingModalProps) {
    const [shouldRefund, setShouldRefund] = useState(false);
    const [refundAmount, setRefundAmount] = useState(booking.paidAmount || 0);
    const [refundMethodId, setRefundMethodId] = useState<number | null>(null);
    const [reason, setReason] = useState('');
    const [loading, setLoading] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (shouldRefund && !refundMethodId) {
            alert('يرجى اختيار الخزينة/البنك التي سيتم السحب منها');
            return;
        }

        if (shouldRefund && refundAmount > booking.paidAmount) {
            alert('مبلغ الاسترداد أكبر من المبلغ المدفوع!');
            return;
        }

        if (!reason.trim()) {
            alert('يرجى كتابة سبب الإلغاء');
            return;
        }

        setLoading(true);
        try {
            await onConfirm({
                shouldRefund,
                refundAmount: shouldRefund ? refundAmount : 0,
                refundMethodId: shouldRefund ? refundMethodId : null,
                reason: reason.trim()
            });
            onClose();
        } catch (error) {
            console.error('Refund confirmation error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="bg-red-600 text-white p-6 rounded-t-2xl flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <AlertTriangle className="w-6 h-6" />
                        <h2 className="text-xl font-bold">إلغاء الحجز واسترداد الأموال</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="hover:bg-red-700 p-2 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Booking Info */}
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <h3 className="text-sm font-bold text-gray-700 mb-3">معلومات الحجز</h3>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <span className="text-gray-500">رقم الحجز:</span>
                                <span className="font-mono font-bold mr-2">{booking.bookingReference || '-'}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">العميل:</span>
                                <span className="font-medium mr-2">{booking.customerName || '-'}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">إجمالي الحجز:</span>
                                <span className="font-bold text-green-600 mr-2">{(booking.totalAmount || 0).toLocaleString()} ج.م</span>
                            </div>
                            <div>
                                <span className="text-gray-500">المدفوع:</span>
                                <span className="font-bold text-blue-600 mr-2">{(booking.paidAmount || 0).toLocaleString()} ج.م</span>
                            </div>
                        </div>
                    </div>

                    {/* Refund Decision */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                            <input
                                type="checkbox"
                                id="shouldRefund"
                                checked={shouldRefund}
                                onChange={(e) => setShouldRefund(e.target.checked)}
                                className="w-5 h-5 rounded border-gray-300 text-red-600 focus:ring-2 focus:ring-red-500"
                            />
                            <label htmlFor="shouldRefund" className="flex-1 cursor-pointer">
                                <div className="font-bold text-gray-800">هل تريد رد الأموال للعميل؟</div>
                                <div className="text-xs text-gray-600 mt-1">
                                    إذا كنت ستقوم برد المبلغ المدفوع ({(booking.paidAmount || 0).toLocaleString()} ج.م)، حدد هذا الخيار واختر الخزينة
                                </div>
                            </label>
                        </div>

                        {/* Refund Details (if checked) */}
                        {shouldRefund && (
                            <div className="bg-red-50 p-4 rounded-lg border border-red-200 space-y-4 animate-in fade-in duration-300">
                                <div className="flex items-center gap-2 text-red-800 font-bold">
                                    <TrendingDown className="w-5 h-5" />
                                    <span>تفاصيل رد الأموال</span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            المبلغ المسترد <span className="text-red-600">*</span>
                                        </label>
                                        <div className="relative">
                                            <DollarSign className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
                                            <input
                                                type="number"
                                                min="0"
                                                max={booking.paidAmount}
                                                step="0.01"
                                                required
                                                className="w-full pr-9 pl-3 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                                                value={refundAmount}
                                                onChange={(e) => setRefundAmount(parseFloat(e.target.value) || 0)}
                                                placeholder="0.00"
                                            />
                                        </div>
                                        <p className="text-[10px] text-gray-500 mt-1">
                                            الحد الأقصى: {(booking.paidAmount || 0).toLocaleString()} ج.م
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-medium text-gray-700 mb-1">
                                            السحب من (الخزينة/البنك) <span className="text-red-600">*</span>
                                        </label>
                                        <select
                                            required
                                            className="w-full px-3 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                                            value={refundMethodId || ''}
                                            onChange={(e) => setRefundMethodId(e.target.value ? Number(e.target.value) : null)}
                                        >
                                            <option value="">اختر الخزينة/البنك...</option>
                                            {treasuryMethods?.map((method: any) => (
                                                <option
                                                    key={method.id}
                                                    value={method.id}
                                                    disabled={!method.isActive || (method.balance || 0) < refundAmount}
                                                >
                                                    {method.name} (الرصيد: {(method.balance || 0).toLocaleString()})
                                                </option>
                                            ))}
                                        </select>
                                        <p className="text-[10px] text-gray-500 mt-1">
                                            سيتم خصم {refundAmount.toLocaleString()} ج.م من هذا الحساب
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Cancellation Reason */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            سبب الإلغاء <span className="text-red-600">*</span>
                        </label>
                        <textarea
                            required
                            rows={4}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none resize-none"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="يرجى كتابة سبب إلغاء الحجز بالتفصيل..."
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            هذا السبب سيظهر في السجلات ولن يمكن تعديله لاحقاً
                        </p>
                    </div>

                    {/* Warning */}
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex gap-3">
                        <AlertTriangle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-orange-800">
                            <p className="font-bold mb-1">تحذير مهم:</p>
                            <ul className="list-disc list-inside space-y-1 text-xs">
                                <li>سيتم تغيير حالة الحجز إلى "ملغي" ولا يمكن التراجع عن ذلك</li>
                                {shouldRefund && (
                                    <>
                                        <li>سيتم سحب المبلغ من الخزينة المحددة تلقائياً</li>
                                        <li>سيتم تسجيل العملية باسمك كمستخدم مسؤول</li>
                                    </>
                                )}
                                <li>سيتم تسجيل تاريخ ووقت الإلغاء الدقيق</li>
                            </ul>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t border-gray-200">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                            disabled={loading}
                        >
                            إلغاء العملية
                        </button>
                        <button
                            type="submit"
                            className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-bold disabled:opacity-50"
                            disabled={loading}
                        >
                            {loading ? 'جاري الإلغاء...' : 'تأكيد إلغاء الحجز'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
