import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Key, Copy, Shield, Lock, Calendar, Activity } from 'lucide-react';

export const SecretLicensePanel = () => {
  const queryClient = useQueryClient();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [hardwareId, setHardwareId] = useState('');
  const [days, setDays] = useState(30);
  const [generatedKey, setGeneratedKey] = useState('');

  // Secret password
  const SECRET_PASSWORD = '100200';

  // Handle login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === SECRET_PASSWORD) {
      setIsAuthenticated(true);
      toast.success('تم الدخول بنجاح!');
    } else {
      toast.error('كلمة السر خاطئة!');
      setPassword('');
    }
  };

  // Get all licenses
  const { data: licensesData } = useQuery({
    queryKey: ['secret-licenses'],
    queryFn: async () => {
      const response = await api.get('/license/all', {
        headers: { 'x-dev-password': SECRET_PASSWORD },
      });
      return response.data.data;
    },
    enabled: isAuthenticated,
  });

  // Get license checks
  const { data: checksData } = useQuery({
    queryKey: ['secret-license-checks'],
    queryFn: async () => {
      const response = await api.get('/license/checks?limit=50', {
        headers: { 'x-dev-password': SECRET_PASSWORD },
      });
      return response.data.data;
    },
    enabled: isAuthenticated,
  });

  // Generate license mutation
  const generateMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(
        '/license/generate',
        {
          hardwareId: hardwareId.replace(/-/g, ''),
          days,
        },
        {
          headers: { 'x-dev-password': SECRET_PASSWORD },
        }
      );
      return response.data;
    },
    onSuccess: (data) => {
      setGeneratedKey(data.data.licenseKey);
      toast.success('تم توليد المفتاح بنجاح!');
      queryClient.invalidateQueries({ queryKey: ['secret-licenses'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل توليد المفتاح');
    },
  });

  const copyKey = () => {
    navigator.clipboard.writeText(generatedKey);
    toast.success('تم نسخ المفتاح!');
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getDaysRemaining = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  // Login Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-4" dir="rtl">
        <div className="max-w-md w-full">
          <div className="bg-gray-800 rounded-2xl shadow-2xl p-8 border border-gray-700">
            {/* Lock Icon */}
            <div className="flex justify-center mb-6">
              <div className="bg-red-900/30 p-4 rounded-full border-2 border-red-500">
                <Lock className="w-12 h-12 text-red-500" />
              </div>
            </div>

            {/* Title */}
            <h1 className="text-2xl font-bold text-white text-center mb-2">
              🔐 لوحة التراخيص السرية
            </h1>
            <p className="text-gray-400 text-center mb-8 text-sm">
              للمطور فقط • Developer Only
            </p>

            {/* Login Form */}
            <form onSubmit={handleLogin}>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  كلمة السر السرية
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full px-4 py-3 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white py-3 rounded-lg font-semibold hover:from-red-700 hover:to-red-800 transition-all shadow-lg"
              >
                دخول
              </button>
            </form>

            {/* Developer Info */}
            <div className="mt-8 pt-6 border-t border-gray-700">
              <p className="text-xs text-gray-500 text-center">
                👨‍💻 المطور: ماهر
              </p>
              <p className="text-xs text-gray-500 text-center mt-1">
                📞 01011206670 • 01558806670
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Main Panel (after login)
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-6" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-gray-800 rounded-xl shadow-xl border border-gray-700 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-red-900/30 p-3 rounded-lg border border-red-500">
                <Shield className="w-8 h-8 text-red-500" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">🔐 لوحة التراخيص السرية</h1>
                <p className="text-gray-400">للمطور: ماهر فقط</p>
              </div>
            </div>
            <button
              onClick={() => setIsAuthenticated(false)}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              خروج
            </button>
          </div>
        </div>

        {/* Generate License Card */}
        <div className="bg-gray-800 rounded-xl shadow-xl border border-gray-700 p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-green-900/30 p-3 rounded-lg border border-green-500">
              <Key className="w-6 h-6 text-green-500" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">توليد ترخيص جديد</h2>
              <p className="text-sm text-gray-400">أدخل Hardware ID من العميل</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Hardware ID (من العميل)
              </label>
              <input
                type="text"
                value={hardwareId}
                onChange={(e) => setHardwareId(e.target.value.toUpperCase())}
                placeholder="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white font-mono text-sm focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                عدد الأيام
              </label>
              <input
                type="number"
                value={days}
                onChange={(e) => setDays(parseInt(e.target.value))}
                min={1}
                max={3650}
                className="w-full px-4 py-2 bg-gray-900 border border-gray-600 rounded-lg text-white focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                {days} يوم = {(days / 30).toFixed(1)} شهر ≈ {(days / 365).toFixed(2)} سنة
              </p>
            </div>
          </div>

          <button
            onClick={() => generateMutation.mutate()}
            disabled={!hardwareId || hardwareId.length < 20 || generateMutation.isPending}
            className="w-full bg-gradient-to-r from-green-600 to-green-700 text-white py-3 rounded-lg font-semibold hover:from-green-700 hover:to-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {generateMutation.isPending ? 'جاري التوليد...' : '🔑 توليد مفتاح الترخيص'}
          </button>

          {/* Generated Key */}
          {generatedKey && (
            <div className="mt-6 p-4 bg-green-900/20 border border-green-500 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-green-400">✅ مفتاح الترخيص:</p>
                <button
                  onClick={copyKey}
                  className="px-3 py-1 bg-green-600 text-white rounded-md text-sm hover:bg-green-700 flex items-center gap-2"
                >
                  <Copy className="w-4 h-4" />
                  نسخ
                </button>
              </div>
              <p className="font-mono text-3xl text-white text-center p-4 bg-gray-900 rounded border border-green-600">
                {generatedKey}
              </p>
              <p className="text-xs text-green-400 mt-2 text-center">
                📤 أرسل هذا المفتاح للعميل مع عدد الأيام: {days}
              </p>
            </div>
          )}
        </div>

        {/* Active Licenses */}
        <div className="bg-gray-800 rounded-xl shadow-xl border border-gray-700 p-6 mb-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Shield className="w-6 h-6 text-blue-500" />
            التراخيص النشطة ({licensesData?.length || 0})
          </h2>

          {licensesData && licensesData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-900 border-b border-gray-600">
                  <tr>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">Hardware ID</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">License Key</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">الأيام</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">المتبقي</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">التفعيل</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">الانتهاء</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-400">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {licensesData.map((license: any) => {
                    const daysRemaining = getDaysRemaining(license.expiresAt);
                    const isExpired = daysRemaining < 0;

                    return (
                      <tr key={license.id} className="hover:bg-gray-700/50">
                        <td className="px-4 py-3 text-sm font-mono text-gray-300">{license.hardwareId.substring(0, 16)}...</td>
                        <td className="px-4 py-3 text-sm font-mono text-white">{license.licenseKey}</td>
                        <td className="px-4 py-3 text-sm text-gray-300">{license.daysPurchased}</td>
                        <td className="px-4 py-3 text-sm font-medium text-white">
                          {isExpired ? '❌ منتهي' : `${daysRemaining} يوم`}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">{formatDate(license.activatedAt)}</td>
                        <td className="px-4 py-3 text-sm text-gray-400">{formatDate(license.expiresAt)}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            isExpired ? 'bg-red-900/50 text-red-400' : 'bg-green-900/50 text-green-400'
                          }`}>
                            {isExpired ? '⚠️ منتهي' : '✅ نشط'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-center py-12 text-gray-500">لا توجد تراخيص بعد</p>
          )}
        </div>

        {/* Checks Log */}
        <div className="bg-gray-800 rounded-xl shadow-xl border border-gray-700 p-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
            <Activity className="w-6 h-6 text-purple-500" />
            سجل التحققات (آخر 50)
          </h2>

          {checksData && checksData.length > 0 ? (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {checksData.map((check: any) => (
                <div key={check.id} className="flex items-center justify-between bg-gray-900 p-3 rounded-lg border border-gray-700">
                  <div className="flex-1">
                    <p className="text-sm text-gray-300 font-mono">{check.hardwareId.substring(0, 20)}...</p>
                    <p className="text-xs text-gray-500 mt-1">{check.checkMessage}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      check.checkResult === 'valid' ? 'bg-green-900/50 text-green-400' :
                      check.checkResult === 'expired' ? 'bg-red-900/50 text-red-400' :
                      'bg-orange-900/50 text-orange-400'
                    }`}>
                      {check.checkResult}
                    </span>
                    <p className="text-xs text-gray-500 w-32 text-left">{formatDate(check.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center py-12 text-gray-500">لا توجد سجلات بعد</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SecretLicensePanel;

