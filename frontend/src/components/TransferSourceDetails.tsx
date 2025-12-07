import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { DepartmentTransfer, SourceType } from '@/lib/departmentTransfer';
import { Calendar, User, Phone, MapPin, Building2, Plane, Bus, Ship, FileText, Loader2 } from 'lucide-react';
import dayjs from 'dayjs';

interface TransferSourceDetailsProps {
  transfer: DepartmentTransfer;
}

/**
 * مكون لعرض تفاصيل الحجز الأصلي داخل التحويل
 */
export function TransferSourceDetails({ transfer }: TransferSourceDetailsProps) {
  const { data: sourceDetails, isLoading } = useQuery({
    queryKey: [`source-${transfer.sourceType}-${transfer.sourceId}`],
    queryFn: async () => {
      try {
        switch (transfer.sourceType) {
          case 'booking':
            const bookingRes = await api.get(`/bookings/${transfer.sourceId}`);
            return { type: 'booking', data: bookingRes.data.data };
          
          case 'flight_booking':
            const flightRes = await api.get(`/flight-bookings/${transfer.sourceId}`);
            return { type: 'flight', data: flightRes.data.data };
          
          case 'bus_booking':
            const busRes = await api.get(`/buses/reservations/${transfer.sourceId}`);
            return { type: 'bus', data: busRes.data.data };
          
          case 'internal_trip':
            const tripRes = await api.get(`/internal-trips/${transfer.sourceId}`);
            return { type: 'internal_trip', data: tripRes.data.data };
          
          default:
            return null;
        }
      } catch (error) {
        console.error('Error fetching source details:', error);
        return null;
      }
    },
    enabled: !!transfer.sourceId,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
        <span className="mr-2 text-gray-600">جاري تحميل التفاصيل...</span>
      </div>
    );
  }

  if (!sourceDetails) {
    return (
      <div className="bg-gray-50 rounded-lg p-4 text-center text-gray-500">
        <FileText className="w-8 h-8 mx-auto mb-2 text-gray-400" />
        <p>لا توجد تفاصيل متاحة</p>
      </div>
    );
  }

  const renderBookingDetails = () => {
    const booking = sourceDetails.data?.booking || sourceDetails.data;
    if (!booking) return null;

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">تاريخ الرحلة:</span>
            <span className="text-sm font-medium">{dayjs(booking.tripDate || booking.date).format('YYYY-MM-DD')}</span>
          </div>
          {booking.location && (
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">الموقع:</span>
              <span className="text-sm font-medium">{booking.location}</span>
            </div>
          )}
          {booking.hotel && (
            <div className="flex items-center gap-2 col-span-2">
              <Building2 className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-600">الفندق:</span>
              <span className="text-sm font-medium">{booking.hotel.name || booking.hotel}</span>
            </div>
          )}
          {booking.totalAmount && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">المبلغ الكلي:</span>
              <span className="text-sm font-bold text-green-600">{booking.totalAmount.toLocaleString()} ج.م</span>
            </div>
          )}
          {booking.paidAmount !== undefined && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">المدفوع:</span>
              <span className="text-sm font-bold text-blue-600">{booking.paidAmount.toLocaleString()} ج.م</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderFlightDetails = () => {
    const flight = sourceDetails.data;
    if (!flight) return null;

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          {flight.flight && (
            <>
              <div className="flex items-center gap-2">
                <Plane className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">الخطوط:</span>
                <span className="text-sm font-medium">{flight.flight.airline?.nameAr || flight.airline?.nameAr}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">تاريخ السفر:</span>
                <span className="text-sm font-medium">{dayjs(flight.flight.departureDate).format('YYYY-MM-DD')}</span>
              </div>
            </>
          )}
          {flight.totalAmount && (
            <div className="flex items-center gap-2 col-span-2">
              <span className="text-sm text-gray-600">المبلغ الكلي:</span>
              <span className="text-sm font-bold text-green-600">{flight.totalAmount.toLocaleString()} ج.م</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderBusDetails = () => {
    const reservation = sourceDetails.data;
    if (!reservation) return null;

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          {reservation.trip && (
            <>
              <div className="flex items-center gap-2">
                <Bus className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">المسار:</span>
                <span className="text-sm font-medium">{reservation.trip.routeFrom} → {reservation.trip.routeTo}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-600">تاريخ الرحلة:</span>
                <span className="text-sm font-medium">{dayjs(reservation.trip.tripDate).format('YYYY-MM-DD')}</span>
              </div>
              {reservation.seatNumber && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">رقم المقعد:</span>
                  <span className="text-sm font-medium">{reservation.seatNumber}</span>
                </div>
              )}
            </>
          )}
          {reservation.pricePerSeat && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">السعر:</span>
              <span className="text-sm font-bold text-green-600">{reservation.pricePerSeat.toLocaleString()} ج.م</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderInternalTripDetails = () => {
    const trip = sourceDetails.data;
    if (!trip) return null;

    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Ship className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">نوع الرحلة:</span>
            <span className="text-sm font-medium">{trip.tripType}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">المدينة:</span>
            <span className="text-sm font-medium">{trip.city}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-600">تاريخ الرحلة:</span>
            <span className="text-sm font-medium">{dayjs(trip.tripDate).format('YYYY-MM-DD')}</span>
          </div>
          {trip.totalAmount && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">المبلغ الكلي:</span>
              <span className="text-sm font-bold text-green-600">{trip.totalAmount.toLocaleString()} ج.م</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
      <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
        <FileText className="w-5 h-5" />
        تفاصيل الحجز الأصلي
      </h4>
      {sourceDetails.type === 'booking' && renderBookingDetails()}
      {sourceDetails.type === 'flight' && renderFlightDetails()}
      {sourceDetails.type === 'bus' && renderBusDetails()}
      {sourceDetails.type === 'internal_trip' && renderInternalTripDetails()}
    </div>
  );
}

