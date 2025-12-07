import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Search, Filter, Calendar, User, Activity, AlertCircle, CheckCircle, XCircle, Eye } from 'lucide-react';
import dayjs from 'dayjs';

export const ModificationsTracking = () => {
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [actionFilter, setActionFilter] = useState('');
  const [entityTypeFilter, setEntityTypeFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<any>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, actionFilter, entityTypeFilter, fromDate, toDate, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('pageSize', pageSize.toString());
      if (actionFilter) params.append('action', actionFilter);
      if (entityTypeFilter) params.append('entityType', entityTypeFilter);
      if (fromDate) params.append('fromDate', fromDate);
      if (toDate) params.append('toDate', toDate);
      if (search) params.append('search', search);

      const res = await api.get(`/audit-logs?${params.toString()}`);
      return res.data;
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['audit-logs-stats', fromDate, toDate],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (fromDate) params.append('fromDate', fromDate);
      if (toDate) params.append('toDate', toDate);
      const res = await api.get(`/audit-logs/stats?${params.toString()}`);
      return res.data.data;
    },
  });

  const getActionColor = (action: string) => {
    switch (action) {
      case 'create': return 'bg-green-100 text-green-800';
      case 'update': return 'bg-blue-100 text-blue-800';
      case 'delete': return 'bg-red-100 text-red-800';
      case 'view': return 'bg-gray-100 text-gray-800';
      case 'login': return 'bg-purple-100 text-purple-800';
      case 'transfer': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-600" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      default: return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      create: 'إنشاء',
      update: 'تعديل',
      delete: 'حذف',
      view: 'عرض',
      login: 'تسجيل دخول',
      logout: 'تسجيل خروج',
      transfer: 'تحويل',
    };
    return labels[action] || action;
  };

  const getEntityTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      booking: 'حجز',
      customer: 'عميل',
      flight: 'رحلة طيران',
      payment: 'دفع',
      user: 'مستخدم',
      role: 'دور',
      hotel: 'فندق',
      package: 'باكيدج',
      bus: 'حافلة',
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Activity className="w-8 h-8 text-primary-600" />
            متابعة التعديلات
          </h1>
          <p className="text-gray-500 mt-1">سجل شامل لجميع العمليات في النظام</p>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
            <div className="text-2xl font-bold text-gray-900">{stats.totalOperations || 0}</div>
            <div className="text-sm text-gray-500">إجمالي العمليات</div>
          </div>
          <div className="bg-green-50 p-4 rounded-xl shadow-sm border border-green-100">
            <div className="text-2xl font-bold text-green-700">{stats.createCount || 0}</div>
            <div className="text-sm text-green-600">عمليات إنشاء</div>
          </div>
          <div className="bg-blue-50 p-4 rounded-xl shadow-sm border border-blue-100">
            <div className="text-2xl font-bold text-blue-700">{stats.updateCount || 0}</div>
            <div className="text-sm text-blue-600">عمليات تعديل</div>
          </div>
          <div className="bg-red-50 p-4 rounded-xl shadow-sm border border-red-100">
            <div className="text-2xl font-bold text-red-700">{stats.deleteCount || 0}</div>
            <div className="text-sm text-red-600">عمليات حذف</div>
          </div>
          <div className="bg-orange-50 p-4 rounded-xl shadow-sm border border-orange-100">
            <div className="text-2xl font-bold text-orange-700">{stats.errorCount || 0}</div>
            <div className="text-sm text-orange-600">أخطاء</div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">بحث</label>
            <div className="relative">
              <Search className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="بحث في الوصف أو اسم المستخدم..."
                className="w-full pr-9 pl-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نوع العملية</label>
            <select
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
            >
              <option value="">الكل</option>
              <option value="create">إنشاء</option>
              <option value="update">تعديل</option>
              <option value="delete">حذف</option>
              <option value="view">عرض</option>
              <option value="transfer">تحويل</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نوع الكيان</label>
            <select
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={entityTypeFilter}
              onChange={(e) => setEntityTypeFilter(e.target.value)}
            >
              <option value="">الكل</option>
              <option value="booking">حجز</option>
              <option value="customer">عميل</option>
              <option value="flight">رحلة طيران</option>
              <option value="payment">دفع</option>
              <option value="user">مستخدم</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">من تاريخ</label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">إلى تاريخ</label>
            <input
              type="date"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-primary-500"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ والوقت</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المستخدم</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">العملية</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">نوع الكيان</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الوصف</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  </td>
                </tr>
              ) : data?.data?.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    لا توجد سجلات مطابقة
                  </td>
                </tr>
              ) : (
                data?.data?.map((log: any) => (
                  <tr key={log.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {dayjs(log.timestamp).format('YYYY-MM-DD HH:mm:ss')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">{log.userName}</div>
                          {log.userRole && (
                            <div className="text-xs text-gray-500">{log.userRole}</div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full font-bold ${getActionColor(log.action)}`}>
                        {getActionLabel(log.action)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {getEntityTypeLabel(log.entityType)}
                      {log.entityId && <span className="text-gray-400 mr-1">#{log.entityId}</span>}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700 max-w-md truncate">
                      {log.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        {getStatusIcon(log.status)}
                        <span className="text-xs text-gray-600">{log.status === 'success' ? 'نجح' : log.status === 'error' ? 'فشل' : 'تحذير'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="text-primary-600 hover:text-primary-800 p-1"
                        title="عرض التفاصيل"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data?.pagination && (
          <div className="bg-gray-50 px-6 py-4 border-t flex items-center justify-between">
            <div className="text-sm text-gray-700">
              عرض {((data.pagination.page - 1) * data.pagination.pageSize) + 1} إلى {Math.min(data.pagination.page * data.pagination.pageSize, data.pagination.total)} من {data.pagination.total}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={data.pagination.page === 1}
                className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                السابق
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={data.pagination.page >= data.pagination.totalPages}
                className="px-4 py-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold">تفاصيل العملية</h3>
                <p className="text-primary-100 text-sm mt-1">{dayjs(selectedLog.timestamp).format('YYYY-MM-DD HH:mm:ss')}</p>
              </div>
              <button onClick={() => setSelectedLog(null)} className="p-2 hover:bg-white/20 rounded-lg">
                <XCircle className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">المستخدم</p>
                  <p className="font-bold">{selectedLog.userName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الدور</p>
                  <p className="font-bold">{selectedLog.userRole || '-'}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">العملية</p>
                  <span className={`px-2 py-1 text-xs rounded-full font-bold ${getActionColor(selectedLog.action)}`}>
                    {getActionLabel(selectedLog.action)}
                  </span>
                </div>
                <div>
                  <p className="text-sm text-gray-500">نوع الكيان</p>
                  <p className="font-bold">{getEntityTypeLabel(selectedLog.entityType)} {selectedLog.entityId && `#${selectedLog.entityId}`}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الوصف</p>
                  <p className="font-bold">{selectedLog.description}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">الحالة</p>
                  <div className="flex items-center gap-1">
                    {getStatusIcon(selectedLog.status)}
                    <span className="font-bold">{selectedLog.status === 'success' ? 'نجح' : selectedLog.status === 'error' ? 'فشل' : 'تحذير'}</span>
                  </div>
                </div>
                {selectedLog.endpoint && (
                  <div className="col-span-2">
                    <p className="text-sm text-gray-500">Endpoint</p>
                    <p className="font-mono text-sm">{selectedLog.method} {selectedLog.endpoint}</p>
                  </div>
                )}
              </div>

              {selectedLog.oldValues && (
                <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200">
                  <h4 className="font-bold text-yellow-900 mb-2">القيم القديمة</h4>
                  <pre className="text-xs overflow-auto bg-white p-3 rounded border">
                    {JSON.stringify(selectedLog.oldValues, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.newValues && (
                <div className="bg-green-50 rounded-xl p-4 border border-green-200">
                  <h4 className="font-bold text-green-900 mb-2">القيم الجديدة</h4>
                  <pre className="text-xs overflow-auto bg-white p-3 rounded border">
                    {JSON.stringify(selectedLog.newValues, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.details && (
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-200">
                  <h4 className="font-bold text-blue-900 mb-2">تفاصيل إضافية</h4>
                  <pre className="text-xs overflow-auto bg-white p-3 rounded border">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              )}

              {selectedLog.errorMessage && (
                <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                  <h4 className="font-bold text-red-900 mb-2">رسالة الخطأ</h4>
                  <p className="text-sm text-red-800">{selectedLog.errorMessage}</p>
                </div>
              )}
            </div>

            <div className="p-6 border-t flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

