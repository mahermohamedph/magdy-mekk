import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  TrendingUp,
  Users,
  PhoneCall,
  CheckCircle,
  XCircle,
  Calendar,
  DollarSign,
  Target,
  Award,
  BarChart3,
  Building2,
  Clock,
} from 'lucide-react';
import dayjs from 'dayjs';

export const SalesDashboard = () => {
  const [dateFrom, setDateFrom] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));

  const { data: statsData, isLoading } = useQuery({
    queryKey: ['my-stats', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/sales/my-stats', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data;
    },
  });

  const stats = statsData?.totals || {};
  const conversionRate = stats.callsMade > 0 ? ((stats.bookingsCreated / stats.callsMade) * 100).toFixed(1) : 0;
  const answerRate = stats.callsMade > 0 ? ((stats.callsAnswered / stats.callsMade) * 100).toFixed(1) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-8 rounded-2xl shadow-lg text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
              <BarChart3 className="w-10 h-10" />
              📊 لوحة الإحصائيات
            </h1>
            <p className="text-xl text-purple-100">تتبع أدائك ونتائجك</p>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-md flex items-center gap-4">
        <Calendar className="w-5 h-5 text-gray-500" />
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 border rounded-lg" />
        <span>إلى</span>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 border rounded-lg" />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl shadow-lg text-white">
              <Users className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">عملاء مسحوبين</p>
              <p className="text-4xl font-bold">{stats.leadsPulled || 0}</p>
            </div>
            <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl shadow-lg text-white">
              <PhoneCall className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">مكالمات</p>
              <p className="text-4xl font-bold">{stats.callsMade || 0}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-xl shadow-lg text-white">
              <CheckCircle className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">حجوزات</p>
              <p className="text-4xl font-bold">{stats.bookingsCreated || 0}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-6 rounded-xl shadow-lg text-white">
              <DollarSign className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">الإيرادات</p>
              <p className="text-4xl font-bold">{(stats.totalRevenue || 0).toLocaleString()}</p>
              <p className="text-xs opacity-90">جنيه</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow-md">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-600" />
                معدلات الأداء
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                  <span className="font-bold text-gray-700">معدل التحويل</span>
                  <span className="text-2xl font-bold text-green-600">{conversionRate}%</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <span className="font-bold text-gray-700">معدل الرد</span>
                  <span className="text-2xl font-bold text-blue-600">{answerRate}%</span>
                </div>
                <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                  <span className="font-bold text-gray-700">متوسط قيمة الحجز</span>
                  <span className="text-2xl font-bold text-purple-600">
                    {stats.bookingsCreated > 0 ? Math.round(stats.totalRevenue / stats.bookingsCreated).toLocaleString() : 0} ج
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-xl shadow-md">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-indigo-600" />
                نتائج المكالمات
              </h3>
              <div className="space-y-3">
                {[
                  { label: 'تم الحجز', count: stats.bookingsCreated || 0, color: 'green', icon: CheckCircle },
                  { label: 'سيزور المكتب', count: stats.willVisitOffice || 0, color: 'blue', icon: Building2 },
                  { label: 'مكالمة لاحقة', count: stats.callLater || 0, color: 'yellow', icon: Clock },
                  { label: 'لم يرد', count: stats.callsNoAnswer || 0, color: 'orange', icon: XCircle },
                  { label: 'غير مهتم', count: stats.notInterested || 0, color: 'red', icon: XCircle },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={idx} className={`flex items-center justify-between p-3 bg-${item.color}-50 rounded-lg`}>
                      <div className="flex items-center gap-2">
                        <Icon className={`w-5 h-5 text-${item.color}-600`} />
                        <span className="font-bold text-gray-700">{item.label}</span>
                      </div>
                      <span className={`text-xl font-bold text-${item.color}-600`}>{item.count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-lg font-bold mb-4">الإحصائيات اليومية</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-4 py-3 text-right text-sm font-bold">التاريخ</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">مسحوب</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">مكالمات</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">حجوزات</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">إيرادات</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {statsData?.dailyStats?.map((dayStat: any) => (
                    <tr key={dayStat.statsDate} className="hover:bg-gray-50">
                      <td className="px-4 py-3">{dayjs(dayStat.statsDate).format('DD/MM/YYYY')}</td>
                      <td className="px-4 py-3 font-bold">{dayStat.leadsPulled}</td>
                      <td className="px-4 py-3 font-bold">{dayStat.callsMade}</td>
                      <td className="px-4 py-3 font-bold text-green-600">{dayStat.bookingsCreated}</td>
                      <td className="px-4 py-3 font-bold text-purple-600">{dayStat.totalRevenue.toLocaleString()} ج</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
