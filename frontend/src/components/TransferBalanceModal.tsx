import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { X, ArrowRightLeft, AlertCircle, Send } from 'lucide-react';
import { createAccountantTransfer } from '@/lib/accountantTransfer';

interface TransferBalanceModalProps {
  onClose: () => void;
}

export const TransferBalanceModal = ({ onClose }: TransferBalanceModalProps) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    fromMethodId: '',
    toMethodId: '',
    amount: '',
    reason: '',
    notes: '',
  });

  // جلب طرق الدفع
  const { data: paymentMethods } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: async () => {
      const response = await api.get('/payment-methods');
      return response.data.data;
    },
  });

  // ✅ إرسال طلب التحويل للمحاسب بدلاً من التنفيذ المباشر
  const transferMutation = useMutation({
    mutationFn: async (data: any) => {
      const from = paymentMethods?.find((m: any) => m.id === data.fromMethodId);
      const to = paymentMethods?.find((m: any) => m.id === data.toMethodId);
      
      return createAccountantTransfer({
        sourceType: 'booking', // نستخدم booking كنوع عام
        sourceId: 0,
        sourceCode: `TRANSFER-${Date.now()}`,
        customerName: `تحويل من ${from?.name} إلى ${to?.name}`,
        amount: data.amount,
        suggestedPaymentMethodId: data.toMethodId,
        notes: `تحويل رصيد: ${data.reason}${data.notes ? ' - ' + data.notes : ''}`,
        meta: {
          transferType: 'balance_transfer',
          fromMethodId: data.fromMethodId,
          fromMethodName: from?.name,
          toMethodId: data.toMethodId,
          toMethodName: to?.name,
          reason: data.reason,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
      toast.success('✅ تم إرسال طلب التحويل للمحاسب للمراجعة والتأكيد');
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || error.message || 'فشل إرسال الطلب');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.fromMethodId || !formData.toMethodId) {
      toast.error('يرجى اختيار الحسابين');
      return;
    }

    if (formData.fromMethodId === formData.toMethodId) {
      toast.error('لا يمكن التحويل إلى نفس الحساب');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      toast.error('يرجى إدخال مبلغ صحيح');
      return;
    }

    if (!formData.reason.trim()) {
      toast.error('يرجى إدخال السبب');
      return;
    }

    transferMutation.mutate({
      fromMethodId: parseInt(formData.fromMethodId),
      toMethodId: parseInt(formData.toMethodId),
      amount: parseFloat(formData.amount),
      reason: formData.reason,
      notes: formData.notes,
    });
  };

  const fromMethod = paymentMethods?.find(
    (m: any) => m.id === parseInt(formData.fromMethodId)
  );

  const toMethod = paymentMethods?.find(
    (m: any) => m.id === parseInt(formData.toMethodId)
  );

  const hasEnoughBalance = fromMethod && parseFloat(formData.amount) <= fromMethod.currentBalance;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-l from-orange-500 to-orange-600 text-white p-6 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-3">
            <Send className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">طلب تحويل رصيد</h2>
              <p className="text-orange-100 text-sm">يحتاج موافقة المحاسب قبل التنفيذ</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-purple-700 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* من حساب */}
          <div>
            <label className="block text-sm font-medium mb-2">
              من حساب (السحب) *
            </label>
            <select
              value={formData.fromMethodId}
              onChange={(e) =>
                setFormData({ ...formData, fromMethodId: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            >
              <option value="">-- اختر الحساب --</option>
              {paymentMethods?.map((method: any) => (
                <option key={method.id} value={method.id}>
                  {method.name} - رصيد: {method.currentBalance.toFixed(2)} ج
                </option>
              ))}
            </select>
          </div>

          {/* إلى حساب */}
          <div>
            <label className="block text-sm font-medium mb-2">
              إلى حساب (الإضافة) *
            </label>
            <select
              value={formData.toMethodId}
              onChange={(e) =>
                setFormData({ ...formData, toMethodId: e.target.value })
              }
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              required
            >
              <option value="">-- اختر الحساب --</option>
              {paymentMethods?.filter((m: any) => m.id !== parseInt(formData.fromMethodId))
                .map((method: any) => (
                  <option key={method.id} value={method.id}>
                    {method.name} - رصيد: {method.currentBalance.toFixed(2)} ج
                  </option>
                ))}
            </select>
          </div>

          {/* عرض ملخص التحويل */}
          {fromMethod && toMethod && (
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 space-y-3">
              <div className="flex items-center gap-2 mb-2">
                <ArrowRightLeft className="w-5 h-5 text-purple-600" />
                <span className="font-bold text-purple-900">ملخص التحويل</span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-white p-3 rounded-lg">
                  <div className="text-purple-700 font-medium mb-1">من: {fromMethod.name}</div>
                  <div className="text-xs text-gray-600">الرصيد الحالي: {fromMethod.currentBalance.toFixed(2)} ج</div>
                  {formData.amount && (
                    <div className={`text-xs font-bold mt-1 ${hasEnoughBalance ? 'text-red-600' : 'text-red-700'}`}>
                      بعد التحويل: {(fromMethod.currentBalance - (parseFloat(formData.amount) || 0)).toFixed(2)} ج
                    </div>
                  )}
                </div>

                <div className="bg-white p-3 rounded-lg">
                  <div className="text-purple-700 font-medium mb-1">إلى: {toMethod.name}</div>
                  <div className="text-xs text-gray-600">الرصيد الحالي: {toMethod.currentBalance.toFixed(2)} ج</div>
                  {formData.amount && (
                    <div className="text-xs text-green-600 font-bold mt-1">
                      بعد التحويل: {(toMethod.currentBalance + (parseFloat(formData.amount) || 0)).toFixed(2)} ج
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* المبلغ */}
          <div>
            <label className="block text-sm font-medium mb-2">المبلغ المراد تحويله *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              placeholder="0.00"
              required
            />
            {fromMethod && formData.amount && (
              <p className="text-xs text-gray-500 mt-1">
                الحد الأقصى المتاح: {fromMethod.currentBalance.toFixed(2)} ج
              </p>
            )}
          </div>

          {/* السبب */}
          <div>
            <label className="block text-sm font-medium mb-2">سبب التحويل *</label>
            <input
              type="text"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
              placeholder="مثال: إعادة توزيع الأرصدة، تجهيز حساب للمدفوعات..."
              required
            />
          </div>

          {/* الملاحظات */}
          <div>
            <label className="block text-sm font-medium mb-2">ملاحظات إضافية</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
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
              disabled={transferMutation.isPending}
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={transferMutation.isPending || !hasEnoughBalance}
              className="flex-1 px-6 py-3 bg-gradient-to-l from-orange-500 to-orange-600 text-white rounded-lg hover:from-orange-600 hover:to-orange-700 transition-colors font-bold disabled:opacity-50"
            >
              {transferMutation.isPending ? 'جاري الإرسال...' : '📤 إرسال للمحاسب'}
            </button>
          </div>

          {/* تحذيرات */}
          {!hasEnoughBalance && fromMethod && formData.amount && parseFloat(formData.amount) > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-red-800">
                <strong>خطأ:</strong> المبلغ المطلوب تحويله ({formData.amount} ج) أكبر من الرصيد المتاح في "{fromMethod.name}" ({fromMethod.currentBalance.toFixed(2)} ج).
              </div>
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-800">
              <strong>ملاحظة:</strong> سيتم إرسال طلب التحويل للمحاسب للمراجعة. بعد موافقته سيتم تنفيذ التحويل وتحديث الأرصدة.
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

