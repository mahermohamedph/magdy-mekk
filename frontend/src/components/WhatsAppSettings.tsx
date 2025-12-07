export default function WhatsAppSettings() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 border border-green-200 dark:border-green-700 rounded-lg p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <span className="text-3xl">📱</span>
              إعدادات WhatsApp
            </h2>
            <p className="text-gray-600 dark:text-gray-300 mt-1">
              ربط النظام مع WhatsApp Business لإرسال تلقائي للإيصالات والرسائل
            </p>
          </div>

          {/* Status Badge */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <span className="font-semibold">قريباً</span>
            </div>
          </div>
        </div>
      </div>

      {/* Coming Soon */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-8">
        <div className="text-center">
          <div className="text-6xl mb-4">🚧</div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">
            تكامل WhatsApp قيد التطوير
          </h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6 max-w-2xl mx-auto">
            نظام WhatsApp جاهز للتفعيل! تم بناء البنية التحتية الكاملة ويتم حالياً العمل على التكامل النهائي.
            سيتم تفعيل هذه الميزة قريباً جداً.
          </p>

          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-6 max-w-3xl mx-auto">
            <h4 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 flex items-center justify-center gap-2">
              <span className="text-2xl">✨</span>
              المميزات القادمة
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-right">
              <div className="flex items-start gap-3">
                <span className="text-2xl">📄</span>
                <div>
                  <h5 className="font-semibold text-gray-900 dark:text-white">إرسال الإيصالات</h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    إرسال تلقائي لإيصال الحجز بصيغة PDF
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-2xl">📅</span>
                <div>
                  <h5 className="font-semibold text-gray-900 dark:text-white">تذكير بالرحلات</h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    إرسال تذكير تلقائي قبل موعد الرحلة
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-2xl">💰</span>
                <div>
                  <h5 className="font-semibold text-gray-900 dark:text-white">تأكيد المدفوعات</h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    إشعار عند استلام دفعة جديدة
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-2xl">👥</span>
                <div>
                  <h5 className="font-semibold text-gray-900 dark:text-white">متابعة العملاء</h5>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    رسائل متابعة تلقائية للعملاء المحتملين
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 text-sm text-gray-500 dark:text-gray-400">
            <p>💡 النظام الأساسي جاهز للاستخدام الكامل</p>
            <p className="mt-1">سيتم إضافة تكامل WhatsApp في التحديث القادم</p>
          </div>
        </div>
      </div>

      {/* Technical Info */}
      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <span className="text-2xl">🔧</span>
          المتطلبات التقنية
        </h4>
        <ul className="space-y-2 text-gray-600 dark:text-gray-400 text-sm">
          <li className="flex items-center gap-2">
            <span className="text-green-500">✓</span>
            WhatsApp Business Account
          </li>
          <li className="flex items-center gap-2">
            <span className="text-green-500">✓</span>
            رقم هاتف مخصص للشركة
          </li>
          <li className="flex items-center gap-2">
            <span className="text-green-500">✓</span>
            QR Code authentication
          </li>
          <li className="flex items-center gap-2">
            <span className="text-green-500">✓</span>
            اتصال إنترنت مستقر
          </li>
        </ul>
      </div>
    </div>
  );
}
