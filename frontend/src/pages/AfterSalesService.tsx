import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Users,
  Phone,
  Mail,
  Calendar,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock,
  MessageSquare,
  Hotel,
  Plane,
  Bus,
  FileText,
  Building2,
  Search,
  Filter,
  Eye,
  Edit,
  Plus,
} from 'lucide-react';
import dayjs from 'dayjs';

/**
 * صفحة خدمة ما بعد البيع (After Sales Service)
 * تعرض تفاصيل كاملة لكل عميل مع مشاكله وحجوزاته
 */
export const AfterSalesService = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved' | 'closed'>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [showIssueForm, setShowIssueForm] = useState(false);

  // Fetch customers with their issues and bookings
  const { data: customersData, isLoading } = useQuery({
    queryKey: ['after-sales-customers', statusFilter],
    queryFn: async () => {
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      const response = await api.get('/after-sales/customers', { params });
      return response.data.data || [];
    },
  });

  // Fetch customer details when selected
  const { data: customerDetails } = useQuery({
    queryKey: ['after-sales-customer-details', selectedCustomer?.id],
    queryFn: async () => {
      if (!selectedCustomer?.id) return null;
      const response = await api.get(`/after-sales/customers/${selectedCustomer.id}/details`);
      return response.data.data;
    },
    enabled: !!selectedCustomer?.id,
  });

  // Filter customers
  const filteredCustomers = useMemo(() => {
    if (!customersData) return [];
    let filtered = customersData;

    if (search) {
      const searchLower = search.toLowerCase();
      filtered = filtered.filter((customer: any) =>
        customer.name?.toLowerCase().includes(searchLower) ||
        customer.phone?.toLowerCase().includes(searchLower) ||
        customer.email?.toLowerCase().includes(searchLower) ||
        customer.id?.toString().includes(searchLower)
      );
    }

    return filtered;
  }, [customersData, search]);

  const getStatusColor = (status: string) => {
    const colors: any = {
      open: 'bg-red-100 text-red-700 border-red-300',
      resolved: 'bg-green-100 text-green-700 border-green-300',
      closed: 'bg-gray-100 text-gray-700 border-gray-300',
      in_progress: 'bg-yellow-100 text-yellow-700 border-yellow-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      open: 'مفتوح',
      resolved: 'تم الحل',
      closed: 'مغلق',
      in_progress: 'قيد المعالجة',
    };
    return labels[status] || status;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MessageSquare className="w-8 h-8 text-purple-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">خدمة ما بعد البيع</h1>
            <p className="text-sm text-gray-500 mt-1">إدارة المشاكل وخدمة العملاء - تفاصيل كاملة لكل عميل</p>
          </div>
        </div>
        {selectedCustomer && (
          <button
            onClick={() => setShowIssueForm(true)}
            className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            إضافة مشكلة جديدة
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Customers List */}
        <div className="lg:col-span-1 space-y-4">
          {/* Filters */}
          <div className="bg-white p-4 rounded-xl shadow-sm border">
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="بحث بالاسم، الهاتف، البريد..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pr-10 px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">حالة المشاكل</label>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  <option value="all">الكل</option>
                  <option value="open">مفتوحة</option>
                  <option value="resolved">تم الحل</option>
                  <option value="closed">مغلقة</option>
                </select>
              </div>
            </div>
          </div>

          {/* Customers List */}
          <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
            <div className="p-4 border-b bg-gray-50">
              <h3 className="font-bold text-gray-900">قائمة العملاء</h3>
            </div>
            <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
              {isLoading ? (
                <div className="text-center py-12">
                  <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                </div>
              ) : filteredCustomers.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <Users className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                  <p>لا توجد عملاء</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-200">
                  {filteredCustomers.map((customer: any) => {
                    const openIssues = customer.issues?.filter((i: any) => i.status === 'open').length || 0;
                    const isSelected = selectedCustomer?.id === customer.id;

                    return (
                      <div
                        key={customer.id}
                        onClick={() => setSelectedCustomer(customer)}
                        className={`p-4 cursor-pointer transition-colors ${
                          isSelected ? 'bg-purple-50 border-r-4 border-purple-600' : 'hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900">{customer.name}</h4>
                            <div className="flex items-center gap-2 mt-1 text-sm text-gray-600">
                              {customer.phone && (
                                <span className="flex items-center gap-1">
                                  <Phone className="w-3 h-3" />
                                  {customer.phone}
                                </span>
                              )}
                              {customer.email && (
                                <span className="flex items-center gap-1">
                                  <Mail className="w-3 h-3" />
                                  {customer.email}
                                </span>
                              )}
                            </div>
                            {openIssues > 0 && (
                              <div className="mt-2 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-red-600" />
                                <span className="text-xs font-bold text-red-600">
                                  {openIssues} مشكلة مفتوحة
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="text-xs text-gray-500">
                            {customer.totalBookings || 0} حجز
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Customer Details */}
        <div className="lg:col-span-2 space-y-6">
          {selectedCustomer ? (
            <>
              {/* Customer Info Card */}
              <div className="bg-white rounded-xl shadow-sm border p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                      <Users className="w-8 h-8 text-purple-600" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">{selectedCustomer.name}</h2>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        {selectedCustomer.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-4 h-4" />
                            {selectedCustomer.phone}
                          </span>
                        )}
                        {selectedCustomer.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-4 h-4" />
                            {selectedCustomer.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedCustomer(null)}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>
                </div>

                {/* Stats */}
                {customerDetails && (
                  <div className="grid grid-cols-4 gap-4 mt-6 pt-6 border-t">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">{customerDetails.totalBookings || 0}</p>
                      <p className="text-xs text-gray-600 mt-1">إجمالي الحجوزات</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">{customerDetails.totalSpent || 0}</p>
                      <p className="text-xs text-gray-600 mt-1">إجمالي الإنفاق (ج.م)</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">
                        {customerDetails.openIssues?.length || 0}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">مشاكل مفتوحة</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-purple-600">
                        {customerDetails.resolvedIssues?.length || 0}
                      </p>
                      <p className="text-xs text-gray-600 mt-1">مشاكل محلولة</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Issues Section */}
              <div className="bg-white rounded-xl shadow-sm border">
                <div className="p-6 border-b bg-gray-50">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-red-600" />
                    المشاكل والشكاوى
                  </h3>
                </div>
                <div className="p-6 space-y-4">
                  {customerDetails?.issues?.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-2 text-green-300" />
                      <p>لا توجد مشاكل مسجلة</p>
                    </div>
                  ) : (
                    customerDetails?.issues?.map((issue: any) => (
                      <div
                        key={issue.id}
                        className="p-4 border-2 rounded-lg border-gray-200 hover:border-purple-300 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1">
                            <h4 className="font-bold text-gray-900">{issue.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">{issue.description}</p>
                          </div>
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(
                              issue.status
                            )}`}
                          >
                            {getStatusLabel(issue.status)}
                          </span>
                        </div>
                        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {dayjs(issue.createdAt).format('DD/MM/YYYY')}
                          </span>
                          {issue.assignedTo && (
                            <span>المسؤول: {issue.assignedTo}</span>
                          )}
                          {issue.priority && (
                            <span className={`font-bold ${
                              issue.priority === 'high' ? 'text-red-600' :
                              issue.priority === 'medium' ? 'text-yellow-600' : 'text-gray-600'
                            }`}>
                              أولوية: {issue.priority === 'high' ? 'عالية' : issue.priority === 'medium' ? 'متوسطة' : 'منخفضة'}
                            </span>
                          )}
                        </div>
                        {issue.notes && (
                          <div className="mt-3 p-3 bg-gray-50 rounded text-sm text-gray-700">
                            <strong>ملاحظات:</strong> {issue.notes}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Bookings Section */}
              <div className="bg-white rounded-xl shadow-sm border">
                <div className="p-6 border-b bg-gray-50">
                  <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    الحجوزات السابقة
                  </h3>
                </div>
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">نوع الحجز</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">التفاصيل</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">التاريخ</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">المبلغ</th>
                          <th className="px-4 py-3 text-right text-xs font-bold text-gray-600 uppercase">الحالة</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {customerDetails?.bookings?.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                              لا توجد حجوزات
                            </td>
                          </tr>
                        ) : (
                          customerDetails?.bookings?.map((booking: any) => (
                            <tr key={booking.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  {booking.type === 'hotel' && <Hotel className="w-4 h-4 text-orange-600" />}
                                  {booking.type === 'flight' && <Plane className="w-4 h-4 text-purple-600" />}
                                  {booking.type === 'bus' && <Bus className="w-4 h-4 text-blue-600" />}
                                  <span className="text-sm font-bold text-gray-900">
                                    {booking.type === 'hotel' ? 'فندق' :
                                     booking.type === 'flight' ? 'طيران' :
                                     booking.type === 'bus' ? 'باص' : booking.type}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="text-sm">
                                  <p className="font-bold text-gray-900">{booking.details || '-'}</p>
                                  {booking.hotelName && (
                                    <p className="text-xs text-gray-500 mt-1">
                                      <Hotel className="w-3 h-3 inline" /> {booking.hotelName}
                                    </p>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                                {booking.date ? dayjs(booking.date).format('DD/MM/YYYY') : '-'}
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className="font-bold text-green-600">
                                  {booking.amount?.toLocaleString() || 0} ج.م
                                </span>
                              </td>
                              <td className="px-4 py-3 whitespace-nowrap">
                                <span className={`px-2 py-1 rounded text-xs font-bold ${
                                  booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                                  booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                                  'bg-yellow-100 text-yellow-700'
                                }`}>
                                  {booking.status === 'confirmed' ? 'مؤكد' :
                                   booking.status === 'cancelled' ? 'ملغي' : booking.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Hotels Section */}
              {customerDetails?.hotels && customerDetails.hotels.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border">
                  <div className="p-6 border-b bg-gray-50">
                    <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                      <Hotel className="w-5 h-5 text-orange-600" />
                      الفنادق المحجوزة
                    </h3>
                  </div>
                  <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {customerDetails.hotels.map((hotel: any) => (
                        <div key={hotel.id} className="p-4 border-2 border-gray-200 rounded-lg">
                          <h4 className="font-bold text-gray-900">{hotel.name}</h4>
                          <div className="mt-2 text-sm text-gray-600 space-y-1">
                            {hotel.city && <p>📍 {hotel.city}</p>}
                            {hotel.checkIn && hotel.checkOut && (
                              <p>
                                📅 من {dayjs(hotel.checkIn).format('DD/MM/YYYY')} إلى{' '}
                                {dayjs(hotel.checkOut).format('DD/MM/YYYY')}
                              </p>
                            )}
                            {hotel.roomType && <p>🛏️ {hotel.roomType}</p>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
              <Eye className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">اختر عميلاً لعرض التفاصيل</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

