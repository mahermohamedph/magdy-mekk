/**
 * Payment Methods Management Page
 * إدارة طرق الدفع (حسابات الشركة)
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import {
  CreditCard,
  Wallet,
  Building2,
  Plus,
  Edit2,
  Trash2,
  Star,
  Eye,
  DollarSign,
} from 'lucide-react';

interface PaymentMethod {
  id: number;
  name: string;
  type: string;
  accountNumber?: string;
  accountHolderName?: string;
  bankName?: string;
  currentBalance: number;
  isActive: boolean;
  isPrimary: boolean;
  description?: string;
}

const paymentTypeLabels: Record<string, string> = {
  cash: 'كاش',
  instapay: 'انستاباي',
  vodafone_cash: 'فودافون كاش',
  bank_transfer: 'حساب بنكي',
  credit_card: 'بطاقة ائتمان',
  other: 'أخرى',
};

const paymentTypeIcons: Record<string, any> = {
  cash: Wallet,
  instapay: CreditCard,
  vodafone_cash: Wallet,
  bank_transfer: Building2,
  credit_card: CreditCard,
  other: DollarSign,
};

export const PaymentMethods = () => {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);

  // Fetch payment methods
  const { data: methods, isLoading } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: async () => {
      const response = await api.get('/payment-methods');
      return response.data.data as PaymentMethod[];
    },
  });

  // Fetch balances summary
  const { data: summary } = useQuery({
    queryKey: ['paymentMethodsBalances'],
    queryFn: async () => {
      const response = await api.get('/payment-methods/balances/summary');
      return response.data.data;
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/payment-methods/${id}`);
    },
    onSuccess: () => {
      toast.success('تم حذف طريقة الدفع بنجاح');
      queryClient.invalidateQueries({ queryKey: ['paymentMethods'] });
      queryClient.invalidateQueries({ queryKey: ['paymentMethodsBalances'] });
    },
    onError: () => {
      toast.error('فشل حذف طريقة الدفع');
    },
  });

  const handleEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (confirm('هل أنت متأكد من حذف طريقة الدفع هذه؟')) {
      deleteMutation.mutate(id);
    }
  };

  const handleView = (method: PaymentMethod) => {
    setSelectedMethod(method);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-gray-500">جاري التحميل...</div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">💳 طرق الدفع</h1>
          <p className="text-gray-600 mt-1">إدارة حسابات وطرق الدفع الخاصة بالشركة</p>
        </div>
        <button
          onClick={() => {
            setEditingMethod(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary-600 to-primary-700 text-white rounded-lg hover:from-primary-700 hover:to-primary-800 transition-all shadow-lg hover:shadow-xl"
        >
          <Plus className="w-5 h-5" />
          طريقة دفع جديدة
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm">الرصيد الإجمالي</p>
                <p className="text-3xl font-bold mt-2">{summary.totalBalance.toLocaleString()} ج</p>
              </div>
              <div className="bg-white/20 p-3 rounded-lg">
                <DollarSign className="w-8 h-8" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm">كاش</p>
                <p className="text-3xl font-bold mt-2">{summary.cash.toLocaleString()} ج</p>
              </div>
              <div className="bg-white/20 p-3 rounded-lg">
                <Wallet className="w-8 h-8" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm">انستاباي</p>
                <p className="text-3xl font-bold mt-2">{summary.instapay.toLocaleString()} ج</p>
              </div>
              <div className="bg-white/20 p-3 rounded-lg">
                <CreditCard className="w-8 h-8" />
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm">حسابات بنكية</p>
                <p className="text-3xl font-bold mt-2">{summary.bankTransfer.toLocaleString()} ج</p>
              </div>
              <div className="bg-white/20 p-3 rounded-lg">
                <Building2 className="w-8 h-8" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payment Methods Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {methods?.map((method) => {
          const Icon = paymentTypeIcons[method.type] || DollarSign;
          const isPositive = method.currentBalance >= 0;

          return (
            <div
              key={method.id}
              className={`bg-white rounded-xl shadow-md hover:shadow-xl transition-all p-6 border-2 ${
                method.isPrimary ? 'border-primary-500' : 'border-transparent'
              } ${!method.isActive ? 'opacity-60' : ''}`}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-3 rounded-lg ${
                    method.isPrimary ? 'bg-primary-100' : 'bg-gray-100'
                  }`}>
                    <Icon className={`w-6 h-6 ${
                      method.isPrimary ? 'text-primary-600' : 'text-gray-600'
                    }`} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-gray-900">{method.name}</h3>
                      {method.isPrimary && (
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      )}
                    </div>
                    <p className="text-sm text-gray-500">{paymentTypeLabels[method.type]}</p>
                  </div>
                </div>
                {!method.isActive && (
                  <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full">
                    غير نشط
                  </span>
                )}
              </div>

              {/* Balance */}
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-1">الرصيد الحالي</p>
                <p className={`text-3xl font-bold ${
                  isPositive ? 'text-green-600' : 'text-red-600'
                }`}>
                  {method.currentBalance.toLocaleString()} ج
                </p>
              </div>

              {/* Account Details */}
              {method.accountNumber && (
                <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-600">رقم الحساب</p>
                  <p className="font-mono text-sm font-semibold text-gray-900">
                    {method.accountNumber}
                  </p>
                  {method.bankName && (
                    <p className="text-xs text-gray-600 mt-1">{method.bankName}</p>
                  )}
                </div>
              )}

              {/* Description */}
              {method.description && (
                <p className="text-sm text-gray-600 mb-4">{method.description}</p>
              )}

              {/* Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleView(method)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  عرض
                </button>
                <button
                  onClick={() => handleEdit(method)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gray-50 text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  تعديل
                </button>
                <button
                  onClick={() => handleDelete(method.id)}
                  className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {methods?.length === 0 && (
        <div className="text-center py-16">
          <CreditCard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">لا توجد طرق دفع</h3>
          <p className="text-gray-500 mb-6">ابدأ بإضافة طريقة دفع جديدة</p>
          <button
            onClick={() => setShowForm(true)}
            className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
          >
            إضافة طريقة دفع
          </button>
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <PaymentMethodForm
          method={editingMethod}
          onClose={() => {
            setShowForm(false);
            setEditingMethod(null);
          }}
        />
      )}

      {/* View Modal */}
      {selectedMethod && (
        <PaymentMethodDetails
          method={selectedMethod}
          onClose={() => setSelectedMethod(null)}
        />
      )}
    </div>
  );
};

