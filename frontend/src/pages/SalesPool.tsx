import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  Users,
  Phone,
  Mail,
  MapPin,
  Calendar,
  TrendingUp,
  Filter,
  Search,
  Download,
  RefreshCw,
  Target,
  Zap,
} from 'lucide-react';
import dayjs from 'dayjs';

export const SalesPool = () => {
  const queryClient = useQueryClient();
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Get pool stats
  const { data: poolStats } = useQuery({
    queryKey: ['sales-pool-stats'],
    queryFn: async () => {
      const response = await api.get('/sales/pool/stats');
      return response.data.data;
    },
    refetchInterval: 30000,
  });

  // Get available leads
  const { data: leadsData, isLoading, refetch } = useQuery({
    queryKey: ['sales-pool', sourceFilter, priorityFilter],
    queryFn: async () => {
      const params: any = { limit: 100 };
      if (sourceFilter !== 'all') params.source = sourceFilter;
      if (priorityFilter !== 'all') params.priority = priorityFilter;
      
      const response = await api.get('/sales/pool', { params });
      return response.data.data || [];
    },
    refetchInterval: 30000,
  });

  // Pull lead mutation
  const pullLeadMutation = useMutation({
    mutationFn: async (leadId: number) => {
      return await api.post(`/sales/pool/${leadId}/pull`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales-pool'] });
      queryClient.invalidateQueries({ queryKey: ['sales-pool-stats'] });
      queryClient.invalidateQueries({ queryKey: ['my-leads'] });
      toast.success('✅ تم سحب العميل بنجاح!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل سحب العميل');
    },
  });

  const handlePullLead = (leadId: number, leadName: string) => {
    if (confirm(`هل تريد سحب العميل: ${leadName}؟`)) {
      pullLeadMutation.mutate(leadId);
    }
  };

  // Filter leads by search term
  const filteredLeads = leadsData?.filter((item: any) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      item.lead.name?.toLowerCase().includes(search) ||
      item.lead.phone1?.includes(search) ||
      item.lead.email?.toLowerCase().includes(search)
    );
  }) || [];

  const getSourceLabel = (source: string) => {
    const labels: Record<string, string> = {
      facebook: 'فيسبوك',
      instagram: 'إنستجرام',
      website: 'الموقع',
      referral: 'إحالة',
      phone_call: 'مكالمة هاتفية',
      walk_in: 'زيارة مباشرة',
      other: 'أخرى',
    };
    return labels[source] || source;
  };

  const getPriorityBadge = (priority: string) => {
    const config: Record<string, { label: string; className: string }> = {
      urgent: { label: 'عاجل', className: 'bg-red-100 text-red-800 animate-pulse' },
      high: { label: 'عالية', className: 'bg-orange-100 text-orange-800' },
      medium: { label: 'متوسطة', className: 'bg-yellow-100 text-yellow-800' },
      low: { label: 'منخفضة', className: 'bg-green-100 text-green-800' },
    };
    const { label, className } = config[priority] || config.medium;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-bold ${className}`}>
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-8 rounded-2xl shadow-lg text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
              <Target className="w-10 h-10" />
              🎯 قائمة العملاء المحتملين
            </h1>
            <p className="text-xl text-purple-100">
              اسحب العملاء وابدأ التواصل معهم
            </p>
          </div>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-6 py-3 rounded-xl transition-all"
          >
            <RefreshCw className="w-5 h-5" />
            تحديث
          </button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-xl shadow-lg text-white">
          <div className="flex items-center justify-between mb-2">
            <Users className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">إجمالي العملاء</p>
          <p className="text-4xl font-bold">{poolStats?.total || 0}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 p-6 rounded-xl shadow-lg text-white">
          <div className="flex items-center justify-between mb-2">
            <Zap className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">متاح للسحب</p>
          <p className="text-4xl font-bold">{poolStats?.available || 0}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 p-6 rounded-xl shadow-lg text-white">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">تم السحب</p>
          <p className="text-4xl font-bold">{poolStats?.assigned || 0}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 p-6 rounded-xl shadow-lg text-white">
          <div className="flex items-center justify-between mb-2">
            <Target className="w-8 h-8 opacity-80" />
          </div>
          <p className="text-sm opacity-90">معدل التحويل</p>
          <p className="text-4xl font-bold">
            {poolStats?.total > 0 ? Math.round((poolStats.assigned / poolStats.total) * 100) : 0}%
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Search */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <Search className="w-4 h-4" />
              بحث
            </label>
            <input
              type="text"
              placeholder="ابحث بالاسم، الهاتف، البريد..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
            />
          </div>

          {/* Source Filter */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <Filter className="w-4 h-4" />
              المصدر
            </label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">كل المصادر</option>
              <option value="facebook">فيسبوك</option>
              <option value="instagram">إنستجرام</option>
              <option value="website">الموقع</option>
              <option value="referral">إحالة</option>
              <option value="phone_call">مكالمة هاتفية</option>
              <option value="walk_in">زيارة مباشرة</option>
              <option value="other">أخرى</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <TrendingUp className="w-4 h-4" />
              الأولوية
            </label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-purple-500"
            >
              <option value="all">كل الأولويات</option>
              <option value="urgent">عاجل</option>
              <option value="high">عالية</option>
              <option value="medium">متوسطة</option>
              <option value="low">منخفضة</option>
            </select>
          </div>
        </div>
      </div>

      {/* Leads List */}
      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-purple-600 mb-4"></div>
            <p className="text-gray-600">جاري تحميل العملاء...</p>
          </div>
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-md text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-700 mb-2">لا توجد عملاء متاحين</h3>
          <p className="text-gray-500">جميع العملاء تم سحبهم أو لا يوجد عملاء جدد</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="p-4 bg-gray-50 border-b flex items-center justify-between">
            <h3 className="text-lg font-bold">
              العملاء المتاحين ({filteredLeads.length})
            </h3>
            <button className="flex items-center gap-2 px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200">
              <Download className="w-4 h-4" />
              تصدير
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-l from-gray-700 to-gray-800 text-white">
                  <th className="px-4 py-3 text-right text-sm font-bold">#</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">الاسم</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">الهاتف</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">البريد</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">المصدر</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">الأولوية</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">تاريخ التسجيل</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">المسجل بواسطة</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredLeads.map((item: any, index: number) => (
                  <tr key={item.lead.id} className="hover:bg-purple-50 transition-colors">
                    <td className="px-4 py-3 text-sm font-bold text-gray-600">{index + 1}</td>
                    <td className="px-4 py-3 font-medium">{item.lead.name}</td>
                    <td className="px-4 py-3 text-sm" dir="ltr">
                      <a href={`tel:${item.lead.phone1}`} className="text-blue-600 hover:underline flex items-center gap-1">
                        <Phone className="w-3 h-3" />
                        {item.lead.phone1}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {item.lead.email ? (
                        <a href={`mailto:${item.lead.email}`} className="text-blue-600 hover:underline flex items-center gap-1">
                          <Mail className="w-3 h-3" />
                          {item.lead.email}
                        </a>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                        {getSourceLabel(item.lead.source)}
                      </span>
                    </td>
                    <td className="px-4 py-3">{getPriorityBadge(item.lead.priority)}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {dayjs(item.lead.createdAt).format('DD/MM/YYYY')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">{item.createdByUser?.name || '-'}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handlePullLead(item.lead.id, item.lead.name)}
                        disabled={pullLeadMutation.isPending}
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-md transition-all"
                      >
                        <Zap className="w-4 h-4" />
                        سحب العميل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="p-4 bg-gray-50 border-t text-center text-sm text-gray-600">
            إجمالي العملاء المتاحين: <span className="font-bold text-purple-600">{filteredLeads.length}</span>
          </div>
        </div>
      )}
    </div>
  );
};
