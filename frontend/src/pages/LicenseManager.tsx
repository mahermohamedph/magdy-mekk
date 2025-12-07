import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Key, Copy, Users, Activity, Shield, Calendar, AlertCircle } from 'lucide-react';

export const LicenseManager = () => {
  const queryClient = useQueryClient();
  const [hardwareId, setHardwareId] = useState('');
  const [days, setDays] = useState(30);
  const [generatedKey, setGeneratedKey] = useState('');

  // Get all licenses
  const { data: licensesData } = useQuery({
    queryKey: ['licenses'],
    queryFn: async () => {
      const response = await api.get('/license/all');
      return response.data.data;
    },
  });

  // Get license checks
  const { data: checksData } = useQuery({
    queryKey: ['license-checks'],
    queryFn: async () => {
      const response = await api.get('/license/checks?limit=50');
      return response.data.data;
    },
  });

  // Generate license mutation
  const generateMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/license/generate', {
        hardwareId: hardwareId.replace(/-/g, ''),
        days,
      });
      return response.data;
    },
    onSuccess: (data) => {
      setGeneratedKey(data.data.licenseKey);
      toast.success('تم توليد المفتاح بنجاح!');
      queryClient.invalidateQueries({ queryKey: ['licenses'] });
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

  return (
    <div className="p-6 max-w-7xl mx-auto" dir="rtl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">إدارة التراخيص</h1>
        <p className="text-gray-600">توليد ومراقبة تراخيص النظام</p>
      </div>

      {/* Generate License Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-primary-100 p-3 rounded-lg">
            <Key className="w-6 h-6 text-primary-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">توليد ترخيص جديد</h2>
            <p className="text-sm text-gray-600">أدخل معرف الجهاز وعدد الأيام لتوليد مفتاح ترخيص</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              معرف الجهاز (Hardware ID)
            </label>
            <input
              type="text"
              value={hardwareId}
              onChange={(e) => setHardwareId(e.target.value.toUpperCase())}
              placeholder="XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              عدد الأيام
            </label>
            <input
              type="number"
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              min={1}
              max={3650}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              {days} يوم = {(days / 30).toFixed(1)} شهر ≈ {(days / 365).toFixed(2)} سنة
            </p>
          </div>
        </div>

        <button
          onClick={() => generateMutation.mutate()}
          disabled={!hardwareId || hardwareId.length < 20 || generateMutation.isPending}
          className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {generateMutation.isPending ? 'جاري التوليد...' : 'توليد مفتاح الترخيص'}
        </button>

        {/* Generated Key */}
        {generatedKey && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-medium text-green-800">مفتاح الترخيص:</p>
              <button
                onClick={copyKey}
                className="px-3 py-1 bg-green-600 text-white rounded-md text-sm hover:bg-green-700 flex items-center gap-2"
              >
                <Copy className="w-4 h-4" />
                نسخ
              </button>
            </div>
            <p className="font-mono text-2xl text-green-900 text-center p-3 bg-white rounded border border-green-300">
              {generatedKey}
            </p>
            <p className="text-xs text-green-700 mt-2 text-center">
              أرسل هذا المفتاح للعميل مع عدد الأيام: {days}
            </p>
          </div>
        )}
      </div>

      {/* Active Licenses */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-blue-100 p-3 rounded-lg">
            <Shield className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">التراخيص النشطة</h2>
            <p className="text-sm text-gray-600">قائمة بجميع التراخيص المفعلة في النظام</p>
          </div>
        </div>

        {licensesData && licensesData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">معرف الجهاز</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">مفتاح الترخيص</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الأيام المشتراة</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الأيام المتبقية</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">تاريخ التفعيل</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">تاريخ الانتهاء</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {licensesData.map((license: any) => {
                  const daysRemaining = getDaysRemaining(license.expiresAt);
                  const isExpired = daysRemaining < 0;
                  const isExpiringSoon = daysRemaining >= 0 && daysRemaining <= 7;

                  return (
                    <tr key={license.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-mono text-gray-600">{license.hardwareId.substring(0, 16)}...</td>
                      <td className="px-4 py-3 text-sm font-mono text-gray-900">{license.licenseKey}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{license.daysPurchased} يوم</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 text-sm font-medium ${
                          isExpired ? 'text-red-600' : isExpiringSoon ? 'text-yellow-600' : 'text-green-600'
                        }`}>
                          <Calendar className="w-4 h-4" />
                          {isExpired ? 'منتهي' : `${daysRemaining} يوم`}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDate(license.activatedAt)}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{formatDate(license.expiresAt)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          isExpired ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                        }`}>
                          {isExpired ? 'منتهي' : 'نشط'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>لا توجد تراخيص مفعلة بعد</p>
          </div>
        )}
      </div>

      {/* License Checks Log */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-purple-100 p-3 rounded-lg">
            <Activity className="w-6 h-6 text-purple-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">سجل التحققات</h2>
            <p className="text-sm text-gray-600">آخر 50 محاولة تحقق من التراخيص</p>
          </div>
        </div>

        {checksData && checksData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">معرف الجهاز</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">النتيجة</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الرسالة</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الوقت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {checksData.map((check: any) => (
                  <tr key={check.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-mono text-gray-600">{check.hardwareId.substring(0, 16)}...</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        check.checkResult === 'valid' ? 'bg-green-100 text-green-800' :
                        check.checkResult === 'expired' ? 'bg-red-100 text-red-800' :
                        check.checkResult === 'tampered' ? 'bg-orange-100 text-orange-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {check.checkResult === 'valid' ? 'صالح' :
                         check.checkResult === 'expired' ? 'منتهي' :
                         check.checkResult === 'tampered' ? 'تلاعب' :
                         'غير صالح'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{check.checkMessage}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">{formatDate(check.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 text-gray-500">
            <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>لا توجد سجلات تحقق بعد</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default LicenseManager;

