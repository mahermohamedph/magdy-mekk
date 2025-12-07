import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { FollowUpScheduler } from '@/components/FollowUpScheduler';
import { FollowUpsList } from '@/components/FollowUpsList';
import {
  Users,
  Phone,
  Mail,
  Calendar,
  Plus,
  Filter,
  Search,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  ArrowRight,
  MapPin,
  DollarSign,
  User,
  Edit,
  Trash2,
  FileText,
  Send,
  UserCheck,
  Star,
  TrendingUp,
  MessageSquare,
  MessageCircle,
  Target,
  Award,
  Activity,
  BarChart3,
  RefreshCw,
  UserPlus,
  Eye,
} from 'lucide-react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ar';
import toast from 'react-hot-toast';

dayjs.extend(relativeTime);
dayjs.locale('ar');

// Activities List Component
const ActivitiesList = ({ leadId }: { leadId: number }) => {
  const { data: activities, isLoading } = useQuery({
    queryKey: ['lead-activities', leadId],
    queryFn: async () => {
      const response = await api.get(`/leads/${leadId}/activities`);
      return response.data.data || [];
    },
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'call':
        return <Phone className="w-4 h-4" />;
      case 'email':
        return <Mail className="w-4 h-4" />;
      case 'whatsapp':
        return <MessageCircle className="w-4 h-4" />;
      case 'meeting':
        return <Users className="w-4 h-4" />;
      case 'note':
        return <FileText className="w-4 h-4" />;
      case 'status_change':
        return <RefreshCw className="w-4 h-4" />;
      case 'assignment':
        return <UserPlus className="w-4 h-4" />;
      case 'follow_up':
        return <Calendar className="w-4 h-4" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'call':
        return 'bg-blue-100 text-blue-600';
      case 'email':
        return 'bg-purple-100 text-purple-600';
      case 'whatsapp':
        return 'bg-green-100 text-green-600';
      case 'meeting':
        return 'bg-orange-100 text-orange-600';
      case 'note':
        return 'bg-gray-100 text-gray-600';
      case 'status_change':
        return 'bg-yellow-100 text-yellow-600';
      case 'assignment':
        return 'bg-indigo-100 text-indigo-600';
      case 'follow_up':
        return 'bg-pink-100 text-pink-600';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const getActivityTitle = (type: string) => {
    const titles: Record<string, string> = {
      call: 'مكالمة',
      email: 'بريد إلكتروني',
      whatsapp: 'واتساب',
      meeting: 'اجتماع',
      note: 'ملاحظة',
      status_change: 'تغيير الحالة',
      assignment: 'تحويل',
      follow_up: 'متابعة',
    };
    return titles[type] || type;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!activities || activities.length === 0) {
    return (
      <div className="text-center py-12">
        <Activity className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <p className="text-gray-500">لا توجد أنشطة حتى الآن</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Timeline */}
      <div className="relative border-r-2 border-gray-200 pr-6">
        {activities.map((item: any, index: number) => (
          <div key={item.activity.id} className="relative mb-6 last:mb-0">
            {/* Timeline dot */}
            <div className={`absolute -right-[25px] w-10 h-10 rounded-full flex items-center justify-center ${getActivityColor(item.activity.type)}`}>
              {getActivityIcon(item.activity.type)}
            </div>

            {/* Content */}
            <div className="bg-gray-50 rounded-xl p-4 hover:bg-gray-100 transition-colors">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${getActivityColor(item.activity.type)}`}>
                    {getActivityTitle(item.activity.type)}
                  </span>
                  <span className="font-bold text-gray-900">{item.activity.title}</span>
                </div>
                <span className="text-xs text-gray-500">
                  {item.activity.createdAt 
                    ? dayjs(item.activity.createdAt).format('DD/MM/YYYY hh:mm A')
                    : 'غير محدد'
                  }
                </span>
              </div>

              {/* Description */}
              {item.activity.description && (
                <div className="bg-white rounded-lg p-3 mb-2 border border-gray-200">
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{item.activity.description}</p>
                </div>
              )}

              {/* User info */}
              {item.user && (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <User className="w-3 h-3" />
                  <span>{item.user.name}</span>
                </div>
              )}

              {/* Extra details */}
              {item.activity.type === 'status_change' && (
                <div className="mt-2 flex items-center gap-2 text-xs">
                  <span className="px-2 py-1 bg-red-100 text-red-600 rounded">
                    {item.activity.previousStatus}
                  </span>
                  <ArrowRight className="w-3 h-3 text-gray-400" />
                  <span className="px-2 py-1 bg-green-100 text-green-600 rounded">
                    {item.activity.newStatus}
                  </span>
                </div>
              )}

              {item.activity.type === 'assignment' && (
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  {item.activity.previousAssignee && (
                    <div className="flex items-center gap-1 text-gray-600">
                      <span>من: موظف #{item.activity.previousAssignee}</span>
                    </div>
                  )}
                  {item.activity.newAssignee && (
                    <div className="flex items-center gap-1 text-indigo-600 font-medium">
                      <ArrowRight className="w-3 h-3" />
                      <span>إلى: موظف #{item.activity.newAssignee}</span>
                    </div>
                  )}
                </div>
              )}

              {item.activity.type === 'call' && item.activity.callDuration && (
                <div className="mt-2 text-xs text-gray-600">
                  المدة: {Math.floor(item.activity.callDuration / 60)} دقيقة
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Leads = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showFollowUpScheduler, setShowFollowUpScheduler] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [userFilter, setUserFilter] = useState<'my' | 'all'>('my'); // NEW: Filter for assigned user

  const queryClient = useQueryClient();

  // Get leads
  const { data: leadsData, isLoading: leadsLoading } = useQuery({
    queryKey: ['leads', statusFilter, priorityFilter, searchQuery, userFilter],
    queryFn: async () => {
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      if (searchQuery) params.search = searchQuery;

      // SMART: Filter by current user if role is not Admin/Manager
      const isAdminOrManager = user?.role === 'Admin' || user?.role === 'Manager';
      if (userFilter === 'my' && user?.id) {
        params.assignedTo = user.id;
      } else if (!isAdminOrManager && user?.id) {
        // Force filter for non-admin users
        params.assignedTo = user.id;
      }

      const response = await api.get('/leads', { params });
      return response.data.data || [];
    },
  });

  // Get lead stats
  const { data: statsData } = useQuery({
    queryKey: ['leads-stats'],
    queryFn: async () => {
      const response = await api.get('/leads/stats/overview');
      return response.data.data;
    },
  });

  // Get users for assignment
  const { data: usersData } = useQuery({
    queryKey: ['system-users'],
    queryFn: async () => {
      const response = await api.get('/system/users');
      return response.data.data || [];
    },
  });

  // Delete lead mutation
  const deleteLeadMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/leads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['leads-stats'] });
      toast.success('تم حذف العميل المحتمل بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف العميل المحتمل');
    },
  });

  // Assign lead mutation
  const assignLeadMutation = useMutation({
    mutationFn: async ({ id, assignedTo }: any) => {
      const response = await api.post(`/leads/${id}/assign`, { assignedTo });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      toast.success('تم تحويل العميل المحتمل للموظف بنجاح');
    },
  });

  // Convert lead mutation
  const convertLeadMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await api.post(`/leads/${id}/convert`);
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['leads'] });
      queryClient.invalidateQueries({ queryKey: ['leads-stats'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['crm-customers'] });
      toast.success(`✅ تم تحويل Lead إلى عميل بنجاح!\nكود العميل: ${data.data.customerCode}`);
      
      // Navigate to bookings with customer pre-selected
      setTimeout(() => {
        navigate('/bookings', { state: { newCustomerId: data.data.customerId } });
      }, 2000);
    },
  });

  const getStatusBadge = (status: string) => {
    const badges: any = {
      new: { label: 'جديد', color: 'bg-blue-100 text-blue-800', icon: Star },
      contacted: { label: 'تم التواصل', color: 'bg-purple-100 text-purple-800', icon: Phone },
      qualified: { label: 'مؤهل', color: 'bg-green-100 text-green-800', icon: CheckCircle },
      proposal: { label: 'عرض سعر', color: 'bg-yellow-100 text-yellow-800', icon: FileText },
      negotiation: { label: 'تفاوض', color: 'bg-orange-100 text-orange-800', icon: MessageSquare },
      won: { label: 'تم الإغلاق', color: 'bg-green-500 text-white', icon: Award },
      lost: { label: 'فُقِد', color: 'bg-red-100 text-red-800', icon: XCircle },
      converted: { label: 'محول', color: 'bg-indigo-100 text-indigo-800', icon: UserCheck },
    };
    const badge = badges[status] || badges.new;
    const Icon = badge.icon;
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${badge.color}`}>
        <Icon className="w-3 h-3" />
        {badge.label}
      </span>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const badges: any = {
      low: { label: 'منخفض', color: 'bg-gray-100 text-gray-700' },
      medium: { label: 'متوسط', color: 'bg-blue-100 text-blue-700' },
      high: { label: 'عالي', color: 'bg-orange-100 text-orange-700' },
      urgent: { label: 'عاجل', color: 'bg-red-100 text-red-700 animate-pulse' },
    };
    const badge = badges[priority] || badges.medium;
    return (
      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-bold ${badge.color}`}>
        {badge.label}
      </span>
    );
  };

  const getLeadScore = (lead: any) => {
    let score = 0;
    if (lead.lead.estimatedValue && lead.lead.estimatedValue > 10000) score += 30;
    else if (lead.lead.estimatedValue && lead.lead.estimatedValue > 5000) score += 20;
    else if (lead.lead.estimatedValue) score += 10;

    if (lead.lead.priority === 'urgent') score += 25;
    else if (lead.lead.priority === 'high') score += 15;
    else if (lead.lead.priority === 'medium') score += 10;

    if (lead.lead.status === 'qualified') score += 20;
    else if (lead.lead.status === 'contacted') score += 10;

    if (lead.lead.nextFollowUp) {
      const daysUntil = dayjs(lead.lead.nextFollowUp).diff(dayjs(), 'day');
      if (daysUntil <= 1) score += 15;
      else if (daysUntil <= 3) score += 10;
    }

    return Math.min(score, 100);
  };

  const stats = statsData || { total: 0, new: 0, contacted: 0, qualified: 0, converted: 0, lost: 0 };
  const leads = leadsData || [];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="bg-gradient-to-l from-purple-500 to-purple-600 p-8 rounded-2xl shadow-lg text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-5xl font-bold mb-2 flex items-center gap-3">
              <Target className="w-12 h-12" />
              🎯 العملاء المحتملين
            </h1>
            <p className="text-xl text-purple-100">
              إدارة ومتابعة العملاء المحتملين وتحويلهم إلى عملاء فعليين
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => queryClient.invalidateQueries({ queryKey: ['leads'] })}
              className="flex items-center gap-2 px-4 py-3 bg-white/20 backdrop-blur-sm text-white rounded-xl hover:bg-white/30 transition-all"
            >
              <RefreshCw className="w-5 h-5" />
              تحديث
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-white text-purple-600 rounded-xl hover:bg-purple-50 transition-all font-bold shadow-lg transform hover:scale-105"
            >
              <Plus className="w-5 h-5" />
              إضافة عميل محتمل
            </button>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-8 h-8 opacity-80" />
            <TrendingUp className="w-5 h-5" />
          </div>
          <p className="text-sm opacity-90">إجمالي Leads</p>
          <p className="text-3xl font-bold">{stats.total}</p>
        </div>

        <div className="bg-gradient-to-br from-cyan-500 to-cyan-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Star className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">جديد</p>
          <p className="text-3xl font-bold">{stats.new}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Phone className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">تم التواصل</p>
          <p className="text-3xl font-bold">{stats.contacted}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">مؤهل</p>
          <p className="text-3xl font-bold">{stats.qualified}</p>
        </div>

        <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <UserCheck className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">محول</p>
          <p className="text-3xl font-bold">{stats.converted}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-4 rounded-xl shadow-md text-white">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">معدل التحويل</p>
          <p className="text-3xl font-bold">
            {stats.total > 0 ? Math.round((stats.converted / stats.total) * 100) : 0}%
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="flex flex-col md:flex-row gap-4">
          {/* User Filter - Show only for Admin/Manager */}
          {(user?.role === 'Admin' || user?.role === 'Manager') && (
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">العرض</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setUserFilter('my')}
                  className={`px-4 py-2 rounded-xl font-medium transition-all ${
                    userFilter === 'my'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  متابعاتي
                </button>
                <button
                  onClick={() => setUserFilter('all')}
                  className={`px-4 py-2 rounded-xl font-medium transition-all ${
                    userFilter === 'all'
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  الكل
                </button>
              </div>
            </div>
          )}

          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث بالاسم، التليفون، أو البريد..."
              className="w-full pr-10 pl-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 font-medium"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">كل الحالات</option>
            <option value="new">جديد</option>
            <option value="contacted">تم التواصل</option>
            <option value="qualified">مؤهل</option>
            <option value="proposal">عرض سعر</option>
            <option value="negotiation">تفاوض</option>
            <option value="won">تم الإغلاق</option>
            <option value="lost">فُقِد</option>
          </select>

          <select
            className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500 font-medium"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">كل الأولويات</option>
            <option value="low">منخفض</option>
            <option value="medium">متوسط</option>
            <option value="high">عالي</option>
            <option value="urgent">عاجل</option>
          </select>

          <div className="flex gap-2">
            <button
              onClick={() => setViewMode('list')}
              className={`p-3 rounded-xl transition-all ${
                viewMode === 'list'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <FileText className="w-5 h-5" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-3 rounded-xl transition-all ${
                viewMode === 'grid'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Leads Table/Grid */}
      {leadsLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600 mb-4"></div>
            <p className="text-gray-600">جاري تحميل العملاء المحتملين...</p>
          </div>
        </div>
      ) : leads.length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-md text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-700 mb-2">لا توجد عملاء محتملين</h3>
          <p className="text-gray-500 mb-6">ابدأ بإضافة عميل محتمل جديد</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700"
          >
            <Plus className="w-5 h-5" />
            إضافة عميل محتمل
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">النقاط</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">الاسم</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">التواصل</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">القيمة المتوقعة</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">المصدر</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">الحالة</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">الأولوية</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">المتابعة التالية</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">المسؤول</th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {leads.map((item: any) => {
                const score = getLeadScore(item);
                return (
                  <tr key={item.lead.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-white ${
                          score >= 80 ? 'bg-green-500' :
                          score >= 60 ? 'bg-blue-500' :
                          score >= 40 ? 'bg-yellow-500' : 'bg-gray-400'
                        }`}>
                          {score}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                          <span className="text-purple-600 font-bold">
                            {item.lead.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{item.lead.name}</p>
                          <p className="text-sm text-gray-500">
                            {dayjs(item.lead.createdAt).fromNow()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-sm">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span>{item.lead.phone1}</span>
                        </div>
                        {item.lead.email && (
                          <div className="flex items-center gap-2 text-sm">
                            <Mail className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">{item.lead.email}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1 font-bold text-green-600">
                        <DollarSign className="w-4 h-4" />
                        {item.lead.estimatedValue?.toLocaleString('ar-EG') || 0} ج
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">
                        {item.lead.source === 'website' ? '🌐 موقع' :
                         item.lead.source === 'phone' ? '📞 تليفون' :
                         item.lead.source === 'referral' ? '👥 إحالة' :
                         item.lead.source === 'social' ? '📱 سوشيال' : item.lead.source}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(item.lead.status)}
                      {/* ✅ عرض تفاصيل التحويل */}
                      {item.lead.status === 'converted' && (
                        <div className="mt-2 text-xs space-y-1">
                          {item.convertedByUser && (
                            <div className="flex items-center gap-1 text-gray-600">
                              <UserCheck className="w-3 h-3" />
                              <span>بواسطة: {item.convertedByUser.name}</span>
                            </div>
                          )}
                          {item.customer && (
                            <div className="flex items-center gap-1 text-green-600 font-medium">
                              <span>→ {item.customer.customerCode}</span>
                            </div>
                          )}
                          {item.lead.convertedAt && (
                            <div className="text-gray-500">
                              {dayjs(item.lead.convertedAt).format('DD/MM/YYYY')}
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">{getPriorityBadge(item.lead.priority)}</td>
                    <td className="px-6 py-4">
                      {item.lead.nextFollowUp ? (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-orange-500" />
                          <span className="text-sm font-medium">
                            {dayjs(item.lead.nextFollowUp).format('DD/MM/YYYY')}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {item.assignedUser ? (
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                            <span className="text-indigo-600 font-bold text-xs">
                              {item.assignedUser.name.charAt(0)}
                            </span>
                          </div>
                          <span className="text-sm">{item.assignedUser.name}</span>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">غير معين</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedLead(item);
                            setShowDetailsModal(true);
                          }}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="التفاصيل"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => {
                            setShowFollowUpScheduler({
                              leadId: item.lead.id,
                              leadName: item.lead.name,
                              currentFollowUp: item.lead.nextFollowUpDate,
                            });
                          }}
                          className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                          title="جدولة متابعة"
                        >
                          <Calendar className="w-4 h-4" />
                        </button>
                        
                        {item.lead.status !== 'converted' && (
                          <>
                            <button
                              onClick={() => {
                                if (window.confirm('تحويل لعميل فعلي؟')) {
                                  convertLeadMutation.mutate(item.lead.id);
                                }
                              }}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="تحويل لعميل"
                            >
                              <UserCheck className="w-4 h-4" />
                            </button>

                            <button
                              onClick={() => {
                                if (window.confirm('حذف هذا العميل المحتمل؟')) {
                                  deleteLeadMutation.mutate(item.lead.id);
                                }
                              }}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="حذف"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {leads.map((item: any) => {
            const score = getLeadScore(item);
            return (
              <div
                key={item.lead.id}
                className="bg-white p-6 rounded-xl shadow-md hover:shadow-xl transition-all cursor-pointer border-2 border-transparent hover:border-purple-300"
                onClick={() => {
                  setSelectedLead(item);
                  setShowDetailsModal(true);
                }}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                      <span className="text-purple-600 font-bold text-lg">
                        {item.lead.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{item.lead.name}</h3>
                      <p className="text-sm text-gray-500">{dayjs(item.lead.createdAt).fromNow()}</p>
                    </div>
                  </div>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-white ${
                    score >= 80 ? 'bg-green-500' :
                    score >= 60 ? 'bg-blue-500' :
                    score >= 40 ? 'bg-yellow-500' : 'bg-gray-400'
                  }`}>
                    {score}
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span>{item.lead.phone1}</span>
                  </div>
                  {item.lead.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="w-4 h-4 text-gray-400" />
                      <span className="text-gray-600">{item.lead.email}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm font-bold text-green-600">
                    <DollarSign className="w-4 h-4" />
                    <span>{item.lead.estimatedValue?.toLocaleString('ar-EG') || 0} ج</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-4">
                  {getStatusBadge(item.lead.status)}
                  {getPriorityBadge(item.lead.priority)}
                </div>

                {item.assignedUser && (
                  <div className="flex items-center gap-2 pt-4 border-t">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">المسؤول:</span>
                    <span className="text-sm font-medium">{item.assignedUser.name}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Add Modal */}
      {showAddModal && (
        <QuickAddLeadModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['leads'] });
            queryClient.invalidateQueries({ queryKey: ['leads-stats'] });
            setShowAddModal(false);
          }}
        />
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedLead && (
        <LeadDetailsModal
          lead={selectedLead}
          users={usersData || []}
          onClose={() => {
            setShowDetailsModal(false);
            setSelectedLead(null);
          }}
          onAssign={(userId: number) => {
            assignLeadMutation.mutate({ id: selectedLead.lead.id, assignedTo: userId });
          }}
          onConvert={() => {
            convertLeadMutation.mutate(selectedLead.lead.id);
          }}
          onScheduleFollowUp={() => {
            setShowFollowUpScheduler({
              leadId: selectedLead.lead.id,
              leadName: selectedLead.lead.name,
              currentFollowUp: selectedLead.lead.nextFollowUpDate,
            });
            setShowDetailsModal(false);
          }}
        />
      )}

      {/* Follow-Up Scheduler */}
      {showFollowUpScheduler && (
        <FollowUpScheduler
          leadId={showFollowUpScheduler.leadId}
          leadName={showFollowUpScheduler.leadName}
          currentFollowUp={showFollowUpScheduler.currentFollowUp}
          onClose={() => setShowFollowUpScheduler(null)}
        />
      )}
    </div>
  );
};

// Quick Add Lead Modal Component
const QuickAddLeadModal = ({ onClose, onSuccess }: any) => {
  const [formData, setFormData] = useState({
    name: '',
    phone1: '',
    phone2: '',
    email: '',
    source: 'phone',
    priority: 'medium',
    estimatedValue: '',
    interestedIn: '',
    notes: '',
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await api.post('/leads', data);
      return response.data;
    },
    onSuccess: () => {
      toast.success('تم إضافة العميل المحتمل بنجاح');
      onSuccess();
    },
    onError: () => {
      toast.error('فشل إضافة العميل المحتمل');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate({
      ...formData,
      estimatedValue: formData.estimatedValue ? Number(formData.estimatedValue) : null,
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-4 rounded-t-2xl">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <UserPlus className="w-6 h-6" />
            إضافة عميل محتمل سريع
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">الاسم *</label>
              <input
                type="text"
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">التليفون 1 *</label>
              <input
                type="tel"
                required
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.phone1}
                onChange={(e) => setFormData({ ...formData, phone1: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">التليفون 2</label>
              <input
                type="tel"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.phone2}
                onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">المصدر</label>
              <select
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.source}
                onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              >
                <option value="phone">📞 تليفون</option>
                <option value="website">🌐 موقع</option>
                <option value="social">📱 سوشيال ميديا</option>
                <option value="referral">👥 إحالة</option>
                <option value="walk-in">🚶 زيارة مباشرة</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">الأولوية</label>
              <select
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              >
                <option value="low">منخفض</option>
                <option value="medium">متوسط</option>
                <option value="high">عالي</option>
                <option value="urgent">عاجل</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">القيمة المتوقعة (ج)</label>
              <input
                type="number"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.estimatedValue}
                onChange={(e) => setFormData({ ...formData, estimatedValue: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">مهتم بـ</label>
              <input
                type="text"
                placeholder="شرم الشيخ، الغردقة، إلخ"
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
                value={formData.interestedIn}
                onChange={(e) => setFormData({ ...formData, interestedIn: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات</label>
            <textarea
              rows={3}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 bg-purple-600 text-white py-3 rounded-xl hover:bg-purple-700 font-bold disabled:opacity-50"
            >
              {createMutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-300 font-bold"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Lead Details Modal Component (Enhanced with Follow-ups)
const LeadDetailsModal = ({ lead, users, onClose, onAssign, onConvert, onScheduleFollowUp }: any) => {
  const [selectedUser, setSelectedUser] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'followups' | 'activities'>('info');

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 text-white px-6 py-4 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Eye className="w-6 h-6" />
                تفاصيل العميل المحتمل
              </h2>
              <p className="text-sm text-purple-100 mt-1">{lead.lead.name}</p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 p-2 rounded-lg"
            >
              <XCircle className="w-6 h-6" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-4 py-2 rounded-t-lg font-bold transition-all ${
                activeTab === 'info'
                  ? 'bg-white text-purple-700'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              المعلومات
            </button>
            <button
              onClick={() => setActiveTab('followups')}
              className={`px-4 py-2 rounded-t-lg font-bold transition-all ${
                activeTab === 'followups'
                  ? 'bg-white text-purple-700'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              المتابعات
            </button>
            <button
              onClick={() => setActiveTab('activities')}
              className={`px-4 py-2 rounded-t-lg font-bold transition-all ${
                activeTab === 'activities'
                  ? 'bg-white text-purple-700'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              الأنشطة
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Info Tab */}
          {activeTab === 'info' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-600">الاسم</label>
                  <p className="font-bold text-lg">{lead.lead.name}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">التليفون</label>
                  <p className="font-bold">{lead.lead.phone1}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">البريد</label>
                  <p className="font-bold">{lead.lead.email || '-'}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">القيمة المتوقعة</label>
                  <p className="font-bold text-green-600">
                    {lead.lead.estimatedValue?.toLocaleString('ar-EG') || 0} ج
                  </p>
                </div>
              </div>

              {/* ✅ Conversion Details */}
              {lead.lead.status === 'converted' && (
                <div className="mt-6 p-4 bg-green-50 border-2 border-green-200 rounded-xl">
                  <h3 className="text-lg font-bold text-green-700 mb-3 flex items-center gap-2">
                    <UserCheck className="w-5 h-5" />
                    تم التحويل إلى عميل
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    {lead.customer && (
                      <div>
                        <label className="text-sm text-gray-600">كود العميل</label>
                        <p className="font-bold text-green-600">{lead.customer.customerCode}</p>
                      </div>
                    )}
                    {lead.convertedByUser && (
                      <div>
                        <label className="text-sm text-gray-600">تم التحويل بواسطة</label>
                        <p className="font-bold">{lead.convertedByUser.name}</p>
                      </div>
                    )}
                    {lead.lead.convertedAt && (
                      <div>
                        <label className="text-sm text-gray-600">تاريخ التحويل</label>
                        <p className="font-bold">{dayjs(lead.lead.convertedAt).format('DD/MM/YYYY hh:mm A')}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-sm font-bold mb-2">تحويل لموظف</label>
                  <div className="flex gap-2">
                    <select
                      className="flex-1 px-4 py-2 border-2 rounded-xl"
                      value={selectedUser}
                      onChange={(e) => setSelectedUser(e.target.value)}
                    >
                      <option value="">اختر موظف...</option>
                      {users.map((user: any) => (
                        <option key={user.id} value={user.id}>
                          {user.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        if (selectedUser) {
                          onAssign(Number(selectedUser));
                        }
                      }}
                      disabled={!selectedUser}
                      className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50"
                    >
                      تحويل
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onScheduleFollowUp}
                  className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 font-bold flex items-center justify-center gap-2"
                >
                  <Calendar className="w-5 h-5" />
                  جدولة متابعة
                </button>

                {lead.lead.status !== 'converted' && (
                  <button
                    onClick={onConvert}
                    className="flex-1 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 font-bold flex items-center justify-center gap-2"
                  >
                    <UserCheck className="w-5 h-5" />
                    تحويل لعميل
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Follow-ups Tab */}
          {activeTab === 'followups' && (
            <div>
              <div className="mb-4 flex justify-between items-center">
                <h3 className="text-lg font-bold">المتابعات المجدولة</h3>
                <button
                  onClick={onScheduleFollowUp}
                  className="px-4 py-2 bg-purple-600 text-white rounded-xl hover:bg-purple-700 font-bold flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  متابعة جديدة
                </button>
              </div>
              <FollowUpsList leadId={lead.lead.id} />
            </div>
          )}

          {/* Activities Tab */}
          {activeTab === 'activities' && (
            <div>
              <h3 className="text-lg font-bold mb-4">سجل الأنشطة</h3>
              <ActivitiesList leadId={lead.lead.id} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
