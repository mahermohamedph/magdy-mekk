import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  X,
  User,
  Phone,
  Mail,
  Calendar,
  DollarSign,
  MapPin,
  Clock,
  Activity,
  FileText,
  TrendingUp,
} from 'lucide-react';
import dayjs from 'dayjs';
import 'dayjs/locale/ar';

dayjs.locale('ar');

interface EmployeeDetailsModalProps {
  employeeId: number;
  employeeName: string;
  onClose: () => void;
}

export const EmployeeDetailsModal = ({
  employeeId,
  employeeName,
  onClose,
}: EmployeeDetailsModalProps) => {
  const { data, isLoading } = useQuery({
    queryKey: ['employee-details', employeeId],
    queryFn: async () => {
      const response = await api.get(`/employees-stats/${employeeId}`);
      return response.data.data;
    },
    enabled: !!employeeId,
  });

  const employee = data?.employee;
  const activities = data?.activities || [];
  const recentBookings = data?.recentBookings || [];

  // Get activity type label
  const getActivityTypeLabel = (type: string) => {
    const types: Record<string, { label: string; color: string; icon: string }> = {
      call: { label: 'مكالمة', color: 'bg-blue-100 text-blue-800', icon: '📞' },
      meeting: { label: 'اجتماع', color: 'bg-purple-100 text-purple-800', icon: '🤝' },
      whatsapp: { label: 'واتساب', color: 'bg-green-100 text-green-800', icon: '💬' },
      email: { label: 'بريد إلكتروني', color: 'bg-gray-100 text-gray-800', icon: '📧' },
      note: { label: 'ملاحظة', color: 'bg-yellow-100 text-yellow-800', icon: '📝' },
      follow_up: { label: 'متابعة', color: 'bg-orange-100 text-orange-800', icon: '🔔' },
      assignment: { label: 'تعيين', color: 'bg-indigo-100 text-indigo-800', icon: '👤' },
      status_change: { label: 'تغيير الحالة', color: 'bg-pink-100 text-pink-800', icon: '🔄' },
    };
    return types[type] || { label: type, color: 'bg-gray-100 text-gray-800', icon: '📌' };
  };

  // Get booking status badge
  const getBookingStatusBadge = (status: string) => {
    const statuses: Record<string, { label: string; className: string }> = {
      pending: { label: 'معلق', className: 'bg-yellow-100 text-yellow-800' },
      confirmed: { label: 'مؤكد', className: 'bg-blue-100 text-blue-800' },
      partially_paid: { label: 'مدفوع جزئياً', className: 'bg-orange-100 text-orange-800' },
      paid: { label: 'مدفوع', className: 'bg-green-100 text-green-800' },
      cancelled: { label: 'ملغي', className: 'bg-red-100 text-red-800' },
    };
    const config = statuses[status] || { label: status, className: 'bg-gray-100 text-gray-800' };
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-bold ${config.className}`}>
        {config.label}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-l from-indigo-500 to-indigo-600 text-white p-6 sticky top-0 z-10 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
                <User className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-3xl font-bold">{employeeName}</h2>
                <p className="text-indigo-100">تفاصيل الموظف والأنشطة</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-indigo-600 mb-4"></div>
              <p className="text-gray-600">جاري تحميل التفاصيل...</p>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Employee Info */}
            {employee && (
              <div className="bg-gray-50 p-6 rounded-xl">
                <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  معلومات الموظف
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-3">
                    <Mail className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">البريد الإلكتروني</p>
                      <p className="font-medium">{employee.email || 'غير متوفر'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">رقم الهاتف</p>
                      <p className="font-medium">{employee.phone || 'غير متوفر'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Calendar className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">تاريخ الانضمام</p>
                      <p className="font-medium">
                        {employee.createdAt
                          ? dayjs(employee.createdAt).format('DD/MM/YYYY')
                          : 'غير متوفر'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Bookings */}
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                آخر الحجوزات ({recentBookings.length})
              </h3>
              {recentBookings.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl">
                  <p className="text-gray-500">لا توجد حجوزات حتى الآن</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recentBookings.map((booking: any) => (
                    <div
                      key={booking.id}
                      className="bg-white border border-gray-200 p-4 rounded-xl hover:shadow-md transition-shadow"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-bold text-indigo-600">{booking.bookingCode}</span>
                        {getBookingStatusBadge(booking.status)}
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-700">{booking.customerName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-700">
                            {booking.location} - {booking.destination}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-gray-500" />
                          <span className="text-gray-700">
                            {booking.tripDate
                              ? dayjs(booking.tripDate).format('DD/MM/YYYY')
                              : 'غير محدد'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-green-500" />
                          <span className="font-bold text-green-600">
                            {booking.totalAmount?.toLocaleString()} ج
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activities */}
            <div>
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5" />
                آخر الأنشطة ({activities.length})
              </h3>
              {activities.length === 0 ? (
                <div className="text-center py-8 bg-gray-50 rounded-xl">
                  <p className="text-gray-500">لا توجد أنشطة حتى الآن</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {activities.map((item: any, index: number) => {
                    const activityType = getActivityTypeLabel(item.activity?.type || 'note');
                    return (
                      <div
                        key={index}
                        className="bg-white border border-gray-200 p-4 rounded-xl hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <span className="text-2xl">{activityType.icon}</span>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className={`px-2 py-1 rounded-full text-xs font-bold ${activityType.color}`}>
                                {activityType.label}
                              </span>
                              {item.lead && (
                                <span className="text-sm text-gray-600">
                                  Lead: {item.lead.name || 'غير محدد'}
                                </span>
                              )}
                              {item.creator && (
                                <span className="text-xs text-gray-500">
                                  بواسطة {item.creator.name}
                                </span>
                              )}
                            </div>
                            {item.activity?.notes && (
                              <p className="text-sm text-gray-700 mb-2">{item.activity.notes}</p>
                            )}
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                              <Clock className="w-3 h-3" />
                              {item.activity?.createdAt && dayjs(item.activity.createdAt).isValid()
                                ? dayjs(item.activity.createdAt).format('DD/MM/YYYY hh:mm A')
                                : 'تاريخ غير محدد'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-4 rounded-b-2xl border-t">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-bold"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
