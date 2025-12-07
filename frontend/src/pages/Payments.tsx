import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  CreditCard,
  Plus,
  Calendar,
  Search,
  Download,
  TrendingUp,
  Eye,
  Trash,
} from 'lucide-react';
import dayjs from 'dayjs';

export const Payments = () => {
  const [dateFrom, setDateFrom] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));
  const [search, setSearch] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const queryClient = useQueryClient();

  const { data: payments, isLoading } = useQuery({
    queryKey: ['payments', dateFrom, dateTo, selectedBookingId],
    queryFn: async () => {
      const params: any = { from: dateFrom, to: dateTo };
      if (selectedBookingId) params.bookingId = selectedBookingId;
      const response = await api.get('/payments', { params });
      return response.data.data || [];
    },
  });

  const { data: summary } = useQuery({
    queryKey: ['payments-summary', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/payments/summary', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data || { totalAmount: 0, count: 0 };
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/payments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['payments-summary'] });
      toast.success('تم حذف المدفوعة بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف المدفوعة');
    },
  });

  const filteredPayments = payments?.filter((payment: any) => {
    if (!search) return true;
    return (
      payment.reference?.toLowerCase().includes(search.toLowerCase()) ||
      payment.method?.toLowerCase().includes(search.toLowerCase()) ||
      payment.notes?.toLowerCase().includes(search.toLowerCase())
    );
  });

  const handleExport = () => {
    const csvContent = [
      ['التاريخ', 'رقم الحجز', 'المبلغ', 'الطريقة', 'المرجع', 'ملاحظات'],
      ...(filteredPayments || []).map((payment: any) => [
        payment.date,
        payment.bookingId || '-',
        payment.amount,
        payment.method || '-',
        payment.reference || '-',
        payment.notes || '-',
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `payments_${dateFrom}_${dateTo}.csv`;
    link.click();
    toast.success('تم تصدير الملف بنجاح');
  };

  const getMethodColor = (method: string) => {
    const colors: any = {
      cash: 'bg-green-100 text-green-800',
      card: 'bg-blue-100 text-blue-800',
      bank_transfer: 'bg-purple-100 text-purple-800',
      installment: 'bg-orange-100 text-orange-800',
    };
    return colors[method] || 'bg-gray-100 text-gray-800';
  };

  const getMethodLabel = (method: string) => {
    const labels: any = {
      cash: 'نقدي',
      card: 'بطاقة',
      bank_transfer: 'تحويل بنكي',
      installment: 'تقسيط',
    };
    return labels[method] || method;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-gradient-to-l from-green-50 to-white p-6 rounded-2xl shadow-md border-r-4 border-green-500">
        <div>
          <h1 className="text-4xl font-bold text-gray-800 mb-2">💳 المدفوعات</h1>
          <p className="text-gray-600">إدارة جميع المدفوعات المسجلة</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8" />
            <span className="text-sm opacity-90">إجمالي المدفوعات</span>
          </div>
          <div className="text-3xl font-bold">{summary?.totalAmount?.toFixed(2) || 0}</div>
          <div className="text-sm opacity-90 mt-1">جنيه</div>
        </div>

        <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <CreditCard className="w-8 h-8" />
            <span className="text-sm opacity-90">عدد المدفوعات</span>
          </div>
          <div className="text-3xl font-bold">{summary?.count || 0}</div>
          <div className="text-sm opacity-90 mt-1">مدفوعة</div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-500" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            />
            <span>-</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Download className="w-5 h-5" />
            تصدير CSV
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : filteredPayments?.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <CreditCard className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا توجد مدفوعات</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    التاريخ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    رقم الحجز
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    المبلغ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    الطريقة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    المرجع
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    ملاحظات
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    إجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredPayments?.map((payment: any) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {dayjs(payment.date).format('YYYY-MM-DD')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-primary-600">
                      {payment.bookingId || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                      {payment.amount?.toFixed(2) || 0} جنيه
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 text-xs font-medium rounded-full ${getMethodColor(payment.method)}`}>
                        {getMethodLabel(payment.method)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">{payment.reference || '-'}</td>
                    <td className="px-6 py-4 text-sm">{payment.notes || '-'}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <button
                        onClick={() => {
                          if (window.confirm('هل أنت متأكد من الحذف؟')) {
                            deleteMutation.mutate(payment.id);
                          }
                        }}
                        className="text-red-600 hover:text-red-800 p-1"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};


