import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X, DollarSign, Plus, Minus, AlertCircle, ArrowRightLeft } from 'lucide-react';
import { createAccountantTransfer } from '@/lib/accountantTransfer';

interface AddPaymentModalProps {
  onClose: () => void;
}

export const AddPaymentModal = ({ onClose }: AddPaymentModalProps) => {
  const queryClient = useQueryClient();
  const [paymentMode, setPaymentMode] = useState<'manual' | 'booking'>('manual');
  const [formData, setFormData] = useState({
    paymentMethodId: '',
    amount: '',
    type: 'in' as 'in' | 'out',
    reason: '',
    notes: '',
    date: new Date().toISOString().split('T')[0],
    // للحجوزات
    bookingId: '',
  });

  // جلب طرق الدفع
  const { data: paymentMethods } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: async () => {
      const response = await api.get('/payment-methods');
      return response.data.data;
    },
  });

  // جلب الحجوزات اللي عليها فلوس باقية
  const { data: pendingBookings, isLoading: loadingBookings } = useQuery({
    queryKey: ['pending-bookings'],
    queryFn: async () => {
      console.log('📦 Fetching pending bookings with remaining amounts...');
      const response = await api.get('/bookings', {
        params: {
          page: 1,
          pageSize: 500,
          status: 'pending,partially_paid'
        }
      });
      
      console.log('📦 API Response:', response.data);
      
      // الـ API بيرجع array مباشرة في data
      const allBookings = response.data.data || [];
      console.log(`📦 Total bookings with status pending/partially_paid: ${allBookings.length}`);
      
      // فلتر الحجوزات اللي عليها فلوس باقية فعلاً
      const filtered = allBookings.filter((item: any) => {
        const booking = item.booking || item;
        const customer = item.customer;
        const hasRemaining = (booking.remainingAmount || 0) > 0;
        
        if (hasRemaining) {
          console.log(`  ✅ ${booking.bookingCode}: ${customer?.name || 'عميل'} - باقي: ${booking.remainingAmount} ج`);
        }
        
        return hasRemaining;
      }).map((item: any) => ({
        ...item.booking,
        customer: item.customer,
        employee: item.employee,
        hotel: item.hotel,
      }));
      
      console.log(`✅ Filtered ${filtered.length} bookings with remaining amounts`);
      return filtered;
    },
    enabled: paymentMode === 'booking',
  });

  // ✅ إرسال الدفعة للمحاسب بدلاً من إدخالها مباشرة للخزنة
  const addPaymentMutation = useMutation({
    mutationFn: async (data: any) => {
      if (paymentMode === 'booking') {
        // إرسال دفعة حجز للمحاسب
        const booking = pendingBookings?.find((b: any) => b.id === parseInt(data.bookingId));
        return createAccountantTransfer({
          sourceType: 'booking',
          sourceId: parseInt(data.bookingId),
          sourceCode: booking?.bookingCode || `BK-${data.bookingId}`,
          customerName: booking?.customer?.name || 'عميل',
          amount: data.amount,
          suggestedPaymentMethodId: data.paymentMethodId,
          notes: data.notes || `دفعة على حجز ${booking?.bookingCode}`,
          meta: {
            requestedDate: data.date,
            remainingBefore: booking?.remainingAmount,
          },
        });
      } else {
        // إرسال دفعة يدوية للمحاسب
        return createAccountantTransfer({
          sourceType: 'booking', // نستخدم booking كنوع عام للدفعات اليدوية
          sourceId: 0, // لا يوجد حجز مرتبط
          sourceCode: `MANUAL-${Date.now()}`,
          customerName: data.reason,
          amount: data.amount,
          suggestedPaymentMethodId: data.paymentMethodId,
          notes: `${data.type === 'in' ? 'إيراد' : 'مصروف'}: ${data.reason}${data.notes ? ' - ' + data.notes : ''}`,
          meta: {
            transactionType: data.type,
            requestedDate: data.date,
            reason: data.reason,
          },
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
      toast.success('✅ تم إرسال الطلب للمحاسب للمراجعة والتأكيد');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.message || 'فشل إرسال الطلب');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.paymentMethodId) {
      toast.error('يرجى اختيار طريقة الدفع');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('يرجى إدخال مبلغ صحيح');
      return;
    }

    if (paymentMode === 'booking') {
      if (!formData.bookingId) {
        toast.error('يرجى اختيار الحجز');
        return;
      }
    } else {
      if (!formData.reason.trim()) {
        toast.error('يرجى إدخال السبب');
        return;
      }
    }

    addPaymentMutation.mutate({
      ...formData,
      paymentMethodId: parseInt(formData.paymentMethodId),
      amount: parseFloat(formData.amount),
      bookingId: formData.bookingId ? parseInt(formData.bookingId) : undefined,
    });
  };

  const selectedMethod = paymentMethods?.find(
    (m: any) => m.id === parseInt(formData.paymentMethodId)
  );

  const selectedBooking = pendingBookings?.find(
    (b: any) => b.id === parseInt(formData.bookingId)
  );

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-l from-orange-500 to-orange-600 text-white p-6 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-3">
            <ArrowRightLeft className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">طلب تحويل للمحاسب</h2>
              <p className="text-orange-100 text-sm">
                {paymentMode === 'booking' ? 'طلب تسجيل دفعة على حجز (يحتاج موافقة المحاسب)' : 'طلب إضافة دخل أو مصروف (يحتاج موافقة المحاسب)'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-green-700 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* اختيار نوع الدفعة */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <label className="block text-sm font-medium mb-3">نوع الدفعة *</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setPaymentMode('manual');
                  setFormData({ ...formData, bookingId: '', reason: '', type: 'in' });
                }}
                className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                  paymentMode === 'manual'
                    ? 'border-green-500 bg-green-50 text-green-700'
                    : 'border-gray-300 hover:border-green-300'
                }`}
              >
                <Plus className="w-6 h-6" />
                <div className="text-right">
                  <div className="font-bold">دفعة يدوية</div>
                  <div className="text-xs">دخل أو مصروف عام</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentMode('booking');
                  setFormData({ ...formData, type: 'in', reason: '' });
                }}
                className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                  paymentMode === 'booking'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-300 hover:border-blue-300'
                }`}
              >
                <DollarSign className="w-6 h-6" />
                <div className="text-right">
                  <div className="font-bold">دفعة حجز</div>
                  <div className="text-xs">قسط على حجز موجود</div>
                </div>
              </button>
            </div>
          </div>

          {/* اختيار الحجز (إذا كان booking mode) */}
          {paymentMode === 'booking' && (
            <div>
              <label className="block text-sm font-medium mb-2">
                الحجز * <span className="text-xs text-gray-500">(الحجوزات التي عليها مبالغ متبقية)</span>
              </label>
              
              {loadingBookings ? (
                <div className="flex items-center justify-center py-8 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mb-2"></div>
                    <p className="text-sm text-gray-600">جاري تحميل الحجوزات...</p>
                  </div>
                </div>
              ) : pendingBookings && pendingBookings.length === 0 ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                      <p className="font-medium mb-1">لا توجد حجوزات بمبالغ متبقية</p>
                      <p className="text-xs">جميع الحجوزات إما مدفوعة بالكامل أو ملغاة</p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <select
                    value={formData.bookingId}
                    onChange={(e) => {
                      const booking = pendingBookings?.find((b: any) => b.id === parseInt(e.target.value));
                      setFormData({ 
                        ...formData, 
                        bookingId: e.target.value,
                        amount: booking ? booking.remainingAmount.toString() : ''
                      });
                    }}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    required
                  >
                    <option value="">-- اختر الحجز ({pendingBookings?.length || 0} حجز متاح) --</option>
                    {pendingBookings?.map((booking: any) => (
                      <option key={booking.id} value={booking.id}>
                        {booking.bookingCode} - {booking.customer?.name || 'عميل'} - باقي: {booking.remainingAmount?.toFixed(2) || '0.00'} ج
                      </option>
                    ))}
                  </select>
                  
                  {selectedBooking && (
                    <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="text-sm space-y-1">
                        <div><strong>كود الحجز:</strong> {selectedBooking.bookingCode}</div>
                        <div><strong>العميل:</strong> {selectedBooking.customer?.name || 'غير محدد'}</div>
                        <div className="border-t border-blue-200 my-2"></div>
                        <div><strong>الإجمالي:</strong> {selectedBooking.totalPrice?.toFixed(2) || '0.00'} ج</div>
                        <div><strong>المدفوع:</strong> {selectedBooking.paidAmount?.toFixed(2) || '0.00'} ج</div>
                        <div><strong className="text-red-600">المتبقي:</strong> <span className="text-red-700 font-bold">{selectedBooking.remainingAmount?.toFixed(2) || '0.00'} ج</span></div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* نوع العملية (manual فقط) */}
          {paymentMode === 'manual' && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <label className="block text-sm font-medium mb-3">نوع العملية *</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'in' })}
                  className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                    formData.type === 'in'
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-300 hover:border-green-300'
                  }`}
                >
                  <Plus className="w-6 h-6" />
                  <div className="text-right">
                    <div className="font-bold">دخل</div>
                    <div className="text-xs">إضافة أموال</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, type: 'out' })}
                  className={`flex items-center justify-center gap-2 p-4 rounded-lg border-2 transition-all ${
                    formData.type === 'out'
                      ? 'border-red-500 bg-red-50 text-red-700'
                      : 'border-gray-300 hover:border-red-300'
                  }`}
                >
                  <Minus className="w-6 h-6" />
                  <div className="text-right">
                    <div className="font-bold">خرج</div>
                    <div className="text-xs">سحب أموال</div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* طريقة الدفع */}
          <div>
            <label className="block text-sm font-medium mb-2">
              الحساب (طريقة الدفع) *
            </label>
            <select
              value={formData.paymentMethodId}
              onChange={(e) =>
                setFormData({ ...formData, paymentMethodId: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              required
            >
              <option value="">-- اختر الحساب --</option>
              {paymentMethods?.map((method: any) => (
                <option key={method.id} value={method.id}>
                  {method.name} ({method.type}) - رصيد: {method.currentBalance.toFixed(2)} ج
                </option>
              ))}
            </select>
          </div>

          {/* عرض الرصيد الحالي */}
          {selectedMethod && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle className="w-5 h-5 text-blue-600" />
                <span className="font-bold text-blue-900">معلومات الحساب</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-blue-700">الرصيد الحالي:</span>
                  <span className="font-bold text-blue-900 mr-2">
                    {selectedMethod.currentBalance.toFixed(2)} ج
                  </span>
                </div>
                <div>
                  <span className="text-blue-700">الرصيد بعد العملية:</span>
                  <span className={`font-bold mr-2 ${
                    formData.type === 'in' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {formData.type === 'in'
                      ? (selectedMethod.currentBalance + (parseFloat(formData.amount) || 0)).toFixed(2)
                      : (selectedMethod.currentBalance - (parseFloat(formData.amount) || 0)).toFixed(2)
                    } ج
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* المبلغ */}
          <div>
            <label className="block text-sm font-medium mb-2">المبلغ *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              placeholder="0.00"
              required
            />
          </div>

          {/* السبب (manual فقط) */}
          {paymentMode === 'manual' && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2">السبب *</label>
                <input
                  type="text"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="مثال: إيداع نقدي من المدير، سحب لمصروفات تشغيلية..."
                  required
                />
              </div>

              {/* التاريخ */}
              <div>
                <label className="block text-sm font-medium mb-2">التاريخ *</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  required
                />
              </div>
            </>
          )}

          {/* الملاحظات */}
          <div>
            <label className="block text-sm font-medium mb-2">ملاحظات إضافية</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              rows={3}
              placeholder="أي ملاحظات أو تفاصيل إضافية..."
            />
          </div>

          {/* الأزرار */}
          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              disabled={addPaymentMutation.isPending}
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={addPaymentMutation.isPending}
              className="flex-1 px-6 py-3 text-white rounded-lg font-bold transition-colors disabled:opacity-50 bg-gradient-to-l from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700"
            >
              {addPaymentMutation.isPending 
                ? 'جاري الإرسال...' 
                : '📤 إرسال للمحاسب للمراجعة'
              }
            </button>
          </div>

          {/* تحذير للمصروفات (manual mode فقط) */}
          {paymentMode === 'manual' && formData.type === 'out' && selectedMethod && parseFloat(formData.amount) > selectedMethod.currentBalance && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800">
                <strong>تحذير:</strong> المبلغ المطلوب سحبه ({formData.amount} ج) أكبر من الرصيد المتاح ({selectedMethod.currentBalance.toFixed(2)} ج). سيتم رفض العملية.
              </div>
            </div>
          )}

          {/* تحذير إذا المبلغ أكبر من المتبقي (booking mode) */}
          {paymentMode === 'booking' && selectedBooking && parseFloat(formData.amount) > selectedBooking.remainingAmount && (
            <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-orange-800">
                <strong>تحذير:</strong> المبلغ ({formData.amount} ج) أكبر من المتبقي على الحجز ({selectedBooking.remainingAmount.toFixed(2)} ج). سيتم رفض العملية.
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

