import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X, XCircle, DollarSign, AlertCircle } from 'lucide-react';

interface BookingCancellationModalProps {
  booking: any;
  onClose: () => void;
}

export const BookingCancellationModal = ({ booking, onClose }: BookingCancellationModalProps) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    cancellationReason: '',
    deductionAmount: 0,
    deductionReason: '',
    refundMethodId: undefined as number | undefined,
    notes: '',
  });

  // جلب طرق الدفع المسموح بها للاسترداد
  const { data: paymentMethods } = useQuery({
    queryKey: ['paymentMethodsRefund'],
    queryFn: async () => {
      const response = await api.get('/payment-methods', { params: { active: 'true' } });
      return response.data.data?.filter((pm: any) => pm.allowRefunds);
    },
  });

  const totalPaid = booking.booking.paidAmount || 0;
  const refundAmount = totalPaid - formData.deductionAmount;

  const cancelMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post('/booking-cancellations', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['booking-cancellations'] });
      toast.success('تم إلغاء الحجز واسترداد المبلغ بنجاح');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل إلغاء الحجز');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.cancellationReason.trim()) {
      toast.error('يرجى إدخال سبب الإلغاء');
      return;
    }

    if (formData.deductionAmount < 0) {
      toast.error('مبلغ الخصم لا يمكن أن يكون سالب');
      return;
    }

    if (formData.deductionAmount > totalPaid) {
      toast.error('مبلغ الخصم أكبر من المبلغ المدفوع');
      return;
    }

    if (!formData.refundMethodId) {
      toast.error('يرجى اختيار طريقة الاسترداد');
      return;
    }

    cancelMutation.mutate({
      bookingId: booking.booking.id,
      ...formData,
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-l from-red-500 to-red-600 text-white p-6 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-3">
            <XCircle className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">إلغاء حجز</h2>
              <p className="text-red-100 text-sm">كود الحجز: {booking.booking.bookingCode}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-red-700 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* معلومات الحجز */}
          <div className="bg-gray-50 p-4 rounded-lg space-y-2">
            <h3 className="font-bold text-lg mb-3 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-blue-600" />
              معلومات الحجز
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">العميل:</span>
                <span className="font-medium mr-2">{booking.customer?.name}</span>
              </div>
              <div>
                <span className="text-gray-600">تاريخ الرحلة:</span>
                <span className="font-medium mr-2">{booking.booking.tripDate}</span>
              </div>
              <div>
                <span className="text-gray-600">الموقع:</span>
                <span className="font-medium mr-2">{booking.booking.location}</span>
              </div>
              <div>
                <span className="text-gray-600">الإجمالي:</span>
                <span className="font-medium mr-2">{booking.booking.totalPrice} جنيه</span>
              </div>
            </div>
          </div>

          {/* المبالغ */}
          <div className="bg-blue-50 p-4 rounded-lg space-y-3">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-blue-600" />
              المبالغ المالية
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-3 rounded-lg">
                <div className="text-sm text-gray-600">المبلغ المدفوع</div>
                <div className="text-2xl font-bold text-green-600">{totalPaid.toFixed(2)} جنيه</div>
              </div>
              <div className="bg-white p-3 rounded-lg">
                <div className="text-sm text-gray-600">المبلغ المسترد</div>
                <div className="text-2xl font-bold text-blue-600">{refundAmount.toFixed(2)} جنيه</div>
              </div>
            </div>
          </div>

          {/* نموذج الإلغاء */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-red-700">
                سبب الإلغاء *
              </label>
              <textarea
                value={formData.cancellationReason}
                onChange={(e) =>
                  setFormData({ ...formData, cancellationReason: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                rows={3}
                placeholder="مثال: العميل غيّر رأيه، تعذر توفير الخدمة، ظروف خاصة..."
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  مبلغ الخصم (رسوم إلغاء)
                </label>
                <input
                  type="number"
                  min="0"
                  max={totalPaid}
                  step="0.01"
                  value={formData.deductionAmount}
                  onChange={(e) =>
                    setFormData({ ...formData, deductionAmount: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  سبب الخصم
                </label>
                <input
                  type="text"
                  value={formData.deductionReason}
                  onChange={(e) =>
                    setFormData({ ...formData, deductionReason: e.target.value })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  placeholder="رسوم إدارية، غرامة..."
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2 text-red-700">
                طريقة الاسترداد (من أي حساب؟) *
              </label>
              <select
                value={formData.refundMethodId || ''}
                onChange={(e) =>
                  setFormData({ ...formData, refundMethodId: parseInt(e.target.value) })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                required
              >
                <option value="">-- اختر الحساب --</option>
                {paymentMethods?.map((method: any) => (
                  <option key={method.id} value={method.id}>
                    {method.name} - رصيد: {method.currentBalance.toFixed(2)} جنيه
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                سيتم خصم {refundAmount.toFixed(2)} جنيه من الحساب المختار
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                ملاحظات إضافية
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500"
                rows={2}
                placeholder="أي ملاحظات أخرى..."
              />
            </div>
          </div>

          {/* الأزرار */}
          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              disabled={cancelMutation.isPending}
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={cancelMutation.isPending}
              className="flex-1 px-6 py-3 bg-gradient-to-l from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors font-bold disabled:opacity-50"
            >
              {cancelMutation.isPending ? 'جاري الإلغاء...' : '✓ تأكيد الإلغاء'}
            </button>
          </div>

          {/* تحذير */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-yellow-800">
              <strong>تنبيه:</strong> هذا الإجراء سيقوم بتحديث حالة الحجز إلى "ملغي" وتسجيل عملية استرداد في الخزنة. لا يمكن التراجع عن هذا الإجراء بعد التنفيذ.
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

