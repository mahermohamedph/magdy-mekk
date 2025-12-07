import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Percent, Download, Calendar, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';

export const Commissions = () => {
  const [dateFrom, setDateFrom] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));
  const [modeFilter, setModeFilter] = useState('');
  const [partnerFilter, setPartnerFilter] = useState('');

  const { data: commissions, isLoading } = useQuery({
    queryKey: ['commissions', dateFrom, dateTo, modeFilter, partnerFilter],
    queryFn: async () => {
      const params: any = { from: dateFrom, to: dateTo };
      if (modeFilter) params.mode = modeFilter;
      if (partnerFilter) params.partnerId = partnerFilter;
      const response = await api.get('/commissions', { params });
      return response.data.data;
    },
  });

  const { data: partners } = useQuery({
    queryKey: ['partners-all'],
    queryFn: async () => {
      const response = await api.get('/partners');
      return response.data.data;
    },
  });

  const { data: summary } = useQuery({
    queryKey: ['commissions-summary', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/commissions/summary', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data;
    },
  });

  const handleExport = () => {
    if (!commissions || commissions.length === 0) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }

    const csvContent = [
      ['الشريك', 'الحجز', 'الوضع', 'الأساس', 'النسبة/المبلغ', 'العمولة', 'مسددة'],
      ...commissions.map((c: any) => [
        c.partner?.name || '',
        c.booking?.bookingCode || '',
        c.mode === 'in' ? 'داخلة لنا' : 'خارجة منا',
        c.basis === 'percent' ? 'نسبة' : 'ثابت',
        c.rate,
        c.amount,
        c.isSettled ? 'نعم' : 'لا',
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `commissions_${dateFrom}_${dateTo}.csv`;
    link.click();
    toast.success('تم تصدير الملف بنجاح');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Percent className="w-8 h-8 text-primary-600" />
          <h1 className="text-3xl font-bold">العمولات</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8" />
            <span className="text-sm opacity-90">عمولات داخلة</span>
          </div>
          <div className="text-3xl font-bold">{summary?.totalIn?.toFixed(2) || 0}</div>
          <div className="text-sm opacity-90 mt-1">جنيه</div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-6 rounded-xl shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <TrendingDown className="w-8 h-8" />
            <span className="text-sm opacity-90">عمولات خارجة</span>
          </div>
          <div className="text-3xl font-bold">{summary?.totalOut?.toFixed(2) || 0}</div>
          <div className="text-sm opacity-90 mt-1">جنيه</div>
        </div>

        <div
          className={`bg-gradient-to-br ${
            (summary?.net || 0) >= 0
              ? 'from-blue-500 to-blue-600'
              : 'from-orange-500 to-orange-600'
          } text-white p-6 rounded-xl shadow-lg`}
        >
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="w-8 h-8" />
            <span className="text-sm opacity-90">الصافي</span>
          </div>
          <div className="text-3xl font-bold">{summary?.net?.toFixed(2) || 0}</div>
          <div className="text-sm opacity-90 mt-1">جنيه</div>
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

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">كل الأوضاع</option>
            <option value="in">داخلة لنا</option>
            <option value="out">خارجة منا</option>
          </select>

          <select
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            className="px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">كل الشركاء</option>
            {partners?.map((partner: any) => (
              <option key={partner.id} value={partner.id}>
                {partner.name}
              </option>
            ))}
          </select>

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
      ) : commissions?.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <Percent className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا توجد عمولات</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    الشريك
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    الحجز
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    الوضع
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    الأساس
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    النسبة/المبلغ
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    العمولة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    مسددة
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {commissions?.map((commission: any) => (
                  <tr key={commission.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium">
                      {commission.partner?.name || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {commission.booking?.bookingCode || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 text-xs font-medium rounded-full ${
                          commission.mode === 'in'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {commission.mode === 'in' ? 'داخلة لنا' : 'خارجة منا'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {commission.basis === 'percent' ? 'نسبة مئوية' : 'مبلغ ثابت'}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium">
                      {commission.rate}
                      {commission.basis === 'percent' ? '%' : ' جنيه'}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-green-600">
                      {commission.amount.toFixed(2)} جنيه
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 text-xs font-medium rounded-full ${
                          commission.isSettled
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {commission.isSettled ? 'مسددة' : 'معلقة'}
                      </span>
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