// Form Component (simplified - will create full version next)
const PaymentMethodForm = ({ method, onClose }: { method: PaymentMethod | null; onClose: () => void }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: method?.name || '',
    type: method?.type || 'cash',
    accountNumber: method?.accountNumber || '',
    accountHolderName: method?.accountHolderName || '',
    bankName: method?.bankName || '',
    initialBalance: method?.currentBalance || 0,
    isPrimary: method?.isPrimary || false,
    description: method?.description || '',
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (method) {
        return api.put(`/payment-methods/${method.id}`, data);
      } else {
        return api.post('/payment-methods', data);
      }
    },
    onSuccess: () => {
      toast.success(method ? 'تم تحديث طريقة الدفع' : 'تم إضافة طريقة الدفع');
      queryClient.invalidateQueries({ queryKey: ['paymentMethods'] });
      queryClient.invalidateQueries({ queryKey: ['paymentMethodsBalances'] });
      onClose();
    },
    onError: () => {
      toast.error('فشل حفظ طريقة الدفع');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">
            {method ? 'تعديل طريقة دفع' : 'طريقة دفع جديدة'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">اسم طريقة الدفع *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="مثال: انستاباي - الحساب الرئيسي"
              required
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">النوع *</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              required
            >
              <option value="cash">كاش</option>
              <option value="instapay">انستاباي</option>
              <option value="vodafone_cash">فودافون كاش</option>
              <option value="bank_transfer">حساب بنكي</option>
              <option value="credit_card">بطاقة ائتمان</option>
              <option value="other">أخرى</option>
            </select>
          </div>

          {/* Account Number */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">رقم الحساب/المحفظة</label>
            <input
              type="text"
              value={formData.accountNumber}
              onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="مثال: 01012345678 أو رقم حساب بنكي"
            />
          </div>

          {/* Account Holder */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">اسم صاحب الحساب</label>
            <input
              type="text"
              value={formData.accountHolderName}
              onChange={(e) => setFormData({ ...formData, accountHolderName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>

          {/* Bank Name */}
          {formData.type === 'bank_transfer' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">اسم البنك</label>
              <input
                type="text"
                value={formData.bankName}
                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                placeholder="مثال: البنك الأهلي المصري"
              />
            </div>
          )}

          {/* Initial Balance */}
          {!method && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الرصيد الافتتاحي</label>
              <input
                type="number"
                step="0.01"
                value={formData.initialBalance}
                onChange={(e) => setFormData({ ...formData, initialBalance: parseFloat(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
            </div>
          )}

          {/* Primary */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isPrimary"
              checked={formData.isPrimary}
              onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
              className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500"
            />
            <label htmlFor="isPrimary" className="text-sm font-medium text-gray-700">
              الحساب الرئيسي (سيتم استخدامه افتراضياً)
            </label>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">الوصف</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-4">
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {saveMutation.isPending ? 'جاري الحفظ...' : method ? 'تحديث' : 'إضافة'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Details Component (simplified)
const PaymentMethodDetails = ({ method, onClose }: { method: PaymentMethod; onClose: () => void }) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full">
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">تفاصيل طريقة الدفع</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            ✕
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div>
            <p className="text-sm text-gray-600">الاسم</p>
            <p className="text-lg font-semibold text-gray-900">{method.name}</p>
          </div>
          
          <div>
            <p className="text-sm text-gray-600">النوع</p>
            <p className="text-lg font-semibold text-gray-900">{paymentTypeLabels[method.type]}</p>
          </div>
          
          {method.accountNumber && (
            <div>
              <p className="text-sm text-gray-600">رقم الحساب</p>
              <p className="text-lg font-mono font-semibold text-gray-900">{method.accountNumber}</p>
            </div>
          )}
          
          <div>
            <p className="text-sm text-gray-600">الرصيد الحالي</p>
            <p className="text-3xl font-bold text-green-600">{method.currentBalance.toLocaleString()} ج</p>
          </div>
        </div>
        
        <div className="border-t px-6 py-4">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

