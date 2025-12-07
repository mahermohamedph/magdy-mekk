import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Users,
  TrendingUp,
  Calendar,
  Award,
  Target,
  DollarSign,
  PhoneCall,
  CheckCircle,
  BarChart3,
} from 'lucide-react';
import dayjs from 'dayjs';

export const AdminSalesMonitor = () => {
  const [dateFrom, setDateFrom] = useState(dayjs().startOf('month').format('YYYY-MM-DD'));
  const [dateTo, setDateTo] = useState(dayjs().format('YYYY-MM-DD'));

  const { data: adminStatsData, isLoading } = useQuery({
    queryKey: ['admin-sales-stats', dateFrom, dateTo],
    queryFn: async () => {
      const response = await api.get('/sales/admin/stats', {
        params: { from: dateFrom, to: dateTo },
      });
      return response.data.data;
    },
  });

  const overallTotals = adminStatsData?.overallTotals || {};
  const usersStats = adminStatsData?.usersStats || [];

  // Sort users by bookings created
  const sortedUsers = [...usersStats].sort((a, b) => b.stats.bookingsCreated - a.stats.bookingsCreated);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-red-600 to-pink-600 p-8 rounded-2xl shadow-lg text-white">
        <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
          <Award className="w-10 h-10" />
          👑 مراقبة أداء المبيعات
        </h1>
        <p className="text-xl text-red-100">لوحة تحكم شاملة لمتابعة أداء فريق المبيعات</p>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-md flex items-center gap-4">
        <Calendar className="w-5 h-5 text-gray-500" />
        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="px-3 py-2 border rounded-lg" />
        <span>إلى</span>
        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="px-3 py-2 border rounded-lg" />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-red-600"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl shadow-lg text-white">
              <Users className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">إجمالي العملاء المسحوبين</p>
              <p className="text-4xl font-bold">{overallTotals.leadsPulled || 0}</p>
            </div>
            <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl shadow-lg text-white">
              <PhoneCall className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">إجمالي المكالمات</p>
              <p className="text-4xl font-bold">{overallTotals.callsMade || 0}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-xl shadow-lg text-white">
              <CheckCircle className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">إجمالي الحجوزات</p>
              <p className="text-4xl font-bold">{overallTotals.bookingsCreated || 0}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-6 rounded-xl shadow-lg text-white">
              <DollarSign className="w-8 h-8 mb-2 opacity-80" />
              <p className="text-sm opacity-90">إجمالي الإيرادات</p>
              <p className="text-3xl font-bold">{(overallTotals.totalRevenue || 0).toLocaleString()}</p>
              <p className="text-xs opacity-90">جنيه</p>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="p-6 bg-gradient-to-r from-gray-50 to-gray-100 border-b">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-indigo-600" />
                أداء الموظفين
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="px-4 py-3 text-right text-sm font-bold">#</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">الموظف</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">عملاء نشطين</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">مسحوب</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">مكالمات</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">حجوزات</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">معدل التحويل</th>
                    <th className="px-4 py-3 text-right text-sm font-bold">إيرادات</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sortedUsers.map((userStat: any, index: number) => {
                    const convRate = userStat.stats.callsMade > 0 
                      ? ((userStat.stats.bookingsCreated / userStat.stats.callsMade) * 100).toFixed(1) 
                      : 0;
                    
                    return (
                      <tr key={userStat.user.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-bold text-gray-600">{index + 1}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {index === 0 && <Award className="w-5 h-5 text-yellow-500" />}
                            <span className="font-bold">{userStat.user.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-bold text-indigo-600">{userStat.activeLeadsCount}</td>
                        <td className="px-4 py-3 font-bold">{userStat.stats.leadsPulled}</td>
                        <td className="px-4 py-3 font-bold">{userStat.stats.callsMade}</td>
                        <td className="px-4 py-3 font-bold text-green-600">{userStat.stats.bookingsCreated}</td>
                        <td className="px-4 py-3">
                          <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                            Number(convRate) >= 30 ? 'bg-green-100 text-green-800' :
                            Number(convRate) >= 15 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {convRate}%
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-purple-600">{userStat.stats.totalRevenue.toLocaleString()} ج</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
