/**
 * Trip Details Component
 * كشف تفصيلي لرحلة الحافلة
 */

import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { X, Bus, Calendar, MapPin, Clock, Users, DollarSign, Printer, Download } from 'lucide-react';
import { AdvancedSeatMap } from './AdvancedSeatMap';

interface TripDetailsProps {
  tripId: number;
  onClose: () => void;
}

export const TripDetails = ({ tripId, onClose }: TripDetailsProps) => {
  // Fetch trip details
  const { data: tripData, isLoading } = useQuery({
    queryKey: ['trip-details', tripId],
    queryFn: async () => {
      const response = await api.get(`/buses/trips/${tripId}/details`);
      return response.data.data;
    },
  });

  // Fetch passengers list
  const { data: passengers } = useQuery({
    queryKey: ['trip-passengers', tripId],
    queryFn: async () => {
      const response = await api.get(`/buses/trips/${tripId}/passengers`);
      return response.data.data;
    },
  });

  // Fetch reserved seats
  const { data: reservedSeats } = useQuery({
    queryKey: ['trip-seats', tripId],
    queryFn: async () => {
      const response = await api.get(`/buses/trips/${tripId}/seats`);
      return response.data.data || [];
    },
  });

  const handlePrint = () => {
    window.print();
  };

  const handleExport = () => {
    // تصدير CSV
    if (!passengers || passengers.length === 0) return;
    
    const csv = [
      ['#', 'اسم العميل', 'الهاتف', 'البريد الإلكتروني', 'رقم المقعد', 'السعر', 'الحالة', 'تاريخ الحجز'],
      ...passengers.map((p: any, index: number) => [
        index + 1,
        p.customerName || '',
        p.phone || '',
        p.email || '',
        p.seatNumber,
        p.pricePerSeat,
        p.status === 'confirmed' ? 'مؤكد' : 'ملغي',
        new Date(p.bookingDate).toLocaleDateString('ar-EG'),
      ]),
    ];

    const csvContent = csv.map(row => row.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `trip-${tripId}-passengers-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        </div>
      </div>
    );
  }

  if (!tripData) return null;

  const { trip, bus, occupiedSeats, availableSeats, occupancyRate } = tripData;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[95vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 flex items-center justify-between print:hidden">
          <div className="flex items-center gap-3">
            <Bus className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">كشف تفصيلي للرحلة</h2>
              <p className="text-purple-100 text-sm mt-1">معلومات كاملة عن الرحلة والمسافرين</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              title="طباعة"
            >
              <Printer className="w-5 h-5" />
            </button>
            <button
              onClick={handleExport}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              title="تصدير CSV"
            >
              <Download className="w-5 h-5" />
            </button>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Trip Info */}
          <div className="bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl p-6 mb-6">
            <h3 className="text-lg font-bold mb-4 text-gray-800">معلومات الرحلة</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-white rounded-lg p-4">
                <div className="flex items-center gap-2 text-gray-600 mb-2">
                  <Bus className="w-4 h-4" />
                  <span className="text-sm">الحافلة</span>
                </div>
                <p className="font-bold text-lg">{bus?.name}</p>
                <p className="text-sm text-gray-500">{bus?.busCode} - {bus?.capacity} مقعد</p>
              </div>
              
              <div className="bg-white rounded-lg p-4">
                <div className="flex items-center gap-2 text-gray-600 mb-2">
                  <MapPin className="w-4 h-4" />
                  <span className="text-sm">المسار</span>
                </div>
                <p className="font-bold text-lg">{trip?.routeFrom} → {trip?.routeTo}</p>
              </div>
              
              <div className="bg-white rounded-lg p-4">
                <div className="flex items-center gap-2 text-gray-600 mb-2">
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm">التاريخ</span>
                </div>
                <p className="font-bold text-lg">{trip?.tripDate}</p>
                {trip?.departureTime && (
                  <p className="text-sm text-gray-500">
                    <Clock className="w-3 h-3 inline mr-1" />
                    {trip.departureTime} - {trip.arrivalTime || '---'}
                  </p>
                )}
              </div>
              
              <div className="bg-white rounded-lg p-4">
                <div className="flex items-center gap-2 text-gray-600 mb-2">
                  <Users className="w-4 h-4" />
                  <span className="text-sm">الإشغال</span>
                </div>
                <p className="font-bold text-lg">
                  {occupiedSeats} / {bus?.capacity}
                  <span className="text-sm text-gray-600 mr-2">({occupancyRate}%)</span>
                </p>
                <p className="text-sm text-green-600">متاح: {availableSeats} مقعد</p>
              </div>
              
              <div className="bg-white rounded-lg p-4">
                <div className="flex items-center gap-2 text-gray-600 mb-2">
                  <DollarSign className="w-4 h-4" />
                  <span className="text-sm">السعر</span>
                </div>
                <p className="font-bold text-lg text-green-600">{bus?.defaultPricePerSeat} جنيه</p>
                <p className="text-sm text-gray-500">للمقعد الواحد</p>
              </div>
            </div>
          </div>

          {/* Seat Map */}
          <div className="mb-6">
            <h3 className="text-lg font-bold mb-4 text-gray-800">خريطة المقاعد</h3>
            <AdvancedSeatMap
              busName={bus?.name}
              busCapacity={bus?.capacity || 50}
              reservedSeats={reservedSeats || []}
              onSeatSelect={() => {}}
              selectedCustomer={null}
            />
          </div>

          {/* Passengers List */}
          {passengers && passengers.length > 0 && (
            <div className="bg-white rounded-xl border p-6">
              <h3 className="text-lg font-bold mb-4 text-gray-800">
                قائمة المسافرين ({passengers.length})
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b">
                      <th className="text-right p-3 font-bold text-gray-700">#</th>
                      <th className="text-right p-3 font-bold text-gray-700">اسم العميل</th>
                      <th className="text-right p-3 font-bold text-gray-700">الهاتف</th>
                      <th className="text-right p-3 font-bold text-gray-700">البريد الإلكتروني</th>
                      <th className="text-right p-3 font-bold text-gray-700">رقم المقعد</th>
                      <th className="text-right p-3 font-bold text-gray-700">السعر</th>
                      <th className="text-right p-3 font-bold text-gray-700">الحالة</th>
                      <th className="text-right p-3 font-bold text-gray-700">تاريخ الحجز</th>
                    </tr>
                  </thead>
                  <tbody>
                    {passengers.map((passenger: any, index: number) => (
                      <tr key={passenger.id} className="border-b hover:bg-gray-50">
                        <td className="p-3">{index + 1}</td>
                        <td className="p-3 font-bold">{passenger.customerName}</td>
                        <td className="p-3">{passenger.phone}</td>
                        <td className="p-3">{passenger.email || '-'}</td>
                        <td className="p-3">
                          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded font-bold">
                            {passenger.seatNumber}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-green-600">
                          {passenger.pricePerSeat} جنيه
                        </td>
                        <td className="p-3">
                          {passenger.status === 'confirmed' ? (
                            <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs">مؤكد</span>
                          ) : (
                            <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs">ملغي</span>
                          )}
                        </td>
                        <td className="p-3 text-gray-500">
                          {new Date(passenger.bookingDate).toLocaleDateString('ar-EG')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-gray-100 font-bold">
                      <td colSpan={5} className="p-3 text-right">الإجمالي</td>
                      <td className="p-3 text-green-600">
                        {passengers.reduce((sum: number, p: any) => sum + p.pricePerSeat, 0)} جنيه
                      </td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
