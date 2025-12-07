import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { QuickAddLead } from '@/components/QuickAddLead';
import {
  Users,
  Phone,
  Mail,
  Calendar,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Clock,
  DollarSign,
  Eye,
  Edit,
  MessageSquare,
  Target,
  AlertCircle,
  Star,
  MapPin,
  CreditCard,
  Activity,
  PieChart,
  BarChart3,
  Filter,
} from 'lucide-react';
import dayjs from 'dayjs';

export const CRM = () => {
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [activeView, setActiveView] = useState<'360' | 'segments' | 'followups' | 'analytics'>('360');
  const [segmentFilter, setSegmentFilter] = useState('all');
  const [showQuickAddLead, setShowQuickAddLead] = useState(false);

  // Get all customers
  const { data: customersData, isLoading: customersLoading } = useQuery({
    queryKey: ['crm-customers'],
    queryFn: async () => {
      const response = await api.get('/customers', { params: { page: 1, pageSize: 1000 } });
      return response.data.data || [];
    },
  });

  // Get customer 360 view
  const { data: customer360, isLoading: loading360 } = useQuery({
    queryKey: ['customer-360', selectedCustomer?.id],
    queryFn: async () => {
      if (!selectedCustomer) return null;
      const response = await api.get(`/crm/customers/${selectedCustomer.id}/360`);
      return response.data.data;
    },
    enabled: !!selectedCustomer && activeView === '360',
  });

  // Get customer segments
  const { data: segments, isLoading: segmentsLoading } = useQuery({
    queryKey: ['crm-segments'],
    queryFn: async () => {
      const response = await api.get('/crm/segments');
      return response.data.data;
    },
    enabled: activeView === 'segments',
  });

  // Get follow-ups
  const { data: followUps, isLoading: followUpsLoading } = useQuery({
    queryKey: ['crm-followups'],
    queryFn: async () => {
      const response = await api.get('/crm/follow-ups');
      return response.data.data;
    },
    enabled: activeView === 'followups',
  });

  // Get analytics
  const { data: analytics, isLoading: analyticsLoading } = useQuery({
    queryKey: ['crm-analytics'],
    queryFn: async () => {
      const response = await api.get('/crm/analytics');
      return response.data.data;
    },
    enabled: activeView === 'analytics',
  });

  const getStatusColor = (status: string) => {
    const colors: any = {
      active: 'bg-green-100 text-green-800 border-green-300',
      regular: 'bg-blue-100 text-blue-800 border-blue-300',
      at_risk: 'bg-orange-100 text-orange-800 border-orange-300',
      inactive: 'bg-gray-100 text-gray-800 border-gray-300',
      new: 'bg-purple-100 text-purple-800 border-purple-300',
      prospect: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      active: 'نشط جداً',
      regular: 'منتظم',
      at_risk: 'معرض للخسارة',
      inactive: 'غير نشط',
      new: 'جديد',
      prospect: 'محتمل',
    };
    return labels[status] || status;
  };

  const getSegmentLabel = (segment: string) => {
    const labels: any = {
      vip: 'VIP - عميل مميز',
      regular: 'منتظم',
      occasional: 'أحياناً',
      'one-time': 'مرة واحدة',
      oneTime: 'مرة واحدة',
    };
    return labels[segment] || segment;
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-l from-indigo-50 to-white p-6 rounded-2xl shadow-md border-r-4 border-indigo-500">
        <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
          <Activity className="w-10 h-10 text-indigo-600" />
          🎯 نظام CRM - إدارة علاقات العملاء الاحترافي
        </h1>
        <p className="text-gray-600">نظام شامل لإدارة وتحليل علاقات العملاء ومتابعة رحلتهم مع الشركة</p>
      </div>

      {/* Quick Add Lead Button */}
      <div className="flex justify-center">
        <button
          onClick={() => setShowQuickAddLead(true)}
          className="flex items-center gap-3 px-8 py-4 bg-gradient-to-l from-green-500 to-green-600 text-white rounded-2xl hover:shadow-2xl hover:scale-105 transition-all font-bold text-lg"
        >
          <Users className="w-6 h-6" />
          ➕ إضافة عميل محتمل سريع (Lead)
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white rounded-xl shadow-md p-2 flex gap-2">
        <button
          onClick={() => setActiveView('360')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            activeView === '360'
              ? 'bg-gradient-to-l from-indigo-500 to-indigo-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <Eye className="w-5 h-5" />
          رؤية شاملة 360
        </button>
        <button
          onClick={() => setActiveView('segments')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            activeView === 'segments'
              ? 'bg-gradient-to-l from-purple-500 to-purple-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <PieChart className="w-5 h-5" />
          التقسيمات
        </button>
        <button
          onClick={() => setActiveView('followups')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            activeView === 'followups'
              ? 'bg-gradient-to-l from-orange-500 to-orange-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <Clock className="w-5 h-5" />
          المتابعات المطلوبة
        </button>
        <button
          onClick={() => setActiveView('analytics')}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
            activeView === 'analytics'
              ? 'bg-gradient-to-l from-green-500 to-green-600 text-white shadow-md'
              : 'hover:bg-gray-100'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          التحليلات
        </button>
      </div>

      {/* 360 View */}
      {activeView === '360' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customers List */}
          <div className="lg:col-span-1 bg-white rounded-xl shadow-md p-4 max-h-[800px] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 sticky top-0 bg-white pb-2 flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-600" />
              قائمة العملاء ({customersData?.length || 0})
            </h2>

            {customersLoading ? (
              <div className="text-center py-8">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              </div>
            ) : (
              <div className="space-y-3">
                {customersData?.map((customer: any) => (
                  <div
                    key={customer.id}
                    onClick={() => setSelectedCustomer(customer)}
                    className={`p-4 rounded-lg cursor-pointer transition-all border-2 ${
                      selectedCustomer?.id === customer.id
                        ? 'border-indigo-500 bg-indigo-50 shadow-md'
                        : 'border-gray-200 hover:border-indigo-300 hover:shadow-md'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-bold text-lg">{customer.name}</h3>
                        <p className="text-sm text-gray-600">{customer.customerCode}</p>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2 text-gray-600">
                        <Phone className="w-4 h-4" />
                        <span>{customer.phone1}</span>
                      </div>
                      {customer.email && (
                        <div className="flex items-center gap-2 text-gray-600">
                          <Mail className="w-4 h-4" />
                          <span className="truncate">{customer.email}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Customer 360 Details */}
          <div className="lg:col-span-2 space-y-6">
            {!selectedCustomer ? (
              <div className="bg-white rounded-xl shadow-md p-12 text-center">
                <Users className="w-24 h-24 text-gray-300 mx-auto mb-4" />
                <p className="text-xl text-gray-600">اختر عميل من القائمة لعرض التفاصيل الكاملة</p>
              </div>
            ) : loading360 ? (
              <div className="bg-white rounded-xl shadow-md p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
              </div>
            ) : customer360 ? (
              <>
                {/* Customer Header */}
                <div className="bg-gradient-to-l from-indigo-500 to-indigo-600 text-white rounded-xl shadow-lg p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-3xl font-bold mb-2">{customer360.customer.name}</h2>
                      <p className="text-indigo-100">{customer360.customer.customerCode}</p>
                    </div>
                    <div className="flex gap-2">
                      <span className={`px-4 py-2 rounded-lg text-sm font-medium border ${getStatusColor(customer360.customer.status)}`}>
                        {getStatusLabel(customer360.customer.status)}
                      </span>
                      <span className="px-4 py-2 rounded-lg text-sm font-medium bg-white/20">
                        {getSegmentLabel(customer360.customer.segment)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Calendar className="w-5 h-5" />
                        <p className="text-xs">إجمالي الحجوزات</p>
                      </div>
                      <p className="text-2xl font-bold">{customer360.metrics.totalBookings}</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <DollarSign className="w-5 h-5" />
                        <p className="text-xs">إجمالي الإنفاق</p>
                      </div>
                      <p className="text-2xl font-bold">{customer360.metrics.totalSpent?.toFixed(0)}</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle className="w-5 h-5" />
                        <p className="text-xs">حجوزات مكتملة</p>
                      </div>
                      <p className="text-2xl font-bold">{customer360.metrics.completedBookings}</p>
                    </div>

                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <TrendingUp className="w-5 h-5" />
                        <p className="text-xs">متوسط الحجز</p>
                      </div>
                      <p className="text-2xl font-bold">{customer360.metrics.avgBookingValue?.toFixed(0)}</p>
                    </div>
                  </div>
                </div>

                {/* Lifecycle & Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-indigo-600" />
                      دورة حياة العميل
                    </h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm">أول حجز</span>
                        <span className="font-bold">{customer360.lifecycle.firstBookingDate || '-'}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm">آخر حجز</span>
                        <span className="font-bold">{customer360.lifecycle.lastBookingDate || '-'}</span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm">منذ آخر حجز</span>
                        <span className="font-bold text-orange-600">
                          {customer360.lifecycle.daysSinceLastBooking || 0} يوم
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                        <span className="text-sm">عمر العميل</span>
                        <span className="font-bold">{customer360.lifecycle.customerAge} يوم</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-purple-600" />
                      الوجهات المفضلة
                    </h3>
                    <div className="space-y-2">
                      {customer360.preferences.preferredDestinations.map((dest: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                          <span className="font-medium">{dest.destination}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">{dest.count} رحلة</span>
                            <Star className="w-4 h-4 text-yellow-500 fill-current" />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Payment Preferences */}
                <div className="bg-white rounded-xl shadow-md p-6">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-green-600" />
                    طرق الدفع المفضلة
                  </h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {customer360.preferences.paymentMethods.map((method: any, idx: number) => (
                      <div key={idx} className="p-4 bg-green-50 rounded-lg text-center">
                        <p className="text-2xl font-bold text-green-600">{method.count}</p>
                        <p className="text-sm text-gray-600 mt-1">{method.method}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-white rounded-xl shadow-md p-6">
                  <h3 className="text-lg font-bold mb-4">آخر النشاطات</h3>
                  <div className="space-y-4">
                    {customer360.recentActivity.bookings.slice(0, 3).map((booking: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100">
                        <div>
                          <p className="font-bold text-primary-600">{booking.bookingCode}</p>
                          <p className="text-sm text-gray-600">{booking.location} - {booking.tripDate}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">{booking.totalPrice} جنيه</p>
                          <span className={`text-xs px-2 py-1 rounded ${getStatusColor(booking.status)}`}>
                            {booking.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-xl shadow-md p-6">
                  <h3 className="text-lg font-bold mb-4">إجراءات سريعة</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <button className="flex flex-col items-center gap-2 p-4 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors">
                      <Phone className="w-6 h-6" />
                      <span className="text-sm font-medium">اتصال</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-4 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors">
                      <MessageSquare className="w-6 h-6" />
                      <span className="text-sm font-medium">WhatsApp</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-4 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors">
                      <Mail className="w-6 h-6" />
                      <span className="text-sm font-medium">بريد</span>
                    </button>
                    <button className="flex flex-col items-center gap-2 p-4 bg-orange-50 text-orange-700 rounded-lg hover:bg-orange-100 transition-colors">
                      <Calendar className="w-6 h-6" />
                      <span className="text-sm font-medium">حجز جديد</span>
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </div>
      )}

      {/* Segments View */}
      {activeView === 'segments' && (
        <div className="space-y-6">
          {segmentsLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                {['vip', 'regular', 'occasional', 'oneTime', 'prospects'].map((segment) => (
                  <div
                    key={segment}
                    className="bg-white rounded-xl shadow-md p-6 text-center hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => setSegmentFilter(segment)}
                  >
                    <div className="text-4xl font-bold text-purple-600 mb-2">
                      {segments?.[segment]?.length || 0}
                    </div>
                    <div className="text-sm font-medium text-gray-700">
                      {getSegmentLabel(segment)}
                    </div>
                  </div>
                ))}
              </div>

              {segmentFilter !== 'all' && segments?.[segmentFilter] && (
                <div className="bg-white rounded-xl shadow-md p-6">
                  <h3 className="text-xl font-bold mb-4">{getSegmentLabel(segmentFilter)}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {segments[segmentFilter].map((customer: any) => (
                      <div
                        key={customer.id}
                        className="p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 transition-colors"
                      >
                        <h4 className="font-bold mb-2">{customer.name}</h4>
                        <div className="text-sm space-y-1">
                          <p><span className="text-gray-600">الحجوزات:</span> <strong>{customer.bookingsCount}</strong></p>
                          <p><span className="text-gray-600">الإنفاق:</span> <strong>{customer.totalSpent?.toFixed(0)} جنيه</strong></p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Follow-ups View */}
      {activeView === 'followups' && (
        <div className="space-y-6">
          {followUpsLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { key: 'urgent', label: 'عاجل (90+ يوم)', color: 'red' },
                  { key: 'soon', label: 'قريباً (60-89 يوم)', color: 'orange' },
                  { key: 'planned', label: 'مخطط (30-59 يوم)', color: 'yellow' },
                ].map(({ key, label, color }) => (
                  <div key={key} className="bg-white rounded-xl shadow-md p-6">
                    <h3 className={`text-lg font-bold mb-4 text-${color}-600`}>{label}</h3>
                    <div className="space-y-3">
                      {followUps?.[key]?.slice(0, 5).map((customer: any) => (
                        <div
                          key={customer.id}
                          className={`p-3 bg-${color}-50 rounded-lg`}
                        >
                          <p className="font-bold">{customer.name}</p>
                          <p className="text-xs text-gray-600">
                            آخر حجز: {customer.daysSinceLastBooking} يوم
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Analytics View */}
      {activeView === 'analytics' && (
        <div className="space-y-6">
          {analyticsLoading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">إجمالي العملاء</p>
                  <p className="text-4xl font-bold">{analytics?.overview.totalCustomers}</p>
                </div>
                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">العملاء النشطون</p>
                  <p className="text-4xl font-bold">{analytics?.overview.activeCustomers}</p>
                </div>
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">معدل النشاط</p>
                  <p className="text-4xl font-bold">{analytics?.overview.activationRate?.toFixed(1)}%</p>
                </div>
                <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
                  <p className="text-sm opacity-90 mb-2">معدل الاحتفاظ</p>
                  <p className="text-4xl font-bold">{analytics?.overview.retentionRate}%</p>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-bold mb-4">اكتساب العملاء الشهري</h3>
                <div className="space-y-2">
                  {analytics?.trends.acquisitionByMonth.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">{item.month}</span>
                      <span className="font-bold text-green-600">{item.count} عميل</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-xl font-bold mb-4">توزيع القيمة الدائمة للعميل (CLV)</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-6 bg-yellow-50 rounded-lg text-center">
                    <p className="text-3xl font-bold text-yellow-600">{analytics?.distribution.clv.low}</p>
                    <p className="text-sm text-gray-600 mt-2">أقل من 5,000</p>
                  </div>
                  <div className="p-6 bg-orange-50 rounded-lg text-center">
                    <p className="text-3xl font-bold text-orange-600">{analytics?.distribution.clv.medium}</p>
                    <p className="text-sm text-gray-600 mt-2">5,000 - 15,000</p>
                  </div>
                  <div className="p-6 bg-green-50 rounded-lg text-center">
                    <p className="text-3xl font-bold text-green-600">{analytics?.distribution.clv.high}</p>
                    <p className="text-sm text-gray-600 mt-2">أكثر من 15,000</p>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Quick Add Lead Modal */}
      {showQuickAddLead && (
        <QuickAddLead
          onClose={() => setShowQuickAddLead(false)}
        />
      )}
    </div>
  );
};
