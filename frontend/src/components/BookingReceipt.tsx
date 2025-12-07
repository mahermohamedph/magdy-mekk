import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useReactToPrint } from 'react-to-print';
import { X, Printer } from 'lucide-react';
import dayjs from 'dayjs';
import api from '@/lib/api';

interface BookingReceiptProps {
  booking: any;
  onClose: () => void;
}

export const BookingReceipt = ({ booking, onClose }: BookingReceiptProps) => {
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
  const receiptHeader = settingsData?.receipt_header || 'إيصال حجز سياحي';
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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header Actions */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between no-print z-10">
          <h2 className="text-2xl font-bold text-gray-800">📄 إيصال الحجز</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-l from-blue-500 to-blue-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
            >
              <Printer className="w-5 h-5" />
              طباعة
            </button>
            <button
              onClick={onClose}
              className="p-3 hover:bg-gray-100 rounded-xl transition-colors"
            >
              <X className="w-6 h-6" />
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

          {/* Booking Code & Date */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl border-2 border-blue-200">
              <p className="text-sm text-blue-600 font-medium mb-1">رقم الحجز</p>
              <p className="text-2xl font-bold text-blue-700">
                {booking.booking.bookingCode}
              </p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-xl border-2 border-green-200">
              <p className="text-sm text-green-600 font-medium mb-1">تاريخ الإصدار</p>
              <p className="text-2xl font-bold text-green-700">
                {dayjs().format('DD/MM/YYYY')}
              </p>
            </div>
          </div>

          {/* Customer Info */}
          <div className="bg-gray-50 p-6 rounded-xl mb-6 border-2 border-gray-200">
            <h3 className="font-bold text-xl mb-4 text-gray-800 border-b pb-2">
              👤 بيانات العميل
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">الاسم الكامل</p>
                <p className="font-bold text-lg text-gray-800">{booking.customer?.name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">رقم العميل</p>
                <p className="font-bold text-lg text-primary-600">{booking.booking.customerCode}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">رقم التليفون</p>
                <p className="font-bold text-lg text-gray-800">{booking.customer?.phone1}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">تاريخ الرحلة</p>
                <p className="font-bold text-lg text-gray-800">{dayjs(booking.booking.tripDate).format('DD/MM/YYYY')}</p>
              </div>
              {booking.customer?.email && (
                <div className="col-span-2">
                  <p className="text-sm text-gray-600 mb-1">البريد الإلكتروني</p>
                  <p className="font-bold text-lg text-gray-800">{booking.customer.email}</p>
                </div>
              )}
            </div>
          </div>

          {/* Trip Details */}
          <div className="mb-6">
            <h3 className="font-bold text-xl mb-4 text-gray-800 border-b-2 border-gray-300 pb-2">
              ✈️ تفاصيل الرحلة
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <p className="text-sm text-purple-600 mb-1">الوجهة</p>
                <p className="font-bold text-lg text-purple-700">{booking.booking.location}</p>
              </div>
              <div className="bg-pink-50 p-4 rounded-lg border border-pink-200">
                <p className="text-sm text-pink-600 mb-1">الفندق</p>
                <p className="font-bold text-lg text-pink-700">
                  {booking.booking.customHotelName || booking.hotel?.name || 'غير محدد'}
                </p>
              </div>
              <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                <p className="text-sm text-indigo-600 mb-1">عدد الليالي</p>
                <p className="font-bold text-lg text-indigo-700">{booking.booking.nights} ليلة</p>
              </div>
            </div>
          </div>

          {/* Passengers */}
          <div className="mb-6">
            <h3 className="font-bold text-xl mb-4 text-gray-800 border-b-2 border-gray-300 pb-2">
              👥 عدد المسافرين
            </h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-600 mb-1">البالغين</p>
                <p className="font-bold text-2xl text-blue-700">{booking.booking.adultsCount}</p>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <p className="text-sm text-green-600 mb-1">الأطفال</p>
                <p className="font-bold text-2xl text-green-700">{booking.booking.childrenCount}</p>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <p className="text-sm text-orange-600 mb-1">الغرف</p>
                <p className="font-bold text-2xl text-orange-700">
                  {booking.bookingRooms?.length || booking.booking.roomsCount || 1}
                </p>
              </div>
            </div>
          </div>

          {/* Rooms Details - تفاصيل الغرف المتعددة */}
          {booking.bookingRooms && booking.bookingRooms.length > 0 && (
            <div className="mb-6">
              <h3 className="font-bold text-xl mb-4 text-gray-800 border-b-2 border-gray-300 pb-2">
                🏨 تفاصيل الغرف
              </h3>
              <div className="space-y-3">
                {booking.bookingRooms.map((room: any, index: number) => {
                  const roomTypeNames: Record<string, string> = {
                    single: 'سنجل',
                    double: 'دبل',
                    triple: 'تربل',
                    suite: 'جناح',
                  };
                  const boardTypeNames: Record<string, string> = {
                    full_board: 'فول بورد',
                    half_board: 'هاف بورد',
                    soft_all_inclusive: 'سوفت أول انكلوسف',
                    all_inclusive: 'أول انكلوسف',
                  };
                  return (
                    <div key={room.id || index} className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border-2 border-purple-200">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-bold text-lg text-purple-700">غرفة {index + 1}</h4>
                        <span className="px-3 py-1 bg-purple-200 text-purple-700 rounded-full text-sm font-bold">
                          {roomTypeNames[room.roomType] || room.roomType}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <p className="text-gray-600">نوع الإقامة</p>
                          <p className="font-bold text-gray-800">{boardTypeNames[room.boardType] || room.boardType}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">البالغين</p>
                          <p className="font-bold text-blue-600">{room.adultsCount}</p>
                        </div>
                        <div>
                          <p className="text-gray-600">الأطفال</p>
                          <p className="font-bold text-green-600">{room.childrenCount}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Pricing Breakdown */}
          <div className="mb-6">
            <h3 className="font-bold text-xl mb-4 text-gray-800 border-b-2 border-gray-300 pb-2">
              💰 تفاصيل الأسعار
            </h3>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="space-y-2">
                {booking.booking.adultsCount > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>سعر الفرد × {booking.booking.adultsCount}</span>
                    <span className="font-bold">
                      {booking.booking.basePricePp} × {booking.booking.adultsCount} = {booking.booking.basePricePp * booking.booking.adultsCount} جنيه
                    </span>
                  </div>
                )}
                {booking.booking.childrenCount > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>سعر الطفل × {booking.booking.childrenCount}</span>
                    <span className="font-bold">
                      {booking.booking.childPrice} × {booking.booking.childrenCount} = {booking.booking.childPrice * booking.booking.childrenCount} جنيه
                    </span>
                  </div>
                )}
                {booking.booking.baseBusSeats > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>مقاعد باص أساسية × {booking.booking.baseBusSeats}</span>
                    <span className="font-bold">
                      {booking.booking.baseBusSeatPrice} × {booking.booking.baseBusSeats} = {booking.booking.baseBusSeatPrice * booking.booking.baseBusSeats} جنيه
                    </span>
                  </div>
                )}
                {booking.booking.extraBusSeats > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>مقاعد باص إضافية × {booking.booking.extraBusSeats}</span>
                    <span className="font-bold">
                      {booking.booking.extraBusSeatPrice} × {booking.booking.extraBusSeats} = {booking.booking.extraBusSeatPrice * booking.booking.extraBusSeats} جنيه
                    </span>
                  </div>
                )}
                {booking.booking.busCollection > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>تحصيل باص</span>
                    <span className="font-bold">{booking.booking.busCollection} جنيه</span>
                  </div>
                )}
                {booking.booking.expensesTotal > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>المصروفات</span>
                    <span className="font-bold">{booking.booking.expensesTotal} جنيه</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Financial Summary */}
          <div className="bg-gradient-to-br from-primary-50 to-primary-100 p-6 rounded-xl mb-6 border-2 border-primary-300">
            <h3 className="font-bold text-xl mb-4 text-primary-800">💵 الملخص المالي</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center text-lg">
                <span className="text-gray-700">الإجمالي قبل الخصم</span>
                <span className="font-bold text-gray-900">{booking.booking.totalPrice + booking.booking.discountAmount} جنيه</span>
              </div>
              {booking.booking.discountAmount > 0 && (
                <div className="flex justify-between items-center text-lg">
                  <span className="text-red-600">الخصم</span>
                  <span className="font-bold text-red-600">
                    - {booking.booking.discountAmount} جنيه
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center text-xl border-t-2 border-primary-300 pt-3">
                <span className="font-bold text-primary-700">الإجمالي النهائي</span>
                <span className="font-bold text-primary-700 text-2xl">{booking.booking.totalPrice} جنيه</span>
              </div>
              <div className="flex justify-between items-center text-lg border-t border-primary-200 pt-2">
                <span className="text-green-700">المدفوع</span>
                <span className="font-bold text-green-700">
                  {booking.booking.paidAmount} جنيه
                </span>
              </div>
              <div className="flex justify-between items-center text-xl border-t-2 border-primary-300 pt-3">
                <span className="font-bold text-red-600">المتبقي</span>
                <span className="font-bold text-red-600 text-2xl">
                  {booking.booking.remainingAmount} جنيه
                </span>
              </div>
            </div>
          </div>

          {/* Payment Method & Status */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-600 mb-1">طريقة الدفع</p>
              <p className="font-bold text-lg text-blue-700">
                {booking.booking.paymentMethod === 'cash' ? '💵 نقدي' : 
                 booking.booking.paymentMethod === 'card' ? '💳 بطاقة' :
                 booking.booking.paymentMethod === 'transfer' ? '🏦 تحويل' : booking.booking.paymentMethod}
              </p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <p className="text-sm text-green-600 mb-1">حالة الحجز</p>
              <p className="font-bold text-lg text-green-700">
                {booking.booking.status === 'confirmed' ? '✅ مؤكد' :
                 booking.booking.status === 'pending' ? '⏳ قيد الانتظار' :
                 booking.booking.status === 'cancelled' ? '❌ ملغي' : booking.booking.status}
              </p>
            </div>
          </div>

          {/* Notes */}
          {booking.booking.notes && (
            <div className="bg-yellow-50 p-4 rounded-lg mb-6 border-2 border-yellow-200">
              <h3 className="font-bold text-lg mb-2 text-yellow-800">📝 ملاحظات</h3>
              <p className="text-gray-700 whitespace-pre-wrap">{booking.booking.notes}</p>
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
                <p className="font-bold text-gray-700">توقيع العميل</p>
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
            <p>شكراً لثقتكم بنا | نتمنى لكم رحلة سعيدة 🌴✈️</p>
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
