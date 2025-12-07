import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import {
  Calendar,
  DollarSign,
  Users,
  Package,
  AlertCircle,
  TrendingUp,
  ArrowRight,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Activity,
  Zap,
  BarChart3,
  Briefcase,
  MapPin,
  Plus,
  LayoutDashboard,
  Trophy,
  Star,
  Award,
} from 'lucide-react';
import type { DashboardStats } from '@tourism/shared-types';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ar';

dayjs.extend(relativeTime);
dayjs.locale('ar');

export const Dashboard = () => {
  const navigate = useNavigate();

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: async () => {
      const response = await api.get<{ success: boolean; data: DashboardStats }>(
        '/dashboard/stats'
      );
      return response.data.data;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Get recent activities
  const { data: recentBookingsData } = useQuery({
    queryKey: ['recent-bookings'],
    queryFn: async () => {
      const response = await api.get('/bookings', { params: { page: 1, pageSize: 5 } });
      return response.data.data || [];
    },
    refetchInterval: 30000,
  });

  // Get alerts
  const { data: alerts } = useQuery({
    queryKey: ['dashboard-alerts'],
    queryFn: async () => {
      const response = await api.get('/dashboard/alerts');
      return response.data.data || [];
    },
    refetchInterval: 60000, // Refresh every minute
  });

  // Get top sales employee of the month
  const { data: topSalesEmployee } = useQuery({
    queryKey: ['top-sales-employee'],
    queryFn: async () => {
      try {
        const response = await api.get('/employees-stats/top-performer');
        return response.data.data;
      } catch {
        return null;
      }
    },
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-4 border-gold-500 mb-4"></div>
          <p className="text-xl text-primary-700 font-semibold">جاري تحميل لوحة التحكم...</p>
        </div>
      </div>
    );
  }

  const recentBookings = Array.isArray(recentBookingsData) ? recentBookingsData : [];
  const avgBookingValue = (stats?.todayBookings || 0) > 0
    ? (stats?.todayRevenue || 0) / (stats?.todayBookings || 1)
    : 0;

  const mainCards = [
    {
      title: 'حجوزات اليوم',
      value: stats?.todayBookings || 0,
      icon: Calendar,
      color: 'from-primary-600 to-primary-700',
      bgColor: 'bg-primary-50',
      textColor: 'text-primary-700',
      action: () => navigate('/bookings'),
    },
    {
      title: 'إيرادات اليوم',
      value: `${(stats?.todayRevenue || 0).toLocaleString('ar-EG')} ج`,
      icon: DollarSign,
      color: 'from-gold-500 to-gold-600',
      bgColor: 'bg-gold-50',
      textColor: 'text-gold-700',
      action: () => navigate('/payments'),
    },
    {
      title: 'مدفوعات معلقة',
      value: stats?.pendingPayments || 0,
      icon: AlertCircle,
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-50',
      textColor: 'text-yellow-700',
      urgent: (stats?.pendingPayments || 0) > 0,
      action: () => navigate('/bookings'),
    },
    {
      title: 'عملاء جدد',
      value: (stats as any)?.newCustomers || 0,
      icon: Users,
      color: 'from-success-500 to-success-600',
      bgColor: 'bg-success-50',
      textColor: 'text-success-700',
      action: () => navigate('/customers'),
    },
    {
      title: 'رحلات قادمة',
      value: stats?.upcomingTrips || 0,
      icon: TrendingUp,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
      action: () => navigate('/upcoming'),
    },
  ];

  const secondaryCards = [
    {
      title: 'إجمالي العملاء',
      value: stats?.totalCustomers || 0,
      icon: Users,
      color: 'text-indigo-600',
      path: '/customers',
    },
    {
      title: 'باكيدجات نشطة',
      value: stats?.activePackages || 0,
      icon: Package,
      color: 'text-pink-600',
      path: '/packages',
    },
    {
      title: 'شركاء نشطين',
      value: (stats as any)?.activePartners || 0,
      icon: Briefcase,
      color: 'text-cyan-600',
      path: '/partners',
    },
    {
      title: 'وجهات متاحة',
      value: (stats as any)?.destinations || (stats as any)?.destinationStats || 0,
      icon: MapPin,
      color: 'text-orange-600',
      path: '/packages',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Professional Header - Clean Enterprise Design */}
      <div className="bg-primary-900 p-8 rounded-xl shadow-prominent text-white relative overflow-hidden">
        {/* Subtle accent line */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500"></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2 flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg bg-gold-500 flex items-center justify-center shadow-lg">
                  <LayoutDashboard className="w-6 h-6 text-white" />
                </div>
                لوحة التحكم
              </h1>
              <p className="text-primary-200 flex items-center gap-2 font-medium">
                <Clock className="w-4 h-4" />
                {dayjs().format('dddd، D MMMM YYYY')}
              </p>
            </div>
          </div>

          {/* Professional Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg border border-white/10">
              <div className="text-xs text-primary-300 mb-1 font-medium">إشعارات غير مقروءة</div>
              <div className="text-2xl font-bold text-white">{stats?.unreadNotifications || 0}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg border border-white/10">
              <div className="text-xs text-primary-300 mb-1 font-medium">متوسط قيمة الحجز</div>
              <div className="text-2xl font-bold text-white">{avgBookingValue.toLocaleString('ar-EG', { maximumFractionDigits: 0 })} ج.م</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg border border-white/10">
              <div className="text-xs text-primary-300 mb-1 font-medium">حجوزات اليوم</div>
              <div className="text-2xl font-bold text-white">{stats?.todayBookings || 0}</div>
            </div>
            <div className="bg-white/10 backdrop-blur-sm p-4 rounded-lg border border-white/10">
              <div className="text-xs text-primary-300 mb-1 font-medium">إيرادات اليوم</div>
              <div className="text-2xl font-bold text-gold-400">{(stats?.todayRevenue || 0).toLocaleString('ar-EG', { maximumFractionDigits: 0 })} ج.م</div>
            </div>
          </div>
        </div>
      </div>

      {/* Alerts Section */}
      {alerts && alerts.length > 0 && (
        <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-red-200 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <AlertTriangle className="w-6 h-6 text-red-600 animate-pulse" />
            <h2 className="text-xl font-bold text-red-800">⚠️ تنبيهات عاجلة</h2>
            <span className="bg-red-500 text-white px-3 py-1 rounded-full text-sm font-bold">
              {alerts.length}
            </span>
          </div>
          <div className="space-y-2">
            {alerts.slice(0, 3).map((alert: any, idx: number) => (
              <div key={idx} className="flex items-center justify-between bg-white p-3 rounded-lg shadow-sm">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600" />
                  <span className="text-sm font-medium">{alert.message}</span>
                </div>
                <button
                  onClick={() => navigate(alert.action)}
                  className="text-primary-600 hover:text-primary-700 text-sm font-bold"
                >
                  عرض <ArrowRight className="w-4 h-4 inline" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 🏆 Best Sales Employee Recognition */}
      {topSalesEmployee && (
        <div className="bg-white rounded-xl shadow-card overflow-hidden border border-gold-200">
          <div className="flex items-center">
            {/* Gold accent */}
            <div className="w-2 bg-gradient-to-b from-gold-400 to-gold-600 self-stretch"></div>

            <div className="flex-1 p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                {/* Trophy Icon */}
                <div className="w-14 h-14 rounded-xl bg-gold-500 flex items-center justify-center shadow-lg">
                  <Trophy className="w-7 h-7 text-white" />
                </div>

                {/* Employee Info */}
                <div>
                  <p className="text-xs font-semibold text-gold-600 uppercase tracking-wide mb-1">
                    أفضل موظف مبيعات هذا الشهر
                  </p>
                  <h3 className="text-xl font-bold text-slate-900">{topSalesEmployee.name}</h3>
                  <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span className="font-medium">{topSalesEmployee.bookingsCount || 0} حجز</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4 text-slate-400" />
                      <span className="font-medium">{(topSalesEmployee.totalRevenue || 0).toLocaleString()} ج.م</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Award Badge */}
              <div className="hidden md:flex items-center gap-2 bg-gold-50 px-4 py-2 rounded-lg border border-gold-200">
                <Award className="w-6 h-6 text-gold-600" />
                <span className="text-sm font-semibold text-gold-700">متميز</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {mainCards.map((card, index) => (
          <div
            key={index}
            onClick={card.action}
            className={`relative ${card.bgColor} p-6 rounded-2xl shadow-lg hover:shadow-2xl transition-all cursor-pointer transform hover:scale-105 border-2 ${card.urgent ? 'border-red-300 animate-pulse' : 'border-transparent'}`}
          >
            {card.urgent && (
              <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full animate-bounce">
                عاجل!
              </div>
            )}

            <div className="flex items-start justify-between mb-4">
              <div className={`bg-gradient-to-br ${card.color} p-3 rounded-xl shadow-md`}>
                <card.icon className="w-7 h-7 text-white" />
              </div>
            </div>

            <p className="text-sm text-gray-600 mb-1">{card.title}</p>
            <p className={`text-3xl font-bold ${card.textColor}`}>{card.value}</p>

            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-gray-500">اضغط للتفاصيل</span>
              <ArrowRight className="w-4 h-4 text-gray-400" />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activities */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary-600" />
              آخر الحجوزات
            </h2>
            <button
              onClick={() => navigate('/bookings')}
              className="text-primary-600 hover:text-primary-700 text-sm font-bold flex items-center gap-1"
            >
              عرض الكل
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {recentBookings && recentBookings.length > 0 ? (
            <div className="space-y-3">
              {recentBookings.map((item: any) => {
                const booking = item.booking || item;
                return (
                  <div
                    key={booking.id}
                    className="flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                    onClick={() => navigate(`/bookings`)}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${booking.status === 'confirmed' ? 'bg-green-100' :
                        booking.status === 'pending' ? 'bg-yellow-100' : 'bg-gray-100'
                        }`}>
                        {booking.status === 'confirmed' ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : booking.status === 'pending' ? (
                          <Clock className="w-5 h-5 text-yellow-600" />
                        ) : (
                          <XCircle className="w-5 h-5 text-gray-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-gray-800">{booking.bookingCode}</p>
                        <p className="text-sm text-gray-600">{booking.location} • {booking.tripDate}</p>
                      </div>
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-primary-600">{booking.totalPrice?.toLocaleString('ar-EG')} ج</p>
                      <p className="text-xs text-gray-500">{dayjs(booking.createdAt).fromNow()}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">لا توجد حجوزات حديثة</p>
            </div>
          )}
        </div>

        {/* Quick Actions & Secondary Stats */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Zap className="w-6 h-6 text-yellow-500" />
              إجراءات سريعة
            </h2>
            <div className="space-y-2">
              <button
                onClick={() => navigate('/bookings')}
                className="w-full flex items-center gap-3 p-3 bg-gradient-to-l from-primary-500 to-primary-600 text-white rounded-lg hover:shadow-lg transition-all"
              >
                <Plus className="w-5 h-5" />
                حجز جديد
              </button>
              <button
                onClick={() => navigate('/customers')}
                className="w-full flex items-center gap-3 p-3 bg-gradient-to-l from-green-500 to-green-600 text-white rounded-lg hover:shadow-lg transition-all"
              >
                <Users className="w-5 h-5" />
                عميل جديد
              </button>
              <button
                onClick={() => navigate('/leads')}
                className="w-full flex items-center gap-3 p-3 bg-gradient-to-l from-purple-500 to-purple-600 text-white rounded-lg hover:shadow-lg transition-all"
              >
                <TrendingUp className="w-5 h-5" />
                متابعة العملاء المحتملين
              </button>
              <button
                onClick={() => navigate('/reports')}
                className="w-full flex items-center gap-3 p-3 bg-gradient-to-l from-orange-500 to-orange-600 text-white rounded-lg hover:shadow-lg transition-all"
              >
                <BarChart3 className="w-5 h-5" />
                التقارير
              </button>
            </div>
          </div>

          {/* Secondary Stats */}
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
              <BarChart3 className="w-6 h-6 text-primary-600" />
              إحصائيات إضافية
            </h2>
            <div className="space-y-3">
              {secondaryCards.map((card, idx) => (
                <div
                  key={idx}
                  onClick={() => navigate(card.path)}
                  className="flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <card.icon className={`w-5 h-5 ${card.color}`} />
                    <span className="text-sm font-medium text-gray-700">{card.title}</span>
                  </div>
                  <span className={`text-lg font-bold ${card.color}`}>{card.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
