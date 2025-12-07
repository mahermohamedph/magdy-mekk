import { useRef } from 'react';
import { Printer, X } from 'lucide-react';
import dayjs from 'dayjs';

interface PrintBookingProps {
  booking: any;
  onClose: () => void;
}

export const PrintBooking = ({ booking, onClose }: PrintBookingProps) => {
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    const printContent = printRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>طباعة الحجز - ${booking.booking.bookingCode}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            padding: 20px;
            direction: rtl;
          }
          .container {
            max-width: 800px;
            margin: 0 auto;
            border: 2px solid #333;
            padding: 30px;
          }
          .header {
            text-align: center;
            border-bottom: 3px solid #333;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          .header h1 {
            font-size: 32px;
            color: #333;
            margin-bottom: 10px;
          }
          .header .booking-code {
            font-size: 24px;
            color: #666;
            font-weight: bold;
          }
          .section {
            margin-bottom: 25px;
          }
          .section-title {
            font-size: 20px;
            font-weight: bold;
            background: #f0f0f0;
            padding: 10px;
            margin-bottom: 15px;
            border-right: 4px solid #333;
          }
          .info-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
          }
          .info-item {
            display: flex;
            padding: 8px;
            border-bottom: 1px solid #ddd;
          }
          .info-label {
            font-weight: bold;
            min-width: 150px;
            color: #555;
          }
          .info-value {
            color: #000;
          }
          .totals {
            background: #f9f9f9;
            padding: 20px;
            border: 2px solid #333;
            margin-top: 30px;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            padding: 10px 0;
            font-size: 18px;
            border-bottom: 1px solid #ddd;
          }
          .total-row.grand {
            font-size: 24px;
            font-weight: bold;
            border-top: 3px solid #333;
            border-bottom: 3px solid #333;
            padding: 15px 0;
            margin-top: 10px;
          }
          .footer {
            margin-top: 40px;
            text-align: center;
            padding-top: 20px;
            border-top: 2px solid #333;
            color: #666;
          }
          @media print {
            body {
              padding: 0;
            }
            .container {
              border: none;
            }
          }
        </style>
      </head>
      <body>
        ${printContent.innerHTML}
      </body>
      </html>
    `);

    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const getRoomTypeName = (type: string) => {
    const types: Record<string, string> = {
      single: 'سنجل',
      double: 'دبل',
      triple: 'تربل',
      suite: 'جناح',
    };
    return types[type] || '-';
  };

  const getBoardTypeName = (type: string) => {
    const types: Record<string, string> = {
      full_board: 'فول بورد',
      half_board: 'هاف بورد',
      soft_all_inclusive: 'سوفت أول انكلوسف',
      all_inclusive: 'أول انكلوسف',
    };
    return types[type] || '-';
  };

  const getStatusName = (status: string) => {
    const statuses: Record<string, string> = {
      pending: 'معلق',
      confirmed: 'مؤكد',
      partially_paid: 'مدفوع جزئياً',
      paid: 'مدفوع',
      cancelled: 'ملغي',
    };
    return statuses[status] || status;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">معاينة الطباعة</h2>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
            >
              <Printer className="w-5 h-5" />
              طباعة
            </button>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div ref={printRef} className="p-8">
          <div className="container">
            {/* Header */}
            <div className="header">
              <h1>تفاصيل الحجز</h1>
              <div className="booking-code">كود الحجز: {booking.booking.bookingCode}</div>
            </div>

            {/* بيانات العميل */}
            <div className="section">
              <div className="section-title">بيانات العميل</div>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">اسم العميل:</span>
                  <span className="info-value">{booking.customer?.name || '-'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">رقم الهاتف:</span>
                  <span className="info-value">{booking.customer?.phone1 || '-'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">كود العميل:</span>
                  <span className="info-value">{booking.customer?.customerCode || '-'}</span>
                </div>
              </div>
            </div>

            {/* تفاصيل الرحلة */}
            <div className="section">
              <div className="section-title">تفاصيل الرحلة</div>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">تاريخ الرحلة:</span>
                  <span className="info-value">{dayjs(booking.booking.tripDate).format('DD/MM/YYYY')}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">الوجهة:</span>
                  <span className="info-value">{booking.booking.location}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">الفندق:</span>
                  <span className="info-value">{booking.customHotelName || booking.hotel?.name || '-'}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">عدد الليالي:</span>
                  <span className="info-value">{booking.booking.nights}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">نوع الغرفة:</span>
                  <span className="info-value">{getRoomTypeName(booking.booking.roomType)}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">نوع الإقامة:</span>
                  <span className="info-value">{getBoardTypeName(booking.booking.boardType)}</span>
                </div>
              </div>
            </div>

            {/* الأفراد والغرف */}
            <div className="section">
              <div className="section-title">الأفراد والغرف</div>
              <div className="info-grid">
                <div className="info-item">
                  <span className="info-label">عدد الأفراد:</span>
                  <span className="info-value">{booking.booking.adultsCount}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">عدد الأطفال:</span>
                  <span className="info-value">{booking.booking.childrenCount || 0}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">عدد الغرف:</span>
                  <span className="info-value">{booking.booking.roomsCount}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">الحالة:</span>
                  <span className="info-value">{getStatusName(booking.booking.status)}</span>
                </div>
              </div>
            </div>

            {/* الإجماليات */}
            <div className="totals">
              <div className="total-row">
                <span>المبلغ الإجمالي:</span>
                <span>{booking.booking.totalPrice?.toLocaleString()} جنيه</span>
              </div>
              <div className="total-row">
                <span>المبلغ المدفوع:</span>
                <span style={{ color: '#16a34a' }}>{booking.booking.paidAmount?.toLocaleString()} جنيه</span>
              </div>
              <div className="total-row grand">
                <span>المبلغ المتبقي:</span>
                <span style={{ color: '#dc2626' }}>{booking.booking.remainingAmount?.toLocaleString()} جنيه</span>
              </div>
            </div>

            {/* Footer */}
            <div className="footer">
              <p>تاريخ الطباعة: {dayjs().format('DD/MM/YYYY - HH:mm')}</p>
              <p>الموظف: {booking.employee?.name || '-'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
