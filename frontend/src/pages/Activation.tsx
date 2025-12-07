import { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Key, Copy, CheckCircle, XCircle, Clock, AlertTriangle } from 'lucide-react';

export const Activation = () => {
  const [licenseKey, setLicenseKey] = useState('');
  const [days, setDays] = useState(30);

  // Get license status
  const { data: statusData, refetch } = useQuery({
    queryKey: ['license-status'],
    queryFn: async () => {
      const response = await api.get('/license/status');
      return response.data.data;
    },
    refetchInterval: 5000, // Check every 5 seconds
  });

  const status = statusData?.status;
  const hardwareId = statusData?.hardwareIdRaw;
  const hardwareIdFormatted = statusData?.hardwareId;
  const developer = statusData?.developer;

  // Activate mutation
  const activateMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/license/activate', {
        licenseKey: licenseKey.toUpperCase().replace(/-/g, ''),
        days,
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success('تم تفعيل الترخيص بنجاح!');
      refetch();
      // Reload page after 2 seconds
      setTimeout(() => {
        window.location.href = '/';
      }, 2000);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل التفعيل');
    },
  });

  const copyHardwareId = () => {
    if (hardwareId) {
      navigator.clipboard.writeText(hardwareId);
      toast.success('تم نسخ معرف الجهاز!');
    }
  };

  // Auto-format license key
  const handleLicenseKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
    
    // Auto-add dashes
    if (value.length > 4) {
      value = value.match(/.{1,4}/g)?.join('-') || value;
    }
    
    setLicenseKey(value);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-blue-50 flex items-center justify-center p-4" dir="rtl">
      <div className="max-w-2xl w-full">
        {/* Main Card */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-600 to-blue-600 p-8 text-white text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-white/20 p-4 rounded-full backdrop-blur-sm">
                <Key className="w-12 h-12" />
              </div>
            </div>
            <h1 className="text-3xl font-bold mb-2">تفعيل النظام</h1>
            <p className="text-white/90">نظام إدارة السياحة المتكامل</p>
          </div>

          {/* Content */}
          <div className="p-8">
            {/* Status Banner */}
            {status && !status.isValid && (
              <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
                status.isExpired 
                  ? 'bg-red-50 text-red-800' 
                  : 'bg-yellow-50 text-yellow-800'
              }`}>
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                <div>
                  <p className="font-semibold">{status.message}</p>
                  {status.isExpired && (
                    <p className="text-sm mt-1">يرجى التواصل مع المطور للتجديد</p>
                  )}
                </div>
              </div>
            )}

            {/* Hardware ID Section */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📌 معرف الجهاز (Hardware ID)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={hardwareIdFormatted || '...'}
                  readOnly
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
                />
                <button
                  onClick={copyHardwareId}
                  className="px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
                  title="نسخ"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                ℹ️ انسخ هذا الرقم وأرسله للمطور للحصول على مفتاح الترخيص
              </p>
            </div>

            {/* License Key Input */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🔑 مفتاح الترخيص
              </label>
              <input
                type="text"
                value={licenseKey}
                onChange={handleLicenseKeyChange}
                placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                maxLength={24}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 font-mono text-lg text-center uppercase"
              />
            </div>

            {/* Days Input (Hidden - will be provided by developer) */}
            <input type="hidden" value={days} />

            {/* Activate Button */}
            <button
              onClick={() => activateMutation.mutate()}
              disabled={!licenseKey || licenseKey.length < 20 || activateMutation.isPending}
              className="w-full bg-gradient-to-r from-primary-600 to-blue-600 text-white py-4 rounded-lg font-semibold text-lg hover:from-primary-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl"
            >
              {activateMutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  جاري التفعيل...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  تفعيل الترخيص
                </span>
              )}
            </button>

            {/* Developer Contact */}
            <div className="mt-8 p-6 bg-gradient-to-br from-gray-50 to-blue-50 rounded-lg border border-gray-200">
              <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-primary-600" />
                للحصول على مفتاح الترخيص
              </h3>
              <div className="space-y-2 text-sm text-gray-600">
                <p className="flex items-center gap-2">
                  <span className="font-medium">👨‍💻 المطور:</span>
                  <span className="font-semibold text-primary-700">{developer?.name}</span>
                </p>
                <div className="flex items-center gap-2">
                  <span className="font-medium">📞 التواصل:</span>
                  <div className="flex gap-3">
                    {developer?.phone?.map((phone: string, idx: number) => (
                      <a
                        key={idx}
                        href={`tel:${phone}`}
                        className="font-mono text-primary-600 hover:text-primary-700 hover:underline"
                      >
                        {phone}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-xs text-gray-500">
                  📋 الخطوات: انسخ معرف الجهاز → تواصل مع المطور → احصل على المفتاح → أدخله وفعّل
                </p>
              </div>
            </div>

            {/* Machine Info */}
            {statusData?.machineInfo && (
              <div className="mt-4 text-xs text-gray-400 text-center space-y-1">
                <p>{statusData.machineInfo.platform} • {statusData.machineInfo.hostname}</p>
                <p className="truncate px-4">{statusData.machineInfo.cpuModel}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-gray-500">
          <p>© 2025 نظام إدارة السياحة • جميع الحقوق محفوظة</p>
        </div>
      </div>
    </div>
  );
};

export default Activation;

