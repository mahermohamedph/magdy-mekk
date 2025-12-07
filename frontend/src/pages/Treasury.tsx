import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calendar,
  Plus,
  Wallet,
  CreditCard,
  Building2,
  Calculator,
  Edit2,
  Trash2,
  Star,
  ArrowRightLeft,
  Clock,
  AlertCircle,
  CheckCircle2,
  Send
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PettyCashForm } from '@/components/PettyCashForm';
import { AddPaymentModal } from '@/components/AddPaymentModal';
import { TransferBalanceModal } from '@/components/TransferBalanceModal';
import dayjs from 'dayjs';

export const Treasury = () => {
  const [activeTab, setActiveTab] = useState<'expenses' | 'accounts' | 'transactions' | 'pending'>('accounts');
  const [showForm, setShowForm] = useState(false);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [editingAccount, setEditingAccount] = useState<any>(null);
  const [dateFrom, setDateFrom] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));
  const queryClient = useQueryClient();

  // جلب التحويلات المعلقة للمحاسب
  const { data: pendingTransfers } = useQuery({
    queryKey: ['pending-transfers-count'],
    queryFn: async () => {
      const response = await api.get('/accountant-transfers', { params: { status: 'pending' } });
      return response.data.data || [];
    }
  });

  // Fetch payment methods
  const { data: paymentMethods, isLoading: accountsLoading } = useQuery({
    queryKey: ['paymentMethods'],
    queryFn: async () => {
      const response = await api.get('/payment-methods');
      return response.data.data;
    }
  });

  // Fetch balances summary
  const { data: balancesSummary } = useQuery({
    queryKey: ['paymentMethodsBalances'],
    queryFn: async () => {
      const response = await api.get('/payment-methods/balances');
      return response.data.data;
    }
  });

  // Fetch transactions
  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ['accountTransactions', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/account-transactions', {
        params: { from: dateFrom, to: dateTo }
      });
      return response.data.data;
    },
    enabled: activeTab === 'transactions'
  });

  // Fetch expenses
  const { data: expenses, isLoading: expensesLoading } = useQuery({
    queryKey: ['expenses', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/expenses', {
        params: { fromDate: dateFrom, toDate: dateTo }
      });
      return response.data.data;
    },
    enabled: activeTab === 'expenses'
  });

  // Calculate expenses summary
  const expensesSummary = expenses
    ? expenses.reduce(
        (acc: any, expense: any) => {
          acc.total += expense.amount;
          if (!acc.byCategory[expense.category]) {
            acc.byCategory[expense.category] = 0;
          }
          acc.byCategory[expense.category] += expense.amount;
          return acc;
        },
        { total: 0, byCategory: {} }
      )
    : { total: 0, byCategory: {} };

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/payment-methods/${id}`);
    },
    onSuccess: () => {
      toast.success('تم حذف الحساب بنجاح');
      queryClient.invalidateQueries({ queryKey: ['paymentMethods'] });
      queryClient.invalidateQueries({ queryKey: ['paymentMethodsBalances'] });
    },
    onError: () => {
      toast.error('فشل حذف الحساب');
    }
  });

  // Save account mutation
  const saveAccountMutation = useMutation({
    mutationFn: async (data: any) => {
      if (editingAccount) {
        return await api.put(`/payment-methods/${editingAccount.id}`, data);
      }
      return await api.post('/payment-methods', data);
    },
    onSuccess: () => {
      toast.success(editingAccount ? 'تم تحديث الحساب بنجاح' : 'تم إنشاء الحساب بنجاح');
      queryClient.invalidateQueries({ queryKey: ['paymentMethods'] });
      queryClient.invalidateQueries({ queryKey: ['paymentMethodsBalances'] });
      setShowAccountForm(false);
      setEditingAccount(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل حفظ الحساب');
    }
  });

  const handleEditAccount = (account: any) => {
    setEditingAccount(account);
    setShowAccountForm(true);
  };

  const handleDeleteAccount = (id: number) => {
    if (confirm('هل أنت متأكد من حذف هذا الحساب؟')) {
      deleteAccountMutation.mutate(id);
    }
  };

  const getTypeIcon = (type: string) => {
    const icons: Record<string, any> = {
      cash: Wallet,
      instapay: CreditCard,
      vodafone_cash: Wallet,
      bank_transfer: Building2,
      credit_card: CreditCard,
      other: DollarSign
    };
    const Icon = icons[type] || Wallet;
    return Icon;
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      cash: 'كاش',
      instapay: 'انستاباي',
      vodafone_cash: 'فودافون كاش',
      bank_transfer: 'حساب بنكي',
      credit_card: 'بطاقة ائتمان',
      other: 'أخرى'
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between bg-gradient-to-l from-primary-50 to-white p-6 rounded-2xl shadow-md border-r-4 border-primary-500">
        <div className="flex items-center gap-3">
          <Wallet className="w-10 h-10 text-primary-600" />
          <div>
            <h1 className="text-4xl font-bold">الخزنة والحسابات</h1>
            <p className="text-gray-600">إدارة جميع الحسابات المالية والمصروفات</p>
          </div>
        </div>
        {activeTab === 'expenses' && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 bg-gradient-to-l from-green-500 to-green-600 text-white px-6 py-3 rounded-xl hover:from-green-600 hover:to-green-700 shadow-lg transition-all font-bold"
          >
            <Plus className="w-5 h-5" />
            عملية جديدة
          </button>
        )}
        <div className="flex gap-3">
          {activeTab === 'accounts' && (
            <>
              <button
                onClick={() => setShowTransfer(true)}
                className="flex items-center gap-2 bg-gradient-to-l from-orange-500 to-orange-600 text-white px-6 py-3 rounded-xl hover:from-orange-600 hover:to-orange-700 shadow-lg transition-all font-bold"
              >
                <Send className="w-5 h-5" />
                طلب تحويل رصيد
              </button>
              <button
                onClick={() => setShowAddPayment(true)}
                className="flex items-center gap-2 bg-gradient-to-l from-orange-500 to-orange-600 text-white px-6 py-3 rounded-xl hover:from-orange-600 hover:to-orange-700 shadow-lg transition-all font-bold"
              >
                <ArrowRightLeft className="w-5 h-5" />
                طلب إضافة دفعة
              </button>
              <button
                onClick={() => {
                  setEditingAccount(null);
                  setShowAccountForm(true);
                }}
                className="flex items-center gap-2 bg-gradient-to-l from-green-500 to-green-600 text-white px-6 py-3 rounded-xl hover:from-green-600 hover:to-green-700 shadow-lg transition-all font-bold"
              >
                <Plus className="w-5 h-5" />
                حساب جديد
              </button>
            </>
          )}
          <Link
            to="/accounting"
            className="flex items-center gap-2 bg-gradient-to-l from-indigo-500 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-indigo-600 hover:to-indigo-700 shadow-lg transition-all font-bold"
          >
            <Calculator className="w-5 h-5" />
            النظام المحاسبي
          </Link>
        </div>
      </div>

      {/* تنبيه التحويلات المعلقة */}
      {pendingTransfers && pendingTransfers.length > 0 && (
        <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Clock className="w-6 h-6 text-yellow-600" />
            <div>
              <p className="font-bold text-yellow-800">
                يوجد {pendingTransfers.length} تحويل في انتظار موافقة المحاسب
              </p>
              <p className="text-sm text-yellow-700">
                إجمالي المبالغ المعلقة: {pendingTransfers.reduce((sum: number, t: any) => sum + (t.transfer?.amount || 0), 0).toLocaleString()} ج.م
              </p>
            </div>
          </div>
          <Link
            to="/accounting"
            className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 font-bold flex items-center gap-2"
          >
            <ArrowRightLeft className="w-4 h-4" />
            مراجعة التحويلات
          </Link>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="flex border-b">
          <button
            onClick={() => setActiveTab('accounts')}
            className={`flex-1 px-6 py-4 font-bold text-lg transition-colors ${
              activeTab === 'accounts'
                ? 'bg-primary-600 text-white border-b-4 border-primary-700'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <CreditCard className="w-5 h-5 inline-block ml-2" />
            إدارة الحسابات
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`flex-1 px-6 py-4 font-bold text-lg transition-colors ${
              activeTab === 'transactions'
                ? 'bg-primary-600 text-white border-b-4 border-primary-700'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <TrendingUp className="w-5 h-5 inline-block ml-2" />
            حركات الحسابات
          </button>
          <button
            onClick={() => setActiveTab('expenses')}
            className={`flex-1 px-6 py-4 font-bold text-lg transition-colors ${
              activeTab === 'expenses'
                ? 'bg-primary-600 text-white border-b-4 border-primary-700'
                : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Wallet className="w-5 h-5 inline-block ml-2" />
            المصروفات
          </button>
        </div>
      </div>

      {/* معلومات توضيحية */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
          <div>
            <h3 className="font-bold text-blue-800 mb-2">كيف يعمل النظام المالي؟</h3>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• <strong>لا يدخل أي مبلغ للخزنة مباشرة</strong> - كل العمليات المالية تمر على المحاسب أولاً</li>
              <li>• عند إنشاء حجز أو طلب دفعة، يتم إرسال <strong>طلب تحويل</strong> للمحاسب</li>
              <li>• المحاسب يراجع الطلب ويحدد الحساب المناسب ثم يؤكد الإدخال للخزنة</li>
              <li>• يمكن للمحاسب إرجاع الطلب للموظف مع توضيح السبب</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'accounts' && (
        <div className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <DollarSign className="w-8 h-8" />
                <span className="text-sm opacity-90">إجمالي الأرصدة</span>
              </div>
              <div className="text-3xl font-bold">{(balancesSummary?.totalBalance || 0).toFixed(2)}</div>
              <div className="text-sm opacity-90 mt-1">جنيه</div>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Wallet className="w-8 h-8" />
                <span className="text-sm opacity-90">كاش</span>
              </div>
              <div className="text-3xl font-bold">{(balancesSummary?.cash || 0).toFixed(2)}</div>
              <div className="text-sm opacity-90 mt-1">جنيه</div>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <CreditCard className="w-8 h-8" />
                <span className="text-sm opacity-90">انستاباي</span>
              </div>
              <div className="text-3xl font-bold">{(balancesSummary?.instapay || 0).toFixed(2)}</div>
              <div className="text-sm opacity-90 mt-1">جنيه</div>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <Building2 className="w-8 h-8" />
                <span className="text-sm opacity-90">حسابات بنكية</span>
              </div>
              <div className="text-3xl font-bold">{(balancesSummary?.bankTransfer || 0).toFixed(2)}</div>
              <div className="text-sm opacity-90 mt-1">جنيه</div>
            </div>
          </div>

          {/* Accounts List */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-bold mb-4">الحسابات</h3>
            {accountsLoading ? (
              <div className="text-center py-12">جاري التحميل...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-right py-3">النوع</th>
                      <th className="text-right py-3">الاسم</th>
                      <th className="text-right py-3">الرصيد</th>
                      <th className="text-right py-3">الحالة</th>
                      <th className="text-right py-3">الإجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paymentMethods?.map((method: any) => {
                      const Icon = getTypeIcon(method.type);
                      return (
                        <tr key={method.id} className="border-b hover:bg-gray-50">
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <Icon className="w-5 h-5 text-gray-600" />
                              <span>{getTypeLabel(method.type)}</span>
                            </div>
                          </td>
                          <td className="py-3">{method.name}</td>
                          <td className="py-3 font-bold">{method.currentBalance.toFixed(2)} ج.م</td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              {method.isActive ? (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                                  نشط
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-sm">
                                  غير نشط
                                </span>
                              )}
                              {method.isDefault && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm">
                                  <Star className="w-3 h-3" />
                                  افتراضي
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleEditAccount(method)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteAccount(method.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-lg shadow-md flex items-center gap-4">
            <Calendar className="w-5 h-5 text-gray-500" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            />
            <span>إلى</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            />
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-bold mb-4">حركات الحسابات</h3>
            {transactionsLoading ? (
              <div className="text-center py-12">جاري التحميل...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-right py-3">التاريخ</th>
                      <th className="text-right py-3">النوع</th>
                      <th className="text-right py-3">الوصف</th>
                      <th className="text-right py-3">المبلغ</th>
                      <th className="text-right py-3">الحساب</th>
                    </tr>
                  </thead>
                  <tbody>
                    {transactions?.map((transaction: any) => (
                      <tr key={transaction.id} className="border-b hover:bg-gray-50">
                        <td className="py-3">{dayjs(transaction.date).format('YYYY-MM-DD')}</td>
                        <td className="py-3">
                          <span className={`px-2 py-1 rounded-full text-sm ${
                            transaction.type === 'income' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                          }`}>
                            {transaction.type === 'income' ? 'إيراد' : 'مصروف'}
                          </span>
                        </td>
                        <td className="py-3">{transaction.description}</td>
                        <td className="py-3 font-bold">{transaction.amount.toFixed(2)} ج.م</td>
                        <td className="py-3">{transaction.paymentMethodName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'expenses' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-lg shadow-md flex items-center gap-4">
            <Calendar className="w-5 h-5 text-gray-500" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            />
            <span>إلى</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2 border rounded-lg"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-6 rounded-xl shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <TrendingDown className="w-8 h-8" />
                <span className="text-sm opacity-90">إجمالي المصروفات</span>
              </div>
              <div className="text-3xl font-bold">{expensesSummary.total.toFixed(2)}</div>
              <div className="text-sm opacity-90 mt-1">جنيه</div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-bold mb-4">المصروفات</h3>
            {expensesLoading ? (
              <div className="text-center py-12">جاري التحميل...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-right py-3">التاريخ</th>
                      <th className="text-right py-3">الفئة</th>
                      <th className="text-right py-3">الوصف</th>
                      <th className="text-right py-3">المبلغ</th>
                      <th className="text-right py-3">طريقة الدفع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses?.map((expense: any) => (
                      <tr key={expense.id} className="border-b hover:bg-gray-50">
                        <td className="py-3">{dayjs(expense.date).format('YYYY-MM-DD')}</td>
                        <td className="py-3">{expense.category}</td>
                        <td className="py-3">{expense.description}</td>
                        <td className="py-3 font-bold">{expense.amount.toFixed(2)} ج.م</td>
                        <td className="py-3">{expense.paymentMethodName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modals */}
      {showForm && <PettyCashForm onClose={() => setShowForm(false)} />}
      {showAddPayment && <AddPaymentModal onClose={() => setShowAddPayment(false)} />}
      {showTransfer && <TransferBalanceModal onClose={() => setShowTransfer(false)} />}
    </div>
  );
};
