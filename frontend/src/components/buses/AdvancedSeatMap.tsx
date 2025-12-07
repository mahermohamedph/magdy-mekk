/**
 * Advanced Seat Map Component
 * نظام متقدم لعرض خريطة المقاعد حسب نوع الحافلة
 */

import { useState, useEffect, useMemo } from 'react';
import { Mercedes600Layout, Mercedes500Layout, CoasterLayout, HiaceLayout, MinibusLayout } from './layouts';
import { SeatLegend } from './SeatLegend';
import { Bus, AlertCircle } from 'lucide-react';

interface AdvancedSeatMapProps {
  busId?: number;
  busName?: string;
  busCapacity: number;
  busTypeCode?: string; // MB600, MB500, COAST, HIACE, MINI
  reservedSeats: Array<{
    seatNumber: string;
    customerId: number;
    customerName: string;
    status?: string;
  }>;
  vipSeats?: string[]; // قائمة المقاعد VIP
  onSeatSelect: (seats: string[]) => void;
  selectedCustomer?: any;
  onReservedSeatClick?: (seatNumber: string) => void;
}

export const AdvancedSeatMap = ({
  busName,
  busCapacity,
  busTypeCode,
  reservedSeats,
  vipSeats = [],
  onSeatSelect,
  selectedCustomer,
  onReservedSeatClick,
}: AdvancedSeatMapProps) => {
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);

  // تحديد نوع الباص بناءً على السعة أو الكود
  const busType = useMemo(() => {
    if (busTypeCode && busTypeCode !== 'BUS') {
      // تحويل الكود إلى النوع المطلوب
      const codeUpper = busTypeCode.toUpperCase();
      if (codeUpper.includes('MB600') || codeUpper.includes('600')) return 'MB600';
      if (codeUpper.includes('MB500') || codeUpper.includes('500')) return 'MB500';
      if (codeUpper.includes('COAST') || codeUpper.includes('COASTER')) return 'COAST';
      if (codeUpper.includes('HIACE') || codeUpper.includes('HIACE')) return 'HIACE';
      if (codeUpper.includes('MINI')) return 'MINI';
      return codeUpper;
    }

    // تخمين النوع من السعة
    if (busCapacity <= 15) return 'MINI';
    if (busCapacity <= 20) return 'HIACE';
    if (busCapacity <= 30) return 'COAST';
    if (busCapacity <= 45) return 'MB500';
    return 'MB600';
  }, [busTypeCode, busCapacity]);

  // إعداد بيانات المقاعد
  const seats = useMemo(() => {
    const seatsArray: any[] = [];

    // تحديد المقاعد حسب نوع الباص
    let seatNumbers: string[] = [];

    switch (busType) {
      case 'MB600':
        // مرسيدس 600 - 50 مقعد
        seatNumbers = [
          '1A', '1B', // Row 0 - بجانب السائق
          '2A', '2B', '2C', '2D', // Row 1
          '3A', '3B', '3C', '3D', // Row 2
          '4A', '4B', '4C', '4D', // Row 3
          '5A', '5B', '5C', '5D', // Row 4
          '6A', '6B', '6C', '6D', // Row 5
          '7A', '7B', '7C', '7D', // Row 6 - بجانب الباب
          '8A', '8B', '8C', '8D', // Row 7
          '9A', '9B', '9C', '9D', // Row 8
          '10A', '10B', '10C', '10D', // Row 9
          '11A', '11B', '11C', '11D', // Row 10
          '12A', '12B', '12C', '12D', // Row 11
          '13A', '13B', '13C', '13D', // Row 12
        ];
        break;

      case 'MB500':
        // مرسيدس 500 - 45 مقعد
        seatNumbers = [
          '1A', '1B',
          '2A', '2B', '2C', '2D',
          '3A', '3B', '3C', '3D',
          '4A', '4B', '4C', '4D',
          '5A', '5B', '5C', '5D',
          '6A', '6B', '6C', '6D',
          '7A', '7B', '7C', '7D',
          '8A', '8B', '8C', '8D',
          '9A', '9B', '9C', '9D',
          '10A', '10B', '10C', '10D',
          '11A', '11B', '11C', '11D',
          '12A', '12B', '12C',
        ];
        break;

      case 'COAST':
        // كوستر - 27 مقعد
        seatNumbers = [
          '1A', '1B',
          '2A', '2B', '2C', '2D',
          '3A', '3B', '3C', '3D',
          '4A', '4B', '4C', '4D',
          '5A', '5B', '5C', '5D',
          '6A', '6B', '6C', '6D',
          '7A', '7B', '7C', '7D',
          '8A', '8B', '8C',
        ];
        break;

      case 'HIACE':
        // هاي إيس - 14 مقعد
        seatNumbers = [
          '1A', '1B',
          '2A', '2B', '2C', '2D',
          '3A', '3B', '3C', '3D',
          '4A', '4B', '4C', '4D',
        ];
        break;

      case 'MINI':
        // ميني باص - 15 مقعد
        seatNumbers = [
          '1A', '1B',
          '2A', '2B', '2C', '2D',
          '3A', '3B', '3C', '3D',
          '4A', '4B', '4C', '4D',
          '5A',
        ];
        break;

      default:
        // افتراضي
        for (let i = 1; i <= busCapacity; i++) {
          seatNumbers.push(`${i}`);
        }
    }

    // إنشاء كائنات المقاعد
    seatNumbers.forEach(seatNumber => {
      const reservation = reservedSeats.find(r => r.seatNumber === seatNumber);
      const isVip = vipSeats.includes(seatNumber);

      seatsArray.push({
        seatNumber,
        status: reservation
          ? 'reserved'
          : selectedSeats.includes(seatNumber)
            ? 'selected'
            : 'available',
        isVip,
        price: isVip ? 150 : 100, // VIP = 1.5x
        customerName: reservation?.customerName,
      });
    });

    return seatsArray;
  }, [busType, reservedSeats, vipSeats, selectedSeats]);

  const handleSeatClick = (seatNumber: string) => {
    // تحقق من أن المقعد غير محجوز
    const isReserved = reservedSeats.some(r => r.seatNumber === seatNumber);
    if (isReserved) {
      onReservedSeatClick?.(seatNumber);
      return;
    }

    // تبديل حالة التحديد
    if (selectedSeats.includes(seatNumber)) {
      const newSeats = selectedSeats.filter(s => s !== seatNumber);
      setSelectedSeats(newSeats);
      onSeatSelect(newSeats);
    } else {
      const newSeats = [...selectedSeats, seatNumber];
      setSelectedSeats(newSeats);
      onSeatSelect(newSeats);
    }
  };

  useEffect(() => {
    // Reset selected seats when customer changes (only if customer is required, not for B2B)
    if (selectedCustomer !== null) {
      setSelectedSeats([]);
      onSeatSelect([]);
    }
  }, [selectedCustomer, onSeatSelect]);
  
  // Debug: للتأكد من أن نوع الباص محدد بشكل صحيح
  if (import.meta.env.DEV) {
    console.log('🚌 AdvancedSeatMap Debug:', {
      busTypeCode,
      busCapacity,
      busType,
      selectedCustomer,
      seatsCount: seats.length,
      reservedSeatsCount: reservedSeats.length
    });
  }

  // حساب الإحصائيات
  const totalSeats = seats.length;
  const reservedCount = reservedSeats.length;
  const availableCount = totalSeats - reservedCount;
  const occupancyRate = Math.round((reservedCount / totalSeats) * 100);

  return (
    <div className="space-y-4">
      {/* معلومات الباص */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <Bus className="w-6 h-6 text-blue-600" />
            <h3 className="text-lg font-bold text-gray-900">
              {busName || 'الحافلة'} - {busCapacity} مقعد
            </h3>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded-full"></div>
              <span className="text-gray-700">متاح: <strong>{availableCount}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              <span className="text-gray-700">محجوز: <strong>{reservedCount}</strong></span>
            </div>
            <div className="bg-white px-3 py-1 rounded-lg border">
              <span className="text-gray-700">الإشغال: <strong className="text-blue-600">{occupancyRate}%</strong></span>
            </div>
          </div>
        </div>

        {selectedSeats.length > 0 && (
          <div className="bg-white/50 rounded-lg p-3 border border-blue-100">
            <p className="text-sm">
              <span className="text-gray-600">المقاعد المحددة:</span>{' '}
              <span className="font-bold text-blue-600">{selectedSeats.join(', ')}</span>
              <span className="text-gray-500 mr-2">({selectedSeats.length} مقعد)</span>
              <span className="font-bold text-green-600 mr-2">
                | الإجمالي: {selectedSeats.length * 100} جنيه
              </span>
            </p>
          </div>
        )}

        {/* إظهار التحذير فقط إذا كان selectedCustomer مطلوباً (undefined) وليس null (B2B) */}
        {selectedCustomer === undefined && (
          <div className="flex items-center gap-2 mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertCircle className="w-4 h-4 text-yellow-600" />
            <p className="text-sm text-yellow-800">يرجى اختيار عميل أولاً قبل تحديد المقاعد</p>
          </div>
        )}
      </div>

      {/* خريطة المقاعد */}
      <div className="flex gap-6">
        {/* التخطيط */}
        <div className="flex-1">
          {busType === 'MB600' && (
            <Mercedes600Layout seats={seats} onSeatClick={handleSeatClick} />
          )}
          {busType === 'MB500' && (
            <Mercedes500Layout seats={seats} onSeatClick={handleSeatClick} />
          )}
          {busType === 'COAST' && (
            <CoasterLayout seats={seats} onSeatClick={handleSeatClick} />
          )}
          {busType === 'HIACE' && (
            <HiaceLayout seats={seats} onSeatClick={handleSeatClick} />
          )}
          {busType === 'MINI' && (
            <MinibusLayout seats={seats} onSeatClick={handleSeatClick} />
          )}
          {/* Fallback: إذا لم يطابق أي نوع، استخدم MB600 كافتراضي */}
          {!['MB600', 'MB500', 'COAST', 'HIACE', 'MINI'].includes(busType) && (
            <Mercedes600Layout seats={seats} onSeatClick={handleSeatClick} />
          )}
        </div>

        {/* Legend */}
        <div className="w-80">
          <SeatLegend />
        </div>
      </div>
    </div>
  );
};
