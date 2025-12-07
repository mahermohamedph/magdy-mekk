import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Activity,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Zap,
  RefreshCw,
  Shield,
  Database,
  TrendingUp,
  FileText,
  Settings as SettingsIcon,
  Wrench,
} from 'lucide-react';
import toast from 'react-hot-toast';

export const SystemHealth = () => {
  const [showDetails, setShowDetails] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['system-health'],
    queryFn: async () => {
      const response = await api.get('/system-health/health');
      return response.data.data;
    },
  });

  const autoFixMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/system-health/auto-fix');
      return response.data;
    },
    onSuccess: (result) => {
      toast.success(result.message || 'تم الإصلاح بنجاح');
      queryClient.invalidateQueries({ queryKey: ['system-health'] });
    },
    onError: () => {
      toast.error('فشل الإصلاح التلقائي');
    },
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ok':
        return <CheckCircle className="w-6 h-6 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="w-6 h-6 text-yellow-600" />;
      case 'error':
        return <XCircle className="w-6 h-6 text-red-600" />;
      default:
        return <Activity className="w-6 h-6 text-gray-600" />;
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'ok':
        return 'bg-green-50 border-green-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ok':
        return 'bg-green-500 text-white';
      case 'warning':
        return 'bg-yellow-500 text-white';
      case 'error':
        return 'bg-red-500 text-white';
      default:
        return 'bg-gray-500 text-white';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600 mb-4"></div>
          <p className="text-xl text-gray-600">جاري فحص صحة النظام...</p>
        </div>
      </div>
    );
  }

  const summary = data?.summary;
  const checks = data?.checks || [];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="bg-gradient-to-l from-primary-500 to-primary-600 p-8 rounded-2xl shadow-lg text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-5xl font-bold mb-2 flex items-center gap-3">
              <Shield className="w-12 h-12" />
              صحة النظام
            </h1>
            <p className="text-xl text-primary-100">
              مراقبة شاملة لأداء وسلامة النظام
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => refetch()}
              disabled={isLoading}
              className="flex items-center gap-2 px-6 py-3 bg-white text-primary-600 rounded-xl hover:bg-primary-50 transition-all font-bold"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
              تحديث
            </button>
            <button
              onClick={() => autoFixMutation.mutate()}
              disabled={autoFixMutation.isPending}
              className="flex items-center gap-2 px-6 py-3 bg-yellow-500 text-white rounded-xl hover:bg-yellow-600 transition-all font-bold"
            >
              <Wrench className="w-5 h-5" />
              إصلاح تلقائي
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-md border-2 border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <Activity className="w-10 h-10 text-blue-600" />
              <span className={`px-3 py-1 rounded-full text-sm font-bold bg-blue-500 text-white`}>
                الكل
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-1">إجمالي الفحوصات</p>
            <p className="text-4xl font-bold text-blue-600">{summary.total}</p>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl shadow-md border-2 border-green-300">
            <div className="flex items-center justify-between mb-3">
              <CheckCircle className="w-10 h-10 text-green-600" />
              <span className={`px-3 py-1 rounded-full text-sm font-bold ${getStatusBadge('ok')}`}>
                ✓ سليم
              </span>
            </div>
            <p className="text-sm text-gray-700 mb-1">فحوصات ناجحة</p>
            <p className="text-4xl font-bold text-green-600">{summary.ok}</p>
          </div>

          <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 p-6 rounded-xl shadow-md border-2 border-yellow-300">
            <div className="flex items-center justify-between mb-3">
              <AlertTriangle className="w-10 h-10 text-yellow-600" />
              <span className={`px-3 py-1 rounded-full text-sm font-bold ${getStatusBadge('warning')}`}>
                ⚠ تحذير
              </span>
            </div>
            <p className="text-sm text-gray-700 mb-1">تحذيرات</p>
            <p className="text-4xl font-bold text-yellow-600">{summary.warnings}</p>
          </div>

          <div className="bg-gradient-to-br from-red-50 to-red-100 p-6 rounded-xl shadow-md border-2 border-red-300">
            <div className="flex items-center justify-between mb-3">
              <XCircle className="w-10 h-10 text-red-600" />
              <span className={`px-3 py-1 rounded-full text-sm font-bold ${getStatusBadge('error')}`}>
                ✗ خطأ
              </span>
            </div>
            <p className="text-sm text-gray-700 mb-1">أخطاء</p>
            <p className="text-4xl font-bold text-red-600">{summary.errors}</p>
          </div>
        </div>
      )}

      {/* System Health Score */}
      {summary && (
        <div className="bg-white p-6 rounded-xl shadow-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-primary-600" />
              مؤشر صحة النظام
            </h2>
            <span className="text-3xl font-bold text-primary-600">
              {summary.total > 0 ? Math.round((summary.ok / summary.total) * 100) : 0}%
            </span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-6 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                summary.errors > 0
                  ? 'bg-gradient-to-r from-red-500 to-red-600'
                  : summary.warnings > 0
                  ? 'bg-gradient-to-r from-yellow-500 to-yellow-600'
                  : 'bg-gradient-to-r from-green-500 to-green-600'
              }`}
              style={{ width: `${summary.total > 0 ? (summary.ok / summary.total) * 100 : 0}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-4 mt-4">
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{summary.ok}</div>
              <div className="text-xs text-gray-600">نجح</div>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <div className="text-2xl font-bold text-yellow-600">{summary.warnings}</div>
              <div className="text-xs text-gray-600">تحذير</div>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <div className="text-2xl font-bold text-red-600">{summary.errors}</div>
              <div className="text-xs text-gray-600">خطأ</div>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Checks */}
      <div className="bg-white p-6 rounded-xl shadow-md">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <FileText className="w-6 h-6 text-primary-600" />
          تفاصيل الفحوصات
        </h2>

        <div className="space-y-4">
          {checks.map((check: any, idx: number) => (
            <div
              key={idx}
              className={`border-2 rounded-xl overflow-hidden transition-all ${getStatusBg(check.status)}`}
            >
              <div
                className="p-4 cursor-pointer hover:bg-opacity-50"
                onClick={() => setShowDetails(showDetails === check.name ? null : check.name)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    {getStatusIcon(check.status)}
                    <div>
                      <h3 className="font-bold text-lg text-gray-800">{check.name}</h3>
                      <p className="text-sm text-gray-600">{check.message}</p>
                    </div>
                  </div>

                  <span className={`px-4 py-2 rounded-lg text-sm font-bold ${getStatusBadge(check.status)}`}>
                    {check.status === 'ok' ? '✓ سليم' : check.status === 'warning' ? '⚠ تحذير' : '✗ خطأ'}
                  </span>
                </div>
              </div>

              {showDetails === check.name && (
                <div className="border-t p-4 bg-white">
                  {check.details && (
                    <div className="mb-3">
                      <h4 className="font-bold text-sm mb-2 text-gray-700">تفاصيل:</h4>
                      <pre className="text-xs bg-gray-100 p-3 rounded overflow-x-auto">
                        {JSON.stringify(check.details, null, 2)}
                      </pre>
                    </div>
                  )}

                  {check.fix && (
                    <div className="bg-blue-50 border-2 border-blue-200 p-3 rounded-lg">
                      <h4 className="font-bold text-sm mb-1 text-blue-800 flex items-center gap-2">
                        <Zap className="w-4 h-4" />
                        الحل المقترح:
                      </h4>
                      <p className="text-sm text-blue-700">{check.fix}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

