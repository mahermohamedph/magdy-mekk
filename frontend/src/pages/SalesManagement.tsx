import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import {
  Users, Phone, Plus, Target, Zap, CheckCircle, PhoneCall,
  Award, BarChart3, DollarSign, TrendingUp, Briefcase, Download, ArrowRightLeft
} from 'lucide-react';
import dayjs from 'dayjs';
import { AddLeadModal } from '@/components/sales/AddLeadModal';
import { CallOutcomeModal } from '@/components/CallOutcomeModal';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';

export const SalesManagement = () => {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  // Check if user is Admin or Manager (support both role name and roleId)
  const isAdmin = user?.role === 'Admin' ||
    user?.role === 'Manager' ||
    user?.roleId === 1 ||
    user?.roleId === 2;

  console.log('🔍 SalesManagement - User:', user);
  console.log('🔍 SalesManagement - isAdmin:', isAdmin);

  const [activeTab, setActiveTab] = useState<'pool' | 'my-leads' | 'stats' | 'admin' | 'transfers'>('pool');
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [showCallModal, setShowCallModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');

  // My Leads filters
  const [myLeadsStatusFilter, setMyLeadsStatusFilter] = useState<string>('all');
  const [myLeadsOutcomeFilter, setMyLeadsOutcomeFilter] = useState<string>('all');

  // Admin filters
  const [selectedUserId, setSelectedUserId] = useState<string>('all');
  const [selectedOutcome, setSelectedOutcome] = useState<string>('all');
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);

  // Queries
  const { data: poolStats } = useQuery({
    queryKey: ['sales-pool-stats'],
    queryFn: async () => {
      const response = await api.get('/sales/pool/stats');
      return response.data.data;
    },
    refetchInterval: 30000,
  });

  const { data: poolLeads, isLoading: poolLoading } = useQuery({
    queryKey: ['sales-pool-leads'],
    queryFn: async () => {
      const response = await api.get('/sales/pool');
      return response.data.data || [];
    },
    enabled: activeTab === 'pool',
    refetchInterval: 30000,
  });

  const { data: myLeads, isLoading: myLeadsLoading } = useQuery({
    queryKey: ['my-sales-leads', myLeadsStatusFilter, myLeadsOutcomeFilter],
    queryFn: async () => {
      const response = await api.get('/sales/my-leads', {
        params: {
          status: myLeadsStatusFilter,
          callOutcome: myLeadsOutcomeFilter,
        },
      });
      return response.data.data || [];
    },
    enabled: activeTab === 'my-leads',
    refetchInterval: 30000,
  });

  const { data: myStats } = useQuery({
    queryKey: ['my-sales-stats'],
    queryFn: async () => {
      const response = await api.get('/sales/my-stats', {
        params: {
          from: dayjs().startOf('month').format('YYYY-MM-DD'),
          to: dayjs().format('YYYY-MM-DD'),
        },
      });
      return response.data.data;
    },
    enabled: activeTab === 'stats',
  });

  const { data: adminStats, error: adminStatsError } = useQuery({
    queryKey: ['admin-sales-stats'],
    queryFn: async () => {
      console.log('📊 Fetching admin stats...');
      const response = await api.get('/sales/admin/stats', {
        params: {
          from: dayjs().startOf('month').format('YYYY-MM-DD'),
          to: dayjs().format('YYYY-MM-DD'),
        },
      });
      console.log('✅ Admin stats received:', response.data.data);
      return response.data.data;
    },
    enabled: activeTab === 'admin' && isAdmin,
  });

  if (adminStatsError) {
    console.error('❌ Admin stats error:', adminStatsError);
  }

  // Get all assignments for admin (detailed view)
  const { data: allAssignments, isLoading: assignmentsLoading } = useQuery({
    queryKey: ['admin-all-assignments', selectedUserId, selectedOutcome],
    queryFn: async () => {
      const response = await api.get('/sales/admin/all-assignments', {
        params: {
          userId: selectedUserId,
          callOutcome: selectedOutcome,
          status: 'all',
        },
      });
      return response.data.data || [];
    },
    enabled: activeTab === 'admin' && isAdmin,
  });

  // Mutations
  const addLeadMutation = useMutation({
    mutationFn: async (data: any) => {
      return await api.post('/leads', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-pool-leads'] });
      queryClient.invalidateQueries({ queryKey: ['sales-pool-stats'] });
      toast.success('✅ تم إضافة العميل بنجاح!');
      setShowAddLeadModal(false);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل إضافة العميل');
    },
  });

  const pullLeadMutation = useMutation({
    mutationFn: async (leadId: number) => {
      return await api.post(`/sales/pool/${leadId}/pull`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-pool-leads'] });
      queryClient.invalidateQueries({ queryKey: ['sales-pool-stats'] });
      queryClient.invalidateQueries({ queryKey: ['my-sales-leads'] });
      toast.success('✅ تم سحب العميل بنجاح!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل سحب العميل');
    },
  });

  const updateCallMutation = useMutation({
    mutationFn: async (data: any) => {
      console.log('📞 Sending call data:', data);
      const response = await api.put(`/sales/my-leads/${data.assignmentId}/call`, data);
      console.log('✅ Call response:', response.data);
      return response;
    },
    onSuccess: (response) => {
      console.log('🎉 Call recorded successfully:', response.data);
      queryClient.invalidateQueries({ queryKey: ['my-sales-leads'] });
      queryClient.invalidateQueries({ queryKey: ['my-sales-stats'] });
      queryClient.invalidateQueries({ queryKey: ['sales-pool-stats'] });
      toast.success('✅ تم تسجيل المكالمة بنجاح!');
      setShowCallModal(false);
      setSelectedLead(null);
    },
    onError: (error: any) => {
      console.error('❌ Call recording error:', error);
      toast.error(error.response?.data?.error || 'فشل التسجيل');
    },
  });

  const getOutcomeBadge = (outcome: string) => {
    const config: Record<string, { label: string; className: string }> = {
      booked: { label: '✅ حجز', className: 'bg-green-100 text-green-800' },
      will_visit_office: { label: '🏢 زيارة', className: 'bg-blue-100 text-blue-800' },
      call_later: { label: '📞 لاحقاً', className: 'bg-yellow-100 text-yellow-800' },
      no_answer: { label: '❌ لم يرد', className: 'bg-orange-100 text-orange-800' },
      not_interested: { label: '🚫 غير مهتم', className: 'bg-red-100 text-red-800' },
    };
    if (!outcome) return <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">جديد</span>;
    const { label, className } = config[outcome] || config.no_answer;
    return <span className={`px-2 py-1 rounded text-xs font-bold ${className}`}>{label}</span>;
  };

  const filteredPoolLeads = poolLeads?.filter((item: any, index: number, self: any[]) => {
    // Handle both structures: flat lead object or nested { lead: ... }
    const lead = item?.lead || item;
    if (!lead) return false;
    
    // Remove duplicates by ID
    const firstIndex = self.findIndex((i: any) => {
      const l = i?.lead || i;
      return l?.id === lead.id;
    });
    if (firstIndex !== index) return false;
    
    // Search filter
    if (searchTerm) {
      const matchesSearch = lead.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.phone1?.includes(searchTerm) ||
        lead.phone2?.includes(searchTerm);
      if (!matchesSearch) return false;
    }
    
    return true;
  }) || [];

  const filteredMyLeads = myLeads?.filter((item: any) => {
    // Search filter
    if (searchTerm) {
      const matchesSearch = item.lead?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.lead?.phone1?.includes(searchTerm) ||
        item.lead?.phone2?.includes(searchTerm);
      if (!matchesSearch) return false;
    }
    
    // Status filter is handled by backend query params
    // Outcome filter is handled by backend query params
    
    return true;
  }) || [];

  const stats = myStats?.totals || {};
  const activeLeadsCount = myStats?.activeLeadsCount || 0;
  const convRate = stats.callsMade > 0 ? ((stats.bookingsCreated / stats.callsMade) * 100).toFixed(1) : 0;
  const usersStats = Array.isArray(adminStats) ? adminStats : [];
  const sortedUsers = [...usersStats].sort((a, b) => (b.stats?.bookingsCreated || 0) - (a.stats?.bookingsCreated || 0));

  // Calculate overall totals from all users
  const overallTotals = usersStats.reduce((acc: any, user: any) => ({
    leadsPulled: (acc.leadsPulled || 0) + (user.stats?.leadsPulled || 0),
    callsMade: (acc.callsMade || 0) + (user.stats?.callsMade || 0),
    callsAnswered: (acc.callsAnswered || 0) + (user.stats?.callsAnswered || 0),
    callsNoAnswer: (acc.callsNoAnswer || 0) + (user.stats?.callsNoAnswer || 0),
    bookingsCreated: (acc.bookingsCreated || 0) + (user.stats?.bookingsCreated || 0),
    willVisitOffice: (acc.willVisitOffice || 0) + (user.stats?.willVisitOffice || 0),
    callLater: (acc.callLater || 0) + (user.stats?.callLater || 0),
    notInterested: (acc.notInterested || 0) + (user.stats?.notInterested || 0),
    totalRevenue: (acc.totalRevenue || 0) + (user.stats?.totalRevenue || 0),
    activeLeads: (acc.activeLeads || 0) + (user.activeLeads || 0),
  }), {
    leadsPulled: 0, callsMade: 0, callsAnswered: 0, callsNoAnswer: 0,
    bookingsCreated: 0, willVisitOffice: 0, callLater: 0, notInterested: 0,
    totalRevenue: 0, activeLeads: 0
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-6 shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">🎯 نظام المبيعات</h1>
            <p className="text-blue-100">إدارة العملاء والمبيعات بذكاء</p>
          </div>
          <Briefcase className="w-16 h-16 opacity-30" />
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="border-b border-gray-200">
          <nav className="flex -mb-px">
            <button
              onClick={() => setActiveTab('pool')}
              className={`px-6 py-3 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'pool'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <Users className="w-4 h-4" />
              قائمة العملاء
            </button>
            <button
              onClick={() => setActiveTab('my-leads')}
              className={`px-6 py-3 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'my-leads'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <Target className="w-4 h-4" />
              عملائي
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`px-6 py-3 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'stats'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <BarChart3 className="w-4 h-4" />
              إحصائياتي
            </button>
            {isAdmin ? (
              <button
                onClick={() => setActiveTab('admin')}
                className={`px-6 py-3 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'admin'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
              >
                <Award className="w-4 h-4" />
                👑 متابعة الفريق
              </button>
            ) : (
              <div className="px-6 py-3 text-xs text-gray-400">
                (Admin فقط)
              </div>
            )}
            <button
              onClick={() => setActiveTab('transfers')}
              className={`px-6 py-3 border-b-2 font-medium text-sm flex items-center gap-2 ${activeTab === 'transfers'
                ? 'border-indigo-500 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              <ArrowRightLeft className="w-4 h-4" />
              التحويلات
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {/* Error State for Admin Stats */}
          {activeTab === 'admin' && adminStatsError && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm text-red-700">
                    حدث خطأ أثناء تحميل إحصائيات الفريق. تأكد من أن لديك الصلاحيات الكافية (Reports: Read).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Pool Tab */}
          {activeTab === 'pool' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">🎯 قائمة العملاء</h2>
                  <p className="text-gray-600 text-sm mt-1">
                    {poolStats?.totalLeads || 0} عميل متاح • {poolStats?.availableLeads || 0} غير مسحوب
                  </p>
                </div>
                <button
                  onClick={() => setShowAddLeadModal(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2 shadow-md"
                >
                  <Plus className="w-5 h-5" />
                  إضافة عميل جديد
                </button>
              </div>

              <input
                type="text"
                placeholder="🔍 ابحث بالاسم أو الهاتف..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />

              {poolLoading ? (
                <div className="text-center py-8 text-gray-500">⏳ جاري التحميل...</div>
              ) : filteredPoolLeads.length === 0 ? (
                <div className="text-center py-8 text-gray-500">لا توجد عملاء متاحين</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredPoolLeads.map((item: any, index: number) => {
                    // Fallback if item is undefined
                    if (!item) return null;

                    // Handle both structures: flat lead object or nested { lead: ... }
                    const lead = item.lead || item;
                    const leadId = lead.id || `lead-${index}`;

                    const created = dayjs(lead.createdAt);
                    const now = dayjs();
                    const hoursDiff = now.diff(created, 'hour');

                    let cardStyle = "border-l-4 border-gray-200";
                    let badge = null;
                    let urgencyText = "";

                    if (hoursDiff < 2) {
                      cardStyle = "border-l-4 border-green-500 bg-green-50";
                      badge = <span className="px-2 py-1 bg-green-500 text-white text-xs rounded-full animate-pulse">جديد جداً 🔥</span>;
                      urgencyText = "وصل للتو";
                    } else if (hoursDiff > 24) {
                      cardStyle = "border-l-4 border-red-500 bg-red-50";
                      badge = <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full font-bold">متأخر ⚠️</span>;
                      urgencyText = `منذ ${Math.floor(hoursDiff / 24)} يوم`;
                    } else {
                      cardStyle = "border-l-4 border-blue-500";
                      urgencyText = `منذ ${hoursDiff} ساعة`;
                    }

                    return (
                      <div key={leadId} className={`bg-white shadow-sm rounded-lg p-4 hover:shadow-md transition duration-200 ${cardStyle}`}>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-bold text-lg text-gray-800">{lead.name}</h3>
                              {badge}
                            </div>
                            <p className="text-sm text-gray-600 flex items-center gap-1">
                              <Phone className="w-3 h-3" />
                              {lead.phone1}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-gray-500 mb-4 bg-white/50 p-2 rounded">
                          <div className="flex flex-col">
                            <span className="text-gray-400">تاريخ الإضافة</span>
                            <span className="font-medium text-gray-700">{created.format('DD/MM HH:mm')}</span>
                            <span className="text-[10px] text-gray-400">({urgencyText})</span>
                          </div>
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded">
                            {lead.source || 'غير محدد'}
                          </span>
                        </div>

                        <button
                          onClick={() => pullLeadMutation.mutate(lead.id)}
                          disabled={pullLeadMutation.isPending}
                          className="w-full py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                          سحب العميل
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* My Leads Tab */}
          {
            activeTab === 'my-leads' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">📋 عملائي</h2>
                    <p className="text-gray-600 text-sm mt-1">
                      {myLeads?.length || 0} عميل مسحوب • {myLeads?.filter((l: any) => l.assignment?.status === 'active').length || 0} نشط
                    </p>
                  </div>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <input
                    type="text"
                    placeholder="🔍 ابحث بالاسم أو الهاتف..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="md:col-span-2 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                  <select
                    value={myLeadsStatusFilter}
                    onChange={(e) => setMyLeadsStatusFilter(e.target.value)}
                    className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">جميع الحالات</option>
                    <option value="active">نشط</option>
                    <option value="completed">مكتمل</option>
                    <option value="cancelled">ملغي</option>
                  </select>
                  <select
                    value={myLeadsOutcomeFilter}
                    onChange={(e) => setMyLeadsOutcomeFilter(e.target.value)}
                    className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="all">جميع النتائج</option>
                    <option value="booked">✅ حجز</option>
                    <option value="will_visit_office">🏢 زيارة مكتب</option>
                    <option value="call_later">📞 لاحقاً</option>
                    <option value="no_answer">❌ لم يرد</option>
                    <option value="not_interested">🚫 غير مهتم</option>
                  </select>
                </div>

                {myLeadsLoading ? (
                  <div className="text-center py-8 text-gray-500">⏳ جاري التحميل...</div>
                ) : filteredMyLeads.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">لا توجد عملاء مسحوبين</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredMyLeads.map((item: any, index: number) => (
                      <div key={item.assignment?.id || `mylead-${index}`} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-lg transition">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h3 className="font-bold text-lg text-gray-800">{item.lead?.name}</h3>
                            <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                              <Phone className="w-3 h-3" />
                              {item.lead?.phone1}
                            </p>
                          </div>
                          {getOutcomeBadge(item.assignment?.callOutcome)}
                        </div>

                        {/* تفاصيل المكالمة */}
                        {item.assignment?.callStatus === 'called' && (
                          <div className="bg-gray-50 rounded p-3 mb-3 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-gray-600">📅 تاريخ المكالمة:</span>
                              <span className="font-bold text-gray-800">
                                {dayjs(item.assignment?.callDate).format('DD/MM/YYYY HH:mm')}
                              </span>
                            </div>
                            {item.assignment?.callNotes && (
                              <div className="text-gray-700 mt-2 pt-2 border-t border-gray-200">
                                <span className="font-bold">ملاحظات:</span> {item.assignment?.callNotes}
                              </div>
                            )}
                            {item.assignment?.nextActionDate && (
                              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                                <span className="text-gray-600">📌 الإجراء القادم:</span>
                                <span className={`px-2 py-1 rounded font-bold ${dayjs(item.assignment?.nextActionDate).isBefore(dayjs(), 'day')
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-green-100 text-green-800'
                                  }`}>
                                  {dayjs(item.assignment?.nextActionDate).format('DD/MM/YYYY')}
                                  {item.assignment?.nextActionTime && ` - ${item.assignment?.nextActionTime}`}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="text-xs text-gray-500 mb-3 flex items-center justify-between">
                          <span>⏰ سحب: {dayjs(item.assignment?.assignedAt).format('DD/MM HH:mm')}</span>
                          <span className={`px-2 py-1 rounded ${item.assignment?.callStatus === 'called'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-yellow-100 text-yellow-800'
                            }`}>
                            {item.assignment?.callStatus === 'called' ? '✓ تم الاتصال' : '⏳ لم يتم الاتصال'}
                          </span>
                        </div>

                        <button
                          onClick={() => {
                            console.log('🔍 Setting selectedLead:', item);
                            console.log('🆔 Assignment ID:', item.assignment?.id);
                            setSelectedLead(item);
                            setShowCallModal(true);
                          }}
                          className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 flex items-center justify-center gap-2 font-bold"
                        >
                          <PhoneCall className="w-4 h-4" />
                          {item.assignment?.callStatus === 'called' ? 'تحديث المكالمة' : 'تسجيل مكالمة'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          }

          {/* Stats Tab */}
          {
            activeTab === 'stats' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">📊 إحصائياتي</h2>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div key="stat-active" className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <Target className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{activeLeadsCount}</span>
                    </div>
                    <p className="text-indigo-100 text-sm">عملاء نشطين</p>
                  </div>
                  <div key="stat-pulled" className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <Zap className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{stats.leadsPulled || 0}</span>
                    </div>
                    <p className="text-blue-100 text-sm">عملاء مسحوبين</p>
                  </div>
                  <div key="stat-calls" className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <PhoneCall className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{stats.callsMade || 0}</span>
                    </div>
                    <p className="text-green-100 text-sm">مكالمات تمت</p>
                  </div>
                  <div key="stat-bookings" className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <CheckCircle className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{stats.bookingsCreated || 0}</span>
                    </div>
                    <p className="text-purple-100 text-sm">حجوزات منفذة</p>
                  </div>
                  <div key="stat-conversion" className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <TrendingUp className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{convRate}%</span>
                    </div>
                    <p className="text-orange-100 text-sm">معدل التحويل</p>
                  </div>
                </div>

                {/* Detailed Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-white rounded-lg p-6 shadow-lg border border-gray-200">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <Phone className="w-5 h-5 text-blue-600" />
                      نتائج المكالمات
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">✅ ردوا</span>
                        <span className="font-bold text-green-600">{stats.callsAnswered || 0}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">❌ لم يردوا</span>
                        <span className="font-bold text-orange-600">{stats.callsNoAnswer || 0}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">🚫 غير مهتمين</span>
                        <span className="font-bold text-red-600">{stats.notInterested || 0}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-lg p-6 shadow-lg border border-gray-200">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <Target className="w-5 h-5 text-purple-600" />
                      الإجراءات القادمة
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">🏢 زيارة مكتب</span>
                        <span className="font-bold text-blue-600">{stats.willVisitOffice || 0}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">📞 اتصال لاحق</span>
                        <span className="font-bold text-yellow-600">{stats.callLater || 0}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-lg p-6 shadow-lg border border-gray-200">
                    <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                      <DollarSign className="w-5 h-5 text-green-600" />
                      الإيرادات
                    </h3>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">إجمالي الإيرادات</span>
                        <span className="font-bold text-green-600 text-lg">{stats.totalRevenue || 0} ج.م</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          }

          {/* Admin Tab - COMPREHENSIVE DETAILED VIEW */}
          {
            activeTab === 'admin' && isAdmin && (
              <div className="space-y-6">
                {/* Header with Filters */}
                <div className="flex items-center justify-between">
                  <h2 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                    <Award className="w-10 h-10 text-yellow-500" />
                    👑 لوحة تحكم المبيعات - Admin
                  </h2>
                </div>

                {/* Advanced Filters */}
                <div className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <Target className="w-5 h-5 text-blue-600" />
                    فلاتر متقدمة
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">اختر موظف</label>
                      <select
                        value={selectedUserId}
                        onChange={(e) => setSelectedUserId(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="all">الكل</option>
                        {usersStats.map((item: any) => (
                          <option key={item.user.id} value={item.user.id}>
                            {item.user.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">نتيجة المكالمة</label>
                      <select
                        value={selectedOutcome}
                        onChange={(e) => setSelectedOutcome(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="all">الكل</option>
                        <option value="booked">✅ حجز</option>
                        <option value="will_visit_office">🏢 زيارة مكتب</option>
                        <option value="call_later">📞 اتصال لاحق</option>
                        <option value="no_answer">❌ لم يرد</option>
                        <option value="not_interested">🚫 غير مهتم</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        onClick={() => {
                          setSelectedUserId('all');
                          setSelectedOutcome('all');
                        }}
                        className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                      >
                        مسح الفلاتر
                      </button>
                    </div>
                  </div>
                </div>

                {/* Overall Stats - 6 Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
                  <div key="admin-leads" className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <Users className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{overallTotals.activeLeads || 0}</span>
                    </div>
                    <p className="text-blue-100 text-sm">العملاء النشطين حالياً</p>
                  </div>
                  <div key="admin-calls" className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <PhoneCall className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{overallTotals.callsMade || 0}</span>
                    </div>
                    <p className="text-green-100 text-sm">إجمالي المكالمات</p>
                  </div>
                  <div key="admin-bookings" className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <DollarSign className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{overallTotals.bookingsCreated || 0}</span>
                    </div>
                    <p className="text-purple-100 text-sm">إجمالي الحجوزات</p>
                  </div>
                  <div key="admin-conversion" className="bg-gradient-to-br from-orange-500 to-orange-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <TrendingUp className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">
                        {overallTotals.callsMade > 0
                          ? ((overallTotals.bookingsCreated / overallTotals.callsMade) * 100).toFixed(1)
                          : 0}%
                      </span>
                    </div>
                    <p className="text-orange-100 text-sm">معدل التحويل</p>
                  </div>
                  <div key="admin-answered" className="bg-gradient-to-br from-teal-500 to-teal-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <CheckCircle className="w-8 h-8 opacity-80" />
                      <span className="text-3xl font-bold">{overallTotals.callsAnswered || 0}</span>
                    </div>
                    <p className="text-teal-100 text-sm">ردوا على المكالمات</p>
                  </div>
                  <div key="admin-revenue" className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-lg p-6 shadow-lg">
                    <div className="flex items-center justify-between mb-2">
                      <DollarSign className="w-8 h-8 opacity-80" />
                      <span className="text-2xl font-bold">{overallTotals.totalRevenue || 0} ج.م</span>
                    </div>
                    <p className="text-emerald-100 text-sm">إجمالي الإيرادات</p>
                  </div>
                </div>

                {/* Performance Table - DETAILED */}
                <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                  <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white px-6 py-4">
                    <h3 className="text-xl font-bold flex items-center gap-2">
                      <BarChart3 className="w-6 h-6" />
                      جدول الأداء التفصيلي لكل موظف
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">#</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الموظف</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">عملاء مسحوبين</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">مكالمات</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">ردوا</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">لم يردوا</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">حجوزات</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">زيارة</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">لاحقاً</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">غير مهتم</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">معدل %</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الإيرادات</th>
                          <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراء</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {!adminStats && !adminStatsError ? (
                          <tr>
                            <td colSpan={13} className="px-6 py-12 text-center">
                              <div className="flex flex-col items-center justify-center text-gray-500">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
                                <p className="text-lg font-medium">جاري تحميل بيانات الفريق...</p>
                              </div>
                            </td>
                          </tr>
                        ) : sortedUsers.length === 0 ? (
                          <tr>
                            <td colSpan={13} className="px-6 py-12 text-center">
                              <div className="text-gray-400">
                                <Users className="w-16 h-16 mx-auto mb-4 opacity-30" />
                                <p className="text-lg font-bold mb-2">لا يوجد موظفين مبيعات بعد</p>
                                <p className="text-sm">سيتم عرض البيانات هنا بمجرد قيام الموظفين بنشاط مبيعات</p>
                              </div>
                            </td>
                          </tr>
                        ) : sortedUsers.map((userItem: any, idx: number) => (
                          <React.Fragment key={userItem.user.id}>
                            <tr className={idx === 0 ? 'bg-yellow-50' : idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  {idx === 0 && <Award className="w-5 h-5 text-yellow-500" />}
                                  {idx === 1 && <span className="text-gray-400">🥈</span>}
                                  {idx === 2 && <span className="text-orange-400">🥉</span>}
                                  <span className="font-bold text-gray-700">#{idx + 1}</span>
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="font-bold text-gray-900">{userItem.user.name}</span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded font-bold">
                                  {userItem.totalLeads || 0}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2 py-1 bg-green-100 text-green-800 rounded font-bold">
                                  {userItem.stats.callsMade || 0}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-green-700 font-bold">
                                {userItem.stats.callsAnswered || 0}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-orange-700 font-bold">
                                {userItem.stats.callsNoAnswer || 0}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full font-bold text-lg">
                                  ✅ {userItem.stats.bookingsCreated || 0}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-blue-700">
                                {userItem.stats.willVisitOffice || 0}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-yellow-700">
                                {userItem.stats.callLater || 0}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-red-700">
                                {userItem.stats.notInterested || 0}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2 py-1 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded font-bold">
                                  {userItem.stats.callsMade > 0
                                    ? ((userItem.stats.bookingsCreated / userItem.stats.callsMade) * 100).toFixed(1)
                                    : 0}%
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className="px-2 py-1 bg-green-100 text-green-800 rounded font-bold">
                                  {userItem.stats.totalRevenue || 0} ج.م
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <button
                                  onClick={() => setExpandedUserId(expandedUserId === userItem.user.id ? null : userItem.user.id)}
                                  className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-xs font-bold"
                                >
                                  {expandedUserId === userItem.user.id ? '⬆️ إخفاء' : '⬇️ التفاصيل'}
                                </button>
                              </td>
                            </tr>

                            {/* Expanded Details Row */}
                            {expandedUserId === userItem.user.id && (
                              <tr key={`${userItem.user.id}-details`}>
                                <td colSpan={13} className="px-6 py-4 bg-gray-100">
                                  <div className="space-y-4">
                                    <h4 className="font-bold text-lg text-gray-800 flex items-center gap-2">
                                      <PhoneCall className="w-5 h-5 text-blue-600" />
                                      سجل مكالمات: {userItem.user.name}
                                    </h4>
                                    {assignmentsLoading ? (
                                      <div className="text-center py-4">⏳ جاري التحميل...</div>
                                    ) : (
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {allAssignments
                                          ?.filter((a: any) => a?.salesUserId === userItem.user.id)
                                          .map((assignment: any, idx: number) => (
                                            <div key={assignment.id || `assignment-${idx}`} className="bg-white border border-gray-300 rounded-lg p-4 shadow">
                                              <div className="flex items-start justify-between mb-2">
                                                <div>
                                                  <h5 className="font-bold text-gray-800">{assignment.lead?.name}</h5>
                                                  <p className="text-sm text-gray-600">{assignment.lead?.phone1}</p>
                                                </div>
                                                {getOutcomeBadge(assignment.callOutcome)}
                                              </div>
                                              {assignment.callStatus === 'called' && (
                                                <div className="text-xs text-gray-600 space-y-1 mt-3 pt-3 border-t">
                                                  <div>📅 {dayjs(assignment.callDate).format('DD/MM/YYYY HH:mm')}</div>
                                                  {assignment.callNotes && (
                                                    <div className="text-gray-700">💬 {assignment.callNotes}</div>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          ))}
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )
          }
        </div >
      </div >

      {/* Modals */}
      {
        showAddLeadModal && (
          <AddLeadModal
            onClose={() => setShowAddLeadModal(false)}
            onSubmit={(data) => addLeadMutation.mutate(data)}
            isPending={addLeadMutation.isPending}
          />
        )
      }

      {
        showCallModal && selectedLead && (
          <CallOutcomeModal
            lead={{
              id: selectedLead.assignment?.leadId || selectedLead.lead?.id,
              name: selectedLead.lead?.name || '',
              phone1: selectedLead.lead?.phone1 || '',
            }}
            onClose={() => {
              setShowCallModal(false);
              setSelectedLead(null);
            }}
            onSubmit={(data) => {
              if (!selectedLead?.assignment?.id) {
                toast.error('حدث خطأ: رقم العملية غير موجود');
                return;
              }
              updateCallMutation.mutate({
                assignmentId: selectedLead.assignment.id,
                ...data,
              });
            }}
            isPending={updateCallMutation.isPending}
          />
        )
      }

      {/* Transfers Tab */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <DepartmentTransfersTabs department="sales" showOutgoing={true} />
        </div>
      )}
    </div >
  );
};
