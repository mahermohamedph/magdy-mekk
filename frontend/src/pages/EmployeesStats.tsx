import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Users,
  TrendingUp,
  DollarSign,
  Award,
  Target,
  Phone,
  CheckCircle,
  Calendar,
  BarChart3,
  Trophy,
  Eye
} from 'lucide-react';
import { EmployeeDetailsModal } from '@/components/EmployeeDetailsModal';

export const EmployeesStats = () => {
  const [selectedEmployee, setSelectedEmployee] = useState<{ id: number; name: string } | null>(null);

  const { data: statsData, isLoading } = useQuery({
    queryKey: ['employees-stats'],
    queryFn: async () => {
      const response = await api.get('/employees-stats');
      return response.data.data || [];
    },
    refetchInterval: 60000,
  });

  const employees = statsData || [];

  // Calculate totals
  const totals = employees.reduce(
    (acc: any, emp: any) => ({
      leadsAssigned: acc.leadsAssigned + emp.stats.leadsAssigned,
      leadsContacted: acc.leadsContacted + emp.stats.leadsContacted,
      leadsConverted: acc.leadsConverted + emp.stats.leadsConverted,
      bookingsCreated: acc.bookingsCreated + emp.stats.bookingsCreated,
      totalRevenue: acc.totalRevenue + emp.stats.totalRevenue,
    }),
    { leadsAssigned: 0, leadsContacted: 0, leadsConverted: 0, bookingsCreated: 0, totalRevenue: 0 }
  );

  const averageConversionRate =
    employees.length > 0
      ? employees.reduce((sum: number, emp: any) => sum + emp.stats.conversionRate, 0) / employees.length
      : 0;

  // Find top performer
  const topPerformer = employees.length > 0 ? employees[0] : null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-primary-600 mb-4"></div>
          <p className="text-gray-600">جاري تحميل إحصائيات الموظفين...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="bg-gradient-to-l from-indigo-500 to-indigo-600 p-8 rounded-2xl shadow-lg text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-5xl font-bold mb-2 flex items-center gap-3">
              <Trophy className="w-12 h-12" />
              📊 إحصائيات الموظفين
            </h1>
            <p className="text-xl text-indigo-100">
              أداء الموظفين والإنجازات - Admin Only
            </p>
          </div>
          <div className="text-6xl">👥</div>
        </div>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">إجمالي Leads</p>
          <p className="text-3xl font-bold">{totals.leadsAssigned}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Phone className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">تم التواصل</p>
          <p className="text-3xl font-bold">{totals.leadsContacted}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">تم التحويل</p>
          <p className="text-3xl font-bold">{totals.leadsConverted}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Calendar className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">إجمالي الحجوزات</p>
          <p className="text-3xl font-bold">{totals.bookingsCreated}</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <DollarSign className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">إجمالي الإيرادات</p>
          <p className="text-3xl font-bold">{(totals.totalRevenue / 1000).toFixed(0)}K</p>
        </div>
      </div>

      {/* Top Performer */}
      {topPerformer && (
        <div className="bg-gradient-to-r from-yellow-400 to-yellow-500 p-6 rounded-xl shadow-lg text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Trophy className="w-16 h-16" />
              <div>
                <p className="text-sm opacity-90">🏆 أفضل موظف</p>
                <h2 className="text-3xl font-bold">{topPerformer.employeeName}</h2>
                <p className="text-sm">{topPerformer.role}</p>
              </div>
            </div>
            <div className="text-center">
              <p className="text-sm opacity-90">الإيرادات</p>
              <p className="text-4xl font-bold">{topPerformer.stats.totalRevenue.toLocaleString('ar-EG')} ج</p>
            </div>
          </div>
        </div>
      )}

      {/* Employees Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b">
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="w-6 h-6" />
            تفاصيل أداء الموظفين
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  #
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  الموظف
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  الدور
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  Leads محولة ليه
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  Leads اتصلت بها
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  Leads مكتملة بيه
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  معدل التحويل
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  الحجوزات
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  الإيرادات
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  الشهر الحالي
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {employees.map((employee: any, index: number) => (
                <tr
                  key={employee.employeeId}
                  className="hover:bg-indigo-50 transition-colors cursor-pointer group"
                  onClick={() => setSelectedEmployee({ id: employee.employeeId, name: employee.employeeName })}
                >
                  <td className="px-6 py-4">
                    <span className="font-bold text-lg text-gray-600">#{index + 1}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                        <span className="text-indigo-600 font-bold">
                          {employee.employeeName.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-bold text-gray-900">{employee.employeeName}</p>
                        <p className="text-sm text-gray-500">{employee.employeeEmail}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-bold">
                      {employee.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-blue-500" />
                      <span className="font-bold">{employee.stats.leadsAssigned}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-purple-500" />
                      <span className="font-bold">{employee.stats.leadsContacted}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      <span className="font-bold text-green-600">{employee.stats.leadsConverted}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2 w-20">
                        <div
                          className={`h-2 rounded-full ${
                            employee.stats.conversionRate >= 50
                              ? 'bg-green-500'
                              : employee.stats.conversionRate >= 25
                              ? 'bg-yellow-500'
                              : 'bg-red-500'
                          }`}
                          style={{ width: `${employee.stats.conversionRate}%` }}
                        ></div>
                      </div>
                      <span className="font-bold text-sm">{employee.stats.conversionRate}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-orange-500" />
                      <span className="font-bold">{employee.stats.bookingsCreated}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-green-500" />
                      <span className="font-bold text-green-600">
                        {employee.stats.totalRevenue.toLocaleString('ar-EG')} ج
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="bg-blue-50 p-2 rounded-lg">
                      <p className="text-xs text-blue-700">
                        {employee.stats.thisMonth.bookings} حجز
                      </p>
                      <p className="text-xs font-bold text-blue-900">
                        {(employee.stats.thisMonth.revenue / 1000).toFixed(1)}K ج
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEmployee({ id: employee.employeeId, name: employee.employeeName });
                      }}
                      className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all transform group-hover:scale-105"
                      title="عرض التفاصيل"
                    >
                      <Eye className="w-4 h-4" />
                      <span className="text-xs font-bold">تفاصيل</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-md border-r-4 border-blue-400">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 className="w-8 h-8 text-blue-500" />
            <h3 className="text-xl font-bold text-gray-800">معدل التحويل العام</h3>
          </div>
          <p className="text-4xl font-bold text-blue-600">{averageConversionRate.toFixed(1)}%</p>
          <p className="text-sm text-gray-500 mt-2">
            من إجمالي {totals.leadsAssigned} عميل محتمل
          </p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md border-r-4 border-green-400">
          <div className="flex items-center gap-3 mb-4">
            <TrendingUp className="w-8 h-8 text-green-500" />
            <h3 className="text-xl font-bold text-gray-800">متوسط الإيرادات</h3>
          </div>
          <p className="text-4xl font-bold text-green-600">
            {employees.length > 0
              ? (totals.totalRevenue / employees.length).toLocaleString('ar-EG', {
                  maximumFractionDigits: 0,
                })
              : 0}{' '}
            ج
          </p>
          <p className="text-sm text-gray-500 mt-2">لكل موظف</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-md border-r-4 border-orange-400">
          <div className="flex items-center gap-3 mb-4">
            <Award className="w-8 h-8 text-orange-500" />
            <h3 className="text-xl font-bold text-gray-800">متوسط الحجوزات</h3>
          </div>
          <p className="text-4xl font-bold text-orange-600">
            {employees.length > 0 ? Math.round(totals.bookingsCreated / employees.length) : 0}
          </p>
          <p className="text-sm text-gray-500 mt-2">لكل موظف</p>
        </div>
      </div>

      {/* Employee Details Modal */}
      {selectedEmployee && (
        <EmployeeDetailsModal
          employeeId={selectedEmployee.id}
          employeeName={selectedEmployee.name}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
};


