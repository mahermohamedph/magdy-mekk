import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useReactToPrint } from 'react-to-print';
import { X, Printer } from 'lucide-react';
import dayjs from 'dayjs';
import api from '@/lib/api';

interface B2BTransportReceiptProps {
  booking: any;
  onClose: () => void;
}

export const B2BTransportReceipt = ({ booking, onClose }: B2BTransportReceiptProps) => {
  const componentRef = useRef<HTMLDivElement>(null);

  // جلب إعدادات الشركة من الـ API
  const { data: settingsData, isLoading } = useQuery({
    queryKey: ['company-settings'],
    queryFn: async () => {
      const response = await api.get('/settings');
      const settings = response.data.data || [];
      
      // تحويل array إلى object
      const settingsObj: any = {};
      settings.forEach((setting: any) => {
        settingsObj[setting.key] = setting.value;
      });
      
      return settingsObj;
    },
  });

  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
  });

  // الإعدادات الافتراضية في حالة عدم وجود بيانات
  const companyName = settingsData?.company_name || 'شركة السياحة المتكاملة';
  const companyAddress = settingsData?.company_address || 'القاهرة، مصر';
  const companyPhone = settingsData?.company_phone || '0223456789';
  const companyEmail = settingsData?.company_email || '';
  const receiptHeader = settingsData?.receipt_header || 'إيصال حجز نقل B2B';
  const receiptPolicy = settingsData?.receipt_policy || 'سياسة الإلغاء: يتم خصم 50% من المبلغ المدفوع في حالة الإلغاء قبل الرحلة بأقل من 7 أيام. نتمنى لكم رحلة سعيدة.';

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="text-center mt-4 text-gray-600">جاري تحميل الإيصال...</p>
        </div>
      </div>
    );
  }

  const seatNumbers = booking.seatNumbers || [booking.seatNumber];
  const totalAmount = booking.sellingPrice * seatNumbers.length;
  const passengers = booking.passengers ? (typeof booking.passengers === 'string' ? JSON.parse(booking.passengers) : booking.passengers) : [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header with Print Button */}
        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center z-10">
          <h2 className="text-2xl font-bold">معاينة الإيصال</h2>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Printer className="w-5 h-5" />
              طباعة
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Receipt Content */}
        <div ref={componentRef} className="p-8 print-area bg-white">
          {/* Company Header */}
          <div className="text-center border-b-4 border-primary-600 pb-6 mb-6">
            <div className="flex items-center justify-center gap-4 mb-3">
              <div className="w-16 h-16 bg-gradient-to-br from-primary-500 to-primary-600 rounded-full flex items-center justify-center text-white text-3xl font-bold">
                {companyName.charAt(0)}
              </div>
              <div>
                <h1 className="text-4xl font-bold text-primary-600 mb-1">
                  {companyName}
                </h1>
                <p className="text-gray-600 text-sm">
                  {companyAddress}
                  {companyPhone && ` | 📞 ${companyPhone}`}
                  {companyEmail && ` | ✉️ ${companyEmail}`}
                </p>
              </div>
            </div>
            <div className="bg-primary-100 inline-block px-8 py-2 rounded-full mt-2">
              <h2 className="text-xl font-bold text-primary-700">{receiptHeader}</h2>
            </div>
          </div>

          {/* Receipt Number & Date */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border-2 border-blue-200">
              <p className="text-sm text-blue-600 font-medium mb-1">رقم الإيصال</p>
              <p className="text-2xl font-bold text-blue-700">
                {booking.receiptNumber || '-'}
              </p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border-2 border-green-200">
              <p className="text-sm text-green-600 font-medium mb-1">تاريخ الإصدار</p>
              <p className="text-2xl font-bold text-green-700">
                {dayjs(booking.createdAt || new Date()).format('DD/MM/YYYY')}
              </p>
            </div>
          </div>

          {/* Company & Customer Info */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-gray-50 p-6 rounded-xl border-2 border-gray-200">
              <h3 className="font-bold text-xl mb-4 text-gray-800 border-b pb-2">
                🏢 بيانات الشركة
              </h3>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600 mb-1">اسم الشركة</p>
                  <p className="font-bold text-lg text-gray-800">{booking.company?.name || '-'}</p>
                </div>
                {booking.company?.code && (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">كود الشركة</p>
                    <p className="font-bold text-lg text-primary-600">{booking.company.code}</p>
                  </div>
                )}
              </div>
            </div>
            <div className="bg-gray-50 p-6 rounded-xl border-2 border-gray-200">
              <h3 className="font-bold text-xl mb-4 text-gray-800 border-b pb-2">
                👤 بيانات العميل
              </h3>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600 mb-1">اسم العميل</p>
                  <p className="font-bold text-lg text-gray-800">{booking.customerName}</p>
                </div>
                {booking.customerPhone && (
                  <div>
                    <p className="text-sm text-gray-600 mb-1">رقم التليفون</p>
                    <p className="font-bold text-lg text-gray-800">{booking.customerPhone}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Trip Details */}
          <div className="mb-6">
            <h3 className="font-bold text-xl mb-4 text-gray-800 border-b-2 border-gray-300 pb-2">
              🚌 تفاصيل الرحلة
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <p className="text-sm text-purple-600 mb-1">من</p>
                <p className="font-bold text-lg text-purple-700">{booking.trip?.routeFrom || '-'}</p>
              </div>
              <div className="bg-pink-50 p-4 rounded-lg border border-pink-200">
                <p className="text-sm text-pink-600 mb-1">إلى</p>
                <p className="font-bold text-lg text-pink-700">{booking.trip?.routeTo || '-'}</p>
              </div>
              <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                <p className="text-sm text-indigo-600 mb-1">تاريخ الرحلة</p>
                <p className="font-bold text-lg text-indigo-700">
                  {booking.trip?.tripDate ? dayjs(booking.trip.tripDate).format('DD/MM/YYYY') : '-'}
                </p>
              </div>
            </div>
            {booking.bus && (
              <div className="mt-4 bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-600 mb-1">الباص</p>
                <p className="font-bold text-lg text-blue-700">
                  {booking.bus.name} ({booking.bus.busCode})
                </p>
              </div>
            )}
          </div>

          {/* Seats & Passengers */}
          <div className="mb-6">
            <h3 className="font-bold text-xl mb-4 text-gray-800 border-b-2 border-gray-300 pb-2">
              💺 المقاعد والمسافرين
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 mb-4">
              <div className="flex flex-wrap gap-2 mb-4">
                {seatNumbers.map((seat: string) => (
                  <span
                    key={seat}
                    className="px-3 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-bold"
                  >
                    {seat}
                  </span>
                ))}
              </div>
              <p className="text-sm text-gray-600">
                إجمالي المقاعد: <span className="font-bold">{seatNumbers.length}</span>
              </p>
            </div>

            {/* Passengers List */}
            {passengers.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-bold text-lg text-gray-800">قائمة المسافرين:</h4>
                {passengers.map((passenger: any, index: number) => (
                  <div key={index} className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg border-2 border-green-200">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-bold text-lg text-green-700">مسافر {index + 1}</h4>
                      <span className="px-3 py-1 bg-green-200 text-green-700 rounded-full text-sm font-bold">
                        مقعد {passenger.seatNumber || seatNumbers[index]}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-gray-600">الاسم</p>
                        <p className="font-bold text-gray-800">{passenger.name || '-'}</p>
                      </div>
                      <div>
                        <p className="text-gray-600">رقم التليفون</p>
                        <p className="font-bold text-blue-600">{passenger.phone || '-'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Pricing Breakdown */}
          <div className="mb-6">
            <h3 className="font-bold text-xl mb-4 text-gray-800 border-b-2 border-gray-300 pb-2">
              💰 تفاصيل الأسعار
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="space-y-2">
                <div className="flex justify-between text-gray-700">
                  <span>سعر المقعد الواحد</span>
                  <span className="font-bold">{booking.sellingPrice.toLocaleString()} ج.م</span>
                </div>
                <div className="flex justify-between text-gray-700">
                  <span>عدد المقاعد</span>
                  <span className="font-bold">{seatNumbers.length} مقعد</span>
                </div>
                <div className="flex justify-between text-gray-700 border-t pt-2">
                  <span className="font-bold">الإجمالي</span>
                  <span className="font-bold text-lg">{totalAmount.toLocaleString()} ج.م</span>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="bg-gradient-to-br from-primary-50 to-primary-100 p-6 rounded-xl mb-6 border-2 border-primary-300">
            <h3 className="font-bold text-xl mb-4 text-primary-800">💵 الملخص المالي</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-lg">
                <span className="text-gray-700">إجمالي المبلغ</span>
                <span className="font-bold text-gray-900">{totalAmount.toLocaleString()} ج.م</span>
              </div>
              <div className="flex justify-between items-center text-lg border-t border-primary-200 pt-2">
                <span className="text-green-700">المدفوع</span>
                <span className="font-bold text-green-700">
                  {booking.paidAmount?.toLocaleString() || 0} ج.م
                </span>
              </div>
              <div className="flex justify-between items-center text-xl border-t-2 border-primary-300 pt-3">
                <span className="font-bold text-red-600">المتبقي</span>
                <span className="font-bold text-red-600 text-2xl">
                  {booking.remainingAmount?.toLocaleString() || totalAmount.toLocaleString()} ج.م
                </span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {booking.notes && (
            <div className="bg-yellow-50 p-4 rounded-lg mb-6 border-2 border-yellow-200">
              <h3 className="font-bold text-lg mb-2 text-yellow-800">📝 ملاحظات</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{booking.notes}</p>
            </div>
          )}

          {/* Company Policy */}
          <div className="bg-gray-100 p-6 rounded-xl mb-6 border-2 border-gray-300">
            <h3 className="font-bold text-lg mb-3 text-gray-800 flex items-center gap-2">
              ⚠️ سياسة الشركة
            </h3>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
              {receiptPolicy}
            </p>
          </div>

          {/* Signature & Stamp */}
          <div className="grid grid-cols-2 gap-12 mt-12 pt-6 border-t-2 border-gray-300">
            <div className="text-center">
              <div className="border-t-2 border-gray-400 pt-2 mt-16">
                <p className="font-bold text-gray-700">توقيع الشركة</p>
              </div>
            </div>
            <div className="text-center">
              <div className="border-t-2 border-gray-400 pt-2 mt-16">
                <p className="font-bold text-gray-700">ختم وتوقيع الشركة</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500 border-t pt-4">
            <p>شكراً لثقتكم بنا | نتمنى لكم رحلة سعيدة 🌴🚌</p>
            <p className="mt-1">
              {companyPhone && `📞 ${companyPhone}`}
              {companyEmail && ` | ✉️ ${companyEmail}`}
            </p>
          </div>
        </div>
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-area, .print-area * {
            visibility: visible;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

