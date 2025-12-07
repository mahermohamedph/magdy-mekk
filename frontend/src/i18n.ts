import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  ar: {
    translation: {
      // Auth
      login: 'تسجيل الدخول',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      logout: 'تسجيل الخروج',
      
      // Navigation
      dashboard: 'لوحة التحكم',
      bookings: 'الحجوزات',
      customers: 'العملاء',
      packages: 'الباكيدجات',
      partners: 'الشركاء',
      hotels: 'الفنادق',
      buses: 'الحافلات',
      payments: 'المدفوعات',
      expenses: 'المصروفات',
      pettyCash: 'الخزنة',
      reports: 'التقارير',
      settings: 'الإعدادات',
      notifications: 'الإشعارات',
      
      // Common
      save: 'حفظ',
      cancel: 'إلغاء',
      delete: 'حذف',
      edit: 'تعديل',
      add: 'إضافة',
      search: 'بحث',
      filter: 'تصفية',
      actions: 'إجراءات',
      status: 'الحالة',
      date: 'التاريخ',
      total: 'الإجمالي',
      paid: 'المدفوع',
      remaining: 'المتبقي',
      print: 'طباعة',
      export: 'تصدير',
      
      // Bookings
      newBooking: 'حجز جديد',
      bookingCode: 'كود الحجز',
      customerCode: 'كود العميل',
      tripDate: 'تاريخ الرحلة',
      location: 'الموقع',
      nights: 'عدد الليالي',
      adults: 'عدد الأفراد',
      children: 'عدد الأطفال',
      rooms: 'عدد الغرف',
      
      // Status
      pending: 'قيد الانتظار',
      confirmed: 'مؤكد',
      partially_paid: 'مدفوع جزئياً',
      paid_status: 'مدفوع',
      cancelled: 'ملغي',
    },
  },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'ar',
    fallbackLng: 'ar',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;



