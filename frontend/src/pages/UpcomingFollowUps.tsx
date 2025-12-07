import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { FollowUpsList } from '@/components/FollowUpsList';
import { useAuthStore } from '@/store/auth';
import {
  Calendar,
  Clock,
  Filter,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Users,
  Target,
} from 'lucide-react';
import dayjs from 'dayjs';

export const UpcomingFollowUps = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'overdue' | 'completed'>('pending');
  const [timeFilter, setTimeFilter] = useState<'today' | 'week' | 'month' | 'all'>('week');
  const [userFilter, setUserFilter] = useState<'my' | 'all'>('my'); // NEW: Filter for assigned user

  const { data: statsData } = useQuery({
    queryKey: ['follow-ups-stats', userFilter],
    queryFn: async () => {
      const params: any = {};
      
      // Apply same user filter as the list
      const isAdminOrManager = user?.role === 'Admin' || user?.role === 'Manager';
      if (userFilter === 'my' && user?.id) {
        params.assignedTo = user.id;
      } else if (!isAdminOrManager && user?.id) {
        params.assignedTo = user.id;
      }
      
      const response = await api.get('/leads/follow-ups/stats', { params });
      return response.data.data;
    },
  });

  const getDateRange = () => {
    const today = dayjs();
    switch (timeFilter) {
      case 'today':
        return { from: today.format('YYYY-MM-DD'), to: today.format('YYYY-MM-DD') };
      case 'week':
        return { from: today.format('YYYY-MM-DD'), to: today.add(7, 'day').format('YYYY-MM-DD') };
      case 'month':
        return { from: today.format('YYYY-MM-DD'), to: today.add(30, 'day').format('YYYY-MM-DD') };
      default:
        return {};
    }
  };

  const dateRange = getDateRange();

  const { data: followUpsData, isLoading } = useQuery({
    queryKey: ['follow-ups-list', statusFilter, timeFilter, userFilter],
    queryFn: async () => {
      const params: any = {};
      
      // Status filter
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      
      // Time filter - only apply if not 'all'
      if (timeFilter !== 'all') {
        if (dateRange.from) params.from = dateRange.from;
        if (dateRange.to) params.to = dateRange.to;
      }
      
      // SMART: Filter by current user if role is not Admin/Manager
      const isAdminOrManager = user?.role === 'Admin' || user?.role === 'Manager';
      if (userFilter === 'my' && user?.id) {
        params.assignedTo = user.id;
      } else if (!isAdminOrManager && user?.id) {
        // Force filter for non-admin users
        params.assignedTo = user.id;
      }

      console.log('🔍 Follow-ups query params:', params);
      const response = await api.get('/leads/follow-ups', { params });
      console.log('✅ Follow-ups response:', response.data.data?.length, 'items');
      return response.data.data || [];
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const stats = statsData || { total: 0, pending: 0, completed: 0, overdue: 0, today: 0 };
  const followUps = followUpsData || [];

  // Group by date
  const groupedFollowUps = followUps.reduce((acc: any, followUp: any) => {
    const date = dayjs(followUp.scheduledDate).format('YYYY-MM-DD');
    if (!acc[date]) acc[date] = [];
    acc[date].push(followUp);
    return acc;
  }, {});

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="bg-gradient-to-l from-blue-500 to-blue-600 p-8 rounded-2xl shadow-lg text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-5xl font-bold mb-2 flex items-center gap-3">
              <Calendar className="w-12 h-12" />
              📅 المتابعات القادمة
            </h1>
            <p className="text-xl text-blue-100">
              إدارة ومتابعة كل المواعيد والمكالمات المجدولة
            </p>
          </div>
          <div className="text-6xl">⏰</div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">إجمالي المتابعات</p>
          <p className="text-3xl font-bold">{stats.total}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Clock className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">اليوم</p>
          <p className="text-3xl font-bold">{stats.today}</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">معلقة</p>
          <p className="text-3xl font-bold">{stats.pending}</p>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-600 p-4 rounded-xl shadow-md text-white animate-pulse">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">متأخرة!</p>
          <p className="text-3xl font-bold">{stats.overdue}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">مكتملة</p>
          <p className="text-3xl font-bold">{stats.completed}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="flex flex-col md:flex-row gap-4">
          {/* User Filter - Show only for Admin/Manager */}
          {(user?.role === 'Admin' || user?.role === 'Manager') && (
            <div className="flex-1">
              <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                <Users className="w-4 h-4" />
                عرض المتابعات
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setUserFilter('my')}
                  className={`px-4 py-3 rounded-xl font-bold transition-all ${
                    userFilter === 'my'
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  متابعاتي فقط
                </button>
                <button
                  onClick={() => setUserFilter('all')}
                  className={`px-4 py-3 rounded-xl font-bold transition-all ${
                    userFilter === 'all'
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  كل المتابعات
                </button>
              </div>
            </div>
          )}
          
          <div className="flex-1">
            <label className="block text-sm font-bold text-gray-700 mb-2">الفترة الزمنية</label>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => setTimeFilter('today')}
                className={`px-4 py-3 rounded-xl font-bold transition-all ${
                  timeFilter === 'today'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                اليوم
              </button>
              <button
                onClick={() => setTimeFilter('week')}
                className={`px-4 py-3 rounded-xl font-bold transition-all ${
                  timeFilter === 'week'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                الأسبوع
              </button>
              <button
                onClick={() => setTimeFilter('month')}
                className={`px-4 py-3 rounded-xl font-bold transition-all ${
                  timeFilter === 'month'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                الشهر
              </button>
              <button
                onClick={() => setTimeFilter('all')}
                className={`px-4 py-3 rounded-xl font-bold transition-all ${
                  timeFilter === 'all'
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                الكل
              </button>
            </div>
          </div>

          <div className="flex-1">
            <label className="block text-sm font-bold text-gray-700 mb-2">الحالة</label>
            <select
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 font-medium bg-white"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="all">كل الحالات</option>
              <option value="pending">معلقة</option>
              <option value="overdue">متأخرة</option>
              <option value="completed">مكتملة</option>
            </select>
          </div>
        </div>
      </div>

      {/* Follow-ups List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-blue-600 mb-4"></div>
            <p className="text-gray-600">جاري تحميل المتابعات...</p>
          </div>
        </div>
      ) : Object.keys(groupedFollowUps).length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-md text-center">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-700 mb-2">لا توجد متابعات مجدولة</h3>
          <p className="text-gray-500 mb-6">لا توجد متابعات في الفترة المحددة</p>
          <button
            onClick={() => navigate('/leads')}
            className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700"
          >
            <Users className="w-5 h-5" />
            إدارة العملاء المحتملين
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.keys(groupedFollowUps)
            .sort((a, b) => dayjs(a).diff(dayjs(b)))
            .map((date) => {
              const isToday = dayjs(date).isSame(dayjs(), 'day');
              const isTomorrow = dayjs(date).isSame(dayjs().add(1, 'day'), 'day');
              const isPast = dayjs(date).isBefore(dayjs(), 'day');

              return (
                <div key={date} className="space-y-3">
                  <div
                    className={`sticky top-0 z-10 px-6 py-3 rounded-xl shadow-md ${
                      isPast
                        ? 'bg-red-500 text-white'
                        : isToday
                        ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white'
                        : isTomorrow
                        ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white'
                        : 'bg-gradient-to-r from-gray-600 to-gray-700 text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        {isToday ? '⏰ اليوم' : isTomorrow ? '📅 بكرة' : ''}
                        {dayjs(date).format('dddd, DD MMMM YYYY')}
                      </h2>
                      <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-bold">
                        {groupedFollowUps[date].length} متابعة
                      </span>
                    </div>
                  </div>

                  {groupedFollowUps[date].map((followUp: any) => (
                    <div key={followUp.id} className="mr-4">
                      <FollowUpsList
                        leadId={followUp.leadId}
                        status={followUp.status}
                        showCompact={false}
                      />
                    </div>
                  ))}
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
};


