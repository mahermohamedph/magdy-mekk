import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Users,
  Bus,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Printer,
  Download,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Armchair,
  User,
  ArrowRightLeft
} from 'lucide-react';
import { exportToCSV, printReport } from '@/utils/exportUtils';
import toast from 'react-hot-toast';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { extractBusBookingTransferData } from '@/utils/departmentTransferHelpers';

interface TripPassengersListProps {
  tripId?: number;
  onClose?: () => void;
}

export const TripPassengersList = ({ tripId, onClose }: TripPassengersListProps) => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTrip, setSelectedTrip] = useState<number | undefined>(tripId);

  // Fetch all trips
  const { data: trips } = useQuery({
    queryKey: ['bus-trips-with-passengers'],
    queryFn: async () => {
      try {
        const response = await api.get('/buses/trips');
        return response.data.data || [];
      } catch (error) {
        console.error('Error fetching trips:', error);
        return [];
      }
    }
  });

  // Fetch passengers for selected trip
  const { data: passengers, isLoading } = useQuery({
    queryKey: ['trip-passengers', selectedTrip],
    queryFn: async () => {
      if (!selectedTrip) return [];
      try {
        const response = await api.get(`/buses/trips/${selectedTrip}/passengers`);
        return response.data.data || [];
      } catch (error) {
        console.error('Error fetching passengers:', error);
        return [];
      }
    },
    enabled: !!selectedTrip
  });

  // Fetch trip details
  const { data: tripDetails } = useQuery({
    queryKey: ['trip-details', selectedTrip],
    queryFn: async () => {
      if (!selectedTrip) return null;
      try {
        const response = await api.get(`/buses/trips/${selectedTrip}/details`);
        return response.data.data;
      } catch (error) {
        console.error('Error fetching trip details:', error);
        return null;
      }
    },
    enabled: !!selectedTrip
  });

  const { data: pendingPrivate } = usePendingTransfers('bus_private');
  const { data: pendingCorporate } = usePendingTransfers('bus_corporate');

  const pendingMap = useMemo(() => {
    const map = new Map<number, any>();
    pendingPrivate?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
    pendingCorporate?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
    return map;
  }, [pendingPrivate, pendingCorporate]);

  const transferMutation = useMutation({
    mutationFn: createAccountantTransfer,
    onSuccess: () => {
      toast.success('تم إرسال التحويل للمحاسب');
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'bus_private'] });
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'bus_corporate'] });
      queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.error || 'فشل إرسال التحويل';
      toast.error(message);
    }
  });

  const handleTransfer = (passenger: any) => {
    const amount = Number(passenger.pricePerSeat || 0);
    if (amount <= 0) {
      toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
      return;
    }
    const sourceType = passenger.bookingSystem === 'partner' ? 'bus_corporate' : 'bus_private';

    transferMutation.mutate({
      sourceType,
      sourceId: passenger.id,
      sourceCode: `${passenger.seatNumber || 'SEAT'}-${passenger.id}`,
      customerName: passenger.customerName,
      amount,
      meta: {
        seatNumber: passenger.seatNumber,
        tripId: selectedTrip,
      },
    });
  };

  const filteredPassengers = passengers?.filter((p: any) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return p.customerName?.toLowerCase().includes(search) ||
           p.phone?.includes(search) ||
           p.seatNumber?.toLowerCase().includes(search) ||
           p.nationalId?.includes(search);
  });

  const exportPassengersList = () => {
    if (!filteredPassengers || filteredPassengers.length === 0) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }

    const dataToExport = filteredPassengers.map((p: any, index: number) => ({
      'م': index + 1,
      'اسم المسافر': p.customerName,
      'رقم المقعد': p.seatNumber,
      'الهاتف': p.phone,
      'البريد الإلكتروني': p.email || '-',
      'الرقم القومي': p.nationalId || '-',
      'السعر': `${p.pricePerSeat} جنيه`,
      'الحالة': p.status === 'confirmed' ? 'مؤكد' : 'ملغي',
      'تاريخ الحجز': new Date(p.bookingDate).toLocaleDateString('ar-EG')
    }));

    exportToCSV(dataToExport, `قائمة_المسافرين_رحلة_${selectedTrip}`);
    toast.success('تم تصدير القائمة بنجاح');
  };

  const printPassengersList = () => {
    printReport('passengers-list-content', 'قائمة المسافرين');
  };

  return (
    <div className="bg-white rounded-xl shadow-lg">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-t-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold">قائمة المسافرين</h2>
              <p className="text-white/90 text-sm mt-1">عرض تفصيلي لجميع المسافرين في الرحلة</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportPassengersList}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2 transition-colors"
            >
              <Download className="w-5 h-5" />
              تصدير
            </button>
            <button
              onClick={printPassengersList}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2 transition-colors"
            >
              <Printer className="w-5 h-5" />
              طباعة
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Trip Selector */}
        <div className="mt-4">
          <select
            value={selectedTrip || ''}
            onChange={(e) => setSelectedTrip(Number(e.target.value))}
            className="w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/70 focus:bg-white/30"
          >
            <option value="" className="text-gray-800">-- اختر رحلة --</option>
            {trips?.map((item: any) => (
              <option key={item.trip.id} value={item.trip.id} className="text-gray-800">
                {item.trip.routeFrom} → {item.trip.routeTo} | {item.trip.tripDate} | {item.bus?.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Trip Details */}
      {tripDetails && (
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 p-4 border-b">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg p-3">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <Bus className="w-4 h-4" />
                <span className="text-sm">الحافلة</span>
              </div>
              <p className="font-bold">{tripDetails.bus?.name}</p>
              <p className="text-sm text-gray-500">{tripDetails.bus?.plateNumber}</p>
            </div>
            <div className="bg-white rounded-lg p-3">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <MapPin className="w-4 h-4" />
                <span className="text-sm">المسار</span>
              </div>
              <p className="font-bold">{tripDetails.trip?.routeFrom} → {tripDetails.trip?.routeTo}</p>
            </div>
            <div className="bg-white rounded-lg p-3">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <Calendar className="w-4 h-4" />
                <span className="text-sm">التاريخ</span>
              </div>
              <p className="font-bold">{tripDetails.trip?.tripDate}</p>
              <p className="text-sm text-gray-500">{tripDetails.trip?.departureTime}</p>
            </div>
            <div className="bg-white rounded-lg p-3">
              <div className="flex items-center gap-2 text-gray-600 mb-1">
                <Users className="w-4 h-4" />
                <span className="text-sm">الإشغال</span>
              </div>
              <p className="font-bold">{tripDetails.occupiedSeats || 0} / {tripDetails.bus?.capacity || 0}</p>
              <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-500 h-2 rounded-full"
                  style={{ width: `${tripDetails.occupancyRate || 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="p-4 border-b">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="بحث بالاسم، رقم المقعد، الهاتف..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-10 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Passengers List */}
      <div id="passengers-list-content" className="p-6">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : filteredPassengers && filteredPassengers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-right py-3 px-4 font-bold text-gray-700">م</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">رقم المقعد</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">اسم المسافر</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">الهاتف</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">البريد الإلكتروني</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">الرقم القومي</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">السعر</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">تحويل</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">الحالة</th>
                  <th className="text-right py-3 px-4 font-bold text-gray-700">تاريخ الحجز</th>
                </tr>
              </thead>
              <tbody>
                {filteredPassengers.map((passenger: any, index: number) => (
                  <tr key={passenger.id || index} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">{index + 1}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-lg font-bold">
                        <Armchair className="w-4 h-4" />
                        {passenger.seatNumber}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                          <User className="w-4 h-4 text-gray-600" />
                        </div>
                        <div>
                          <p className="font-bold">{passenger.customerName}</p>
                          {passenger.customerCode && (
                            <p className="text-xs text-gray-500">#{passenger.customerCode}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <a href={`tel:${passenger.phone}`} className="flex items-center gap-1 text-blue-600 hover:underline">
                        <Phone className="w-4 h-4" />
                        {passenger.phone}
                      </a>
                    </td>
                    <td className="py-3 px-4">
                      {passenger.email ? (
                        <a href={`mailto:${passenger.email}`} className="flex items-center gap-1 text-blue-600 hover:underline">
                          <Mail className="w-4 h-4" />
                          {passenger.email}
                        </a>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      {passenger.nationalId || <span className="text-gray-400">-</span>}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-green-600">
                        {passenger.pricePerSeat} جنيه
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {passenger.pricePerSeat > 0 && (
                          <DepartmentTransferButton
                            {...extractBusBookingTransferData({
                              ...passenger,
                              id: passenger.id,
                              customerName: passenger.customerName,
                              customerId: passenger.customerId,
                              pricePerSeat: passenger.pricePerSeat,
                              seatNumber: passenger.seatNumber,
                              routeFrom: tripDetails?.trip?.routeFrom,
                              routeTo: tripDetails?.trip?.routeTo,
                              tripDate: tripDetails?.trip?.tripDate,
                              busName: tripDetails?.bus?.name,
                              isInternal: passenger.bookingSystem !== 'partner',
                              isPartnership: passenger.bookingSystem === 'partner',
                            })}
                            size="sm"
                            disabled={pendingMap.has(passenger.id)}
                          />
                        )}
                        <button
                          onClick={() => handleTransfer(passenger)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                            pendingMap.has(passenger.id)
                              ? 'bg-red-100 text-red-600 cursor-not-allowed'
                              : 'bg-red-600 text-white hover:bg-red-500'
                          }`}
                          disabled={pendingMap.has(passenger.id) || transferMutation.isPending}
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                          {pendingMap.has(passenger.id) ? 'بانتظار المحاسب' : 'تحويل للمحاسب'}
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {passenger.status === 'confirmed' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-lg text-sm">
                          <CheckCircle className="w-4 h-4" />
                          مؤكد
                        </span>
                      ) : passenger.status === 'cancelled' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-lg text-sm">
                          <XCircle className="w-4 h-4" />
                          ملغي
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-700 rounded-lg text-sm">
                          <Clock className="w-4 h-4" />
                          معلق
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {new Date(passenger.bookingDate || passenger.createdAt).toLocaleDateString('ar-EG')}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-bold">
                  <td colSpan={6} className="py-3 px-4 text-right">الإجمالي</td>
                  <td className="py-3 px-4 text-green-600">
                    {filteredPassengers.reduce((sum: number, p: any) => sum + (p.pricePerSeat || 0), 0).toLocaleString()} جنيه
                  </td>
                  <td colSpan={2} className="py-3 px-4">
                    {filteredPassengers.length} مسافر
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">لا يوجد مسافرون في هذه الرحلة</p>
          </div>
        )}
      </div>
    </div>
  );
};
