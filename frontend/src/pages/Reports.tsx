import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  FileText,
  Calendar,
  DollarSign,
  Users,
  TrendingUp,
  Download,
  Filter,
  BarChart3,
  PieChart,
  MapPin,
  CreditCard,
} from 'lucide-react';
import dayjs from 'dayjs';

export const Reports = () => {
  const [activeReport, setActiveReport] = useState<'bookings' | 'payments' | 'customers' | 'revenue' | 'destinations'>('bookings');
  const [dateFrom, setDateFrom] = useState(dayjs().subtract(1, 'month').format('YYYY-MM-DD'));
  const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));

  // Bookings Report
  const { data: bookingsReport, isLoading: bookingsLoading } = useQuery({
    queryKey: ['reports-bookings', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/reports/bookings', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data;
    },
    enabled: activeReport === 'bookings',
  });

  // Payments Report
  const { data: paymentsReport, isLoading: paymentsLoading } = useQuery({
    queryKey: ['reports-payments', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/reports/payments', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data;
    },
    enabled: activeReport === 'payments',
  });

  // Customers Report
  const { data: customersReport, isLoading: customersLoading } = useQuery({
    queryKey: ['reports-customers', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/reports/customers', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data;
    },
    enabled: activeReport === 'customers',
  });

  // Revenue Report
  const { data: revenueReport, isLoading: revenueLoading } = useQuery({
    queryKey: ['reports-revenue', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/reports/revenue', {
        params: { from: dateFrom, to: dateTo, groupBy: 'month' },
      });
      return response.data.data;
    },
    enabled: activeReport === 'revenue',
  });

  // Destinations Report
  const { data: destinationsReport, isLoading: destinationsLoading } = useQuery({
    queryKey: ['reports-destinations', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/reports/destinations', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data;
    },
    enabled: activeReport === 'destinations',
  });

  const exportToCSV = (reportName: string, data: any[]) => {
    if (!data || data.length === 0) {
      return;
    }

    const headers = Object.keys(data[0]).join(',');
    const rows = data.map(row => Object.values(row).join(',')).join('\n');
    const csv = `${headers}\n${rows}`;

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${reportName}_${dateFrom}_${dateTo}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-l from-blue-50 to-white p-6 rounded-2xl shadow-md border-r-4 border-blue-500">
        <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
          <BarChart3 className="w-10 h-10 text-blue-600" />
          📊 التقارير الشاملة
        </h1>
        <p className="text-gray-600">تقارير تفصيلية وإحصائيات شاملة لجميع عمليات الشركة</p>
      </div>

      {/* Date Filter */}
      <div className="bg-white rounded-xl shadow-md p-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-500" />
            <span className="font-medium">الفترة:</span>
          </div>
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
      </div>

      {/* Report Tabs */}
      <div className="bg-white rounded-xl shadow-md p-2 flex gap-2 overflow-x-auto">
        <button
          onClick={() => setActiveReport('bookings')}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeReport === 'bookings'
              ? 'bg-gradient-to-l from-blue-500 to-blue-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <Calendar className="w-5 h-5" />
          تقرير الحجوزات
        </button>
        <button
          onClick={() => setActiveReport('payments')}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeReport === 'payments'
              ? 'bg-gradient-to-l from-green-500 to-green-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <CreditCard className="w-5 h-5" />
          تقرير المدفوعات
        </button>
        <button
          onClick={() => setActiveReport('customers')}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeReport === 'customers'
              ? 'bg-gradient-to-l from-purple-500 to-purple-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <Users className="w-5 h-5" />
          تقرير العملاء
        </button>
        <button
          onClick={() => setActiveReport('revenue')}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeReport === 'revenue'
              ? 'bg-gradient-to-l from-orange-500 to-orange-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <TrendingUp className="w-5 h-5" />
          تقرير الإيرادات
        </button>
        <button
          onClick={() => setActiveReport('destinations')}
          className={`flex items-center gap-2 px-4 py-3 rounded-lg font-medium whitespace-nowrap transition-all ${
            activeReport === 'destinations'
              ? 'bg-gradient-to-l from-pink-500 to-pink-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <MapPin className="w-5 h-5" />
          تقرير الوجهات
        </button>
      </div>

      {/* Bookings Report */}
      {activeReport === 'bookings' && (
        <div className="space-y-6">
          {bookingsLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">عدد الحجوزات</p>
                  <p className="text-4xl font-bold">{bookingsReport?.summary.count || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">إجمالي الإيرادات</p>
                  <p className="text-4xl font-bold">{bookingsReport?.summary.totalRevenue?.toFixed(0) || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">المدفوع</p>
                  <p className="text-4xl font-bold">{bookingsReport?.summary.totalPaid?.toFixed(0) || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">المتبقي</p>
                  <p className="text-4xl font-bold">{bookingsReport?.summary.totalRemaining?.toFixed(0) || 0}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold">تفاصيل الحجوزات</h3>
                  <button
                    onClick={() => exportToCSV('bookings', bookingsReport?.bookings || [])}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    <Download className="w-5 h-5" />
                    تصدير CSV
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-4 py-3 text-right text-xs font-medium">كود الحجز</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">العميل</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">الوجهة</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">التاريخ</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">الإجمالي</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">المدفوع</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">المتبقي</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {bookingsReport?.bookings.slice(0, 50).map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-medium text-primary-600">
                            {item.booking.bookingCode}
                          </td>
                          <td className="px-4 py-3 text-sm">{item.customer?.name}</td>
                          <td className="px-4 py-3 text-sm">{item.booking.location}</td>
                          <td className="px-4 py-3 text-sm">{item.booking.tripDate}</td>
                          <td className="px-4 py-3 text-sm font-bold">{item.booking.totalPrice}</td>
                          <td className="px-4 py-3 text-sm text-green-600">{item.booking.paidAmount}</td>
                          <td className="px-4 py-3 text-sm text-red-600">{item.booking.remainingAmount}</td>
                          <td className="px-4 py-3 text-sm">
                            <span className="px-2 py-1 bg-gray-100 rounded text-xs">
                              {item.booking.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Payments Report */}
      {activeReport === 'payments' && (
        <div className="space-y-6">
          {paymentsLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">عدد المدفوعات</p>
                  <p className="text-4xl font-bold">{paymentsReport?.summary.count || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">إجمالي المدفوعات</p>
                  <p className="text-4xl font-bold">{paymentsReport?.summary.totalAmount?.toFixed(0) || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">متوسط المدفوعة</p>
                  <p className="text-4xl font-bold">
                    {paymentsReport?.summary.count > 0
                      ? (paymentsReport.summary.totalAmount / paymentsReport.summary.count).toFixed(0)
                      : 0}
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-bold mb-4">المدفوعات حسب الطريقة</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(paymentsReport?.summary.byMethod || {}).map(([method, data]: any, idx) => (
                    <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-2xl font-bold text-green-600">{data.total?.toFixed(0)}</p>
                      <p className="text-sm text-gray-600 mt-1">{method} ({data.count})</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold">تفاصيل المدفوعات</h3>
                  <button
                    onClick={() => exportToCSV('payments', paymentsReport?.payments || [])}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    <Download className="w-5 h-5" />
                    تصدير CSV
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-4 py-3 text-right text-xs font-medium">التاريخ</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">العميل</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">كود الحجز</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">المبلغ</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">الطريقة</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">المرجع</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {paymentsReport?.payments.slice(0, 50).map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm">{item.payment.date}</td>
                          <td className="px-4 py-3 text-sm">{item.customer?.name}</td>
                          <td className="px-4 py-3 text-sm font-medium text-primary-600">
                            {item.booking?.bookingCode}
                          </td>
                          <td className="px-4 py-3 text-sm font-bold text-green-600">
                            {item.payment.amount}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs">
                              {item.payment.method}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">{item.payment.reference || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Customers Report */}
      {activeReport === 'customers' && (
        <div className="space-y-6">
          {customersLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">عدد العملاء</p>
                  <p className="text-4xl font-bold">{customersReport?.summary.count || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">إجمالي الحجوزات</p>
                  <p className="text-4xl font-bold">{customersReport?.summary.totalBookings || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">إجمالي الإيرادات</p>
                  <p className="text-4xl font-bold">{customersReport?.summary.totalRevenue?.toFixed(0) || 0}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-xl font-bold">تفاصيل العملاء</h3>
                  <button
                    onClick={() => exportToCSV('customers', customersReport?.customers || [])}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    <Download className="w-5 h-5" />
                    تصدير CSV
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-4 py-3 text-right text-xs font-medium">الاسم</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">الهاتف</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">عدد الحجوزات</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">إجمالي الإنفاق</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">المدفوع</th>
                        <th className="px-4 py-3 text-right text-xs font-medium">آخر حجز</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {customersReport?.customers.slice(0, 50).map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm font-medium">{item.customer.name}</td>
                          <td className="px-4 py-3 text-sm">{item.customer.phone1}</td>
                          <td className="px-4 py-3 text-sm font-bold text-blue-600">
                            {item.bookingsCount}
                          </td>
                          <td className="px-4 py-3 text-sm font-bold text-green-600">
                            {item.totalSpent?.toFixed(0)}
                          </td>
                          <td className="px-4 py-3 text-sm">{item.totalPaid?.toFixed(0)}</td>
                          <td className="px-4 py-3 text-sm">{item.lastBookingDate || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Revenue Report */}
      {activeReport === 'revenue' && (
        <div className="space-y-6">
          {revenueLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">إجمالي الإيرادات</p>
                  <p className="text-4xl font-bold">{revenueReport?.summary.totalRevenue?.toFixed(0) || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">المدفوع</p>
                  <p className="text-4xl font-bold">{revenueReport?.summary.totalPaid?.toFixed(0) || 0}</p>
                </div>
                <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">المتبقي</p>
                  <p className="text-4xl font-bold">{revenueReport?.summary.totalRemaining?.toFixed(0) || 0}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-bold mb-4">الإيرادات حسب الفترة</h3>
                <div className="space-y-3">
                  {revenueReport?.periods.map((period: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-bold text-lg">{period.period}</p>
                        <p className="text-sm text-gray-600">{period.count} حجز</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-600 text-xl">{period.totalRevenue?.toFixed(0)}</p>
                        <p className="text-sm text-gray-600">
                          مدفوع: {period.totalPaid?.toFixed(0)} | متبقي: {period.totalRemaining?.toFixed(0)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Destinations Report */}
      {activeReport === 'destinations' && (
        <div className="space-y-6">
          {destinationsLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-bold mb-4">إحصائيات الوجهات</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {destinationsReport?.map((dest: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-6 bg-gradient-to-br from-pink-50 to-white rounded-xl border-2 border-pink-200 hover:border-pink-400 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <MapPin className="w-8 h-8 text-pink-600" />
                        <span className="text-3xl font-bold text-pink-600">{dest.count}</span>
                      </div>
                      <h4 className="font-bold text-xl mb-2">{dest.location}</h4>
                      <div className="space-y-1 text-sm">
                        <p>
                          <span className="text-gray-600">إجمالي الإيرادات:</span>{' '}
                          <strong className="text-green-600">{dest.totalRevenue?.toFixed(0)} جنيه</strong>
                        </p>
                        <p>
                          <span className="text-gray-600">متوسط السعر:</span>{' '}
                          <strong>{dest.avgPrice?.toFixed(0)} جنيه</strong>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
