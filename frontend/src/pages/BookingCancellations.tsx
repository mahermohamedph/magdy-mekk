/**
 * Booking Cancellations Page
 * صفحة إلغاء الحجوزات
 */

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { XCircle, Calendar, DollarSign, FileText, Printer } from 'lucide-react';
import dayjs from 'dayjs';

interface Cancellation {
  id: number;
  cancellationCode: string;
  bookingCode: string;
  customerName: string;
  cancellationDate: string;
  cancellationReason: string;
  totalPaid: number;
  refundAmount: number;
  deductionAmount: number;
  status: string;
}

export const BookingCancellations = () => {
  const [selectedCancellation, setSelectedCancellation] = useState<Cancellation | null>(null);

  const { data: cancellations, isLoading } = useQuery({
    queryKey: ['bookingCancellations'],
    queryFn: async () => {
      const response = await api.get('/booking-cancellations');
      return response.data.data as Cancellation[];
    },
  });

  const { data: stats } = useQuery({
    queryKey: ['cancellationStats'],
    queryFn: async () => {
      const response = await api.get('/booking-cancellations/stats/summary');
      return response.data.data;
    },
  });

  const handlePrint = (cancellation: Cancellation) => {
    // TODO: Implement print receipt
    console.log('Print cancellation:', cancellation);
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-96">جاري التحميل...</div>;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen" dir="rtl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">🚫 إلغاء الحجوزات</h1>
        <p className="text-gray-600 mt-1">عرض وإدارة الحجوزات الملغاة</p>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">إجمالي الإلغاءات</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalCancellations}</p>
              </div>
              <XCircle className="w-12 h-12 text-red-500" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">المبالغ المستردة</p>
                <p className="text-3xl font-bold text-green-600 mt-2">{stats.totalRefunded.toLocaleString()} ج</p>
              </div>
              <DollarSign className="w-12 h-12 text-green-500" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">الخصومات</p>
                <p className="text-3xl font-bold text-orange-600 mt-2">{stats.totalDeductions.toLocaleString()} ج</p>
              </div>
              <DollarSign className="w-12 h-12 text-orange-500" />
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">إجمالي المدفوع</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">{stats.totalPaidBeforeCancellation.toLocaleString()} ج</p>
              </div>
              <DollarSign className="w-12 h-12 text-blue-500" />
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">كود الإلغاء</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">كود الحجز</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">العميل</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">التاريخ</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">المبلغ المسترد</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">الخصم</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">السبب</th>
              <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {cancellations?.map((cancellation) => (
              <tr key={cancellation.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 text-sm font-mono font-semibold text-gray-900">
                  {cancellation.cancellationCode}
                </td>
                <td className="px-6 py-4 text-sm font-mono text-gray-600">
                  {cancellation.bookingCode}
                </td>
                <td className="px-6 py-4 text-sm text-gray-900">{cancellation.customerName}</td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {dayjs(cancellation.cancellationDate).format('DD/MM/YYYY')}
                </td>
                <td className="px-6 py-4 text-sm font-semibold text-green-600">
                  {cancellation.refundAmount.toLocaleString()} ج
                </td>
                <td className="px-6 py-4 text-sm font-semibold text-orange-600">
                  {cancellation.deductionAmount.toLocaleString()} ج
                </td>
                <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                  {cancellation.cancellationReason}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setSelectedCancellation(cancellation)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                      title="عرض التفاصيل"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handlePrint(cancellation)}
                      className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                      title="طباعة إيصال الإلغاء"
                    >
                      <Printer className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {cancellations?.length === 0 && (
          <div className="text-center py-16">
            <XCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">لا توجد إلغاءات</p>
          </div>
        )}
      </div>

      {/* Details Modal */}
      {selectedCancellation && (
        <CancellationDetails
          cancellation={selectedCancellation}
          onClose={() => setSelectedCancellation(null)}
        />
      )}
    </div>
  );
};

const CancellationDetails = ({ 
  cancellation, 
  onClose 
}: { 
  cancellation: Cancellation; 
  onClose: () => void;
}) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full">
        <div className="border-b px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">تفاصيل الإلغاء</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            ✕
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600">كود الإلغاء</p>
              <p className="text-lg font-mono font-bold text-gray-900">{cancellation.cancellationCode}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">كود الحجز</p>
              <p className="text-lg font-mono text-gray-900">{cancellation.bookingCode}</p>
            </div>
          </div>

          <div>
            <p className="text-sm text-gray-600">اسم العميل</p>
            <p className="text-lg font-semibold text-gray-900">{cancellation.customerName}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600">تاريخ الإلغاء</p>
            <p className="text-lg text-gray-900">
              {dayjs(cancellation.cancellationDate).format('DD/MM/YYYY - hh:mm A')}
            </p>
          </div>

          <div className="bg-red-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 mb-2">سبب الإلغاء</p>
            <p className="text-gray-900">{cancellation.cancellationReason}</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">المبلغ المدفوع</p>
              <p className="text-2xl font-bold text-blue-600">{cancellation.totalPaid.toLocaleString()} ج</p>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">الخصم</p>
              <p className="text-2xl font-bold text-orange-600">{cancellation.deductionAmount.toLocaleString()} ج</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600">المسترد</p>
              <p className="text-2xl font-bold text-green-600">{cancellation.refundAmount.toLocaleString()} ج</p>
            </div>
          </div>
        </div>

        <div className="border-t px-6 py-4 flex items-center gap-3">
          <button
            onClick={() => console.log('Print')}
            className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 flex items-center justify-center gap-2"
          >
            <Printer className="w-4 h-4" />
            طباعة إيصال الإلغاء
          </button>
          <button
            onClick={onClose}
            className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

