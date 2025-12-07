/**
 * Mercedes 600 Layout Component
 * تخطيط حافلة مرسيدس 600 - 50 مقعد
 * السائق على الشمال، بابان على اليمين
 */

import { SeatCell } from '../SeatCell';
import { Armchair, DoorOpen } from 'lucide-react';

interface Seat {
  seatNumber: string;
  status: 'available' | 'reserved' | 'disabled' | 'selected';
  isVip?: boolean;
  price?: number;
  customerName?: string;
}

interface Mercedes600LayoutProps {
  seats: Seat[];
  onSeatClick?: (seatNumber: string) => void;
}

export const Mercedes600Layout = ({ seats, onSeatClick }: Mercedes600LayoutProps) => {
  const getSeat = (seatNumber: string) => {
    return seats.find(s => s.seatNumber === seatNumber) || {
      seatNumber,
      status: 'available' as const,
      isVip: false,
    };
  };

  return (
    <div className="bg-gradient-to-b from-blue-50 to-gray-50 rounded-2xl p-6 shadow-2xl border-2 border-blue-200">
      {/* Bus Header - Front */}
      <div className="bg-gradient-to-r from-gray-700 to-gray-600 rounded-t-3xl p-4 mb-4 shadow-lg">
        <div className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-400 rounded-full animate-pulse"></div>
            <span className="font-bold text-sm">مرسيدس 600</span>
          </div>
          <div className="flex items-center gap-2">
            <Armchair className="w-4 h-4" />
            <span className="text-sm">50 مقعد</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {/* Row 0: Front Door + 2 seats on right, Driver on left */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b-2 border-dashed border-blue-300">
          {/* Right side: Front Door + 2 seats */}
          <div className="flex gap-2 items-center">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-500 rounded-lg flex items-center justify-center text-white shadow-md border-2 border-blue-600">
              <DoorOpen className="w-6 h-6" />
            </div>
            <SeatCell {...getSeat('1A')} onClick={() => onSeatClick?.('1A')} />
            <SeatCell {...getSeat('1B')} onClick={() => onSeatClick?.('1B')} />
          </div>

          {/* Center: Aisle */}
          <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded flex items-center justify-center">
            <span className="text-gray-400 text-xs font-bold">← الممر →</span>
          </div>

          {/* Left side: Driver */}
          <div className="flex gap-2">
            <div className="w-2"></div> {/* Spacer */}
            <div className="w-12 h-12 bg-gradient-to-br from-gray-800 to-gray-700 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-md border-2 border-gray-600">
              <div className="text-center">
                <div>🚗</div>
                <div className="text-[8px]">سائق</div>
              </div>
            </div>
          </div>
        </div>

        {/* Rows 1-5: Regular seats (2+2) */}
        {[1, 2, 3, 4, 5].map((row) => {
          const baseNum = row + 1;
          return (
            <div key={row} className="flex items-center justify-between gap-2">
              {/* Right side: 2 seats */}
              <div className="flex gap-2">
                <SeatCell {...getSeat(`${baseNum}A`)} onClick={() => onSeatClick?.(`${baseNum}A`)} />
                <SeatCell {...getSeat(`${baseNum}B`)} onClick={() => onSeatClick?.(`${baseNum}B`)} />
              </div>

              {/* Center: Aisle */}
              <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded"></div>

              {/* Left side: 2 seats */}
              <div className="flex gap-2">
                <SeatCell {...getSeat(`${baseNum}C`)} onClick={() => onSeatClick?.(`${baseNum}C`)} />
                <SeatCell {...getSeat(`${baseNum}D`)} onClick={() => onSeatClick?.(`${baseNum}D`)} />
              </div>
            </div>
          );
        })}

        {/* Row 6-7: Middle Door + Bathroom Area */}
        <div className="py-2 border-y-2 border-dashed border-blue-300 space-y-2">
          {/* Row 6: Door + Bathroom */}
          <div className="flex items-center justify-between gap-2">
            {/* Right side: Door + Bathroom */}
            <div className="flex gap-2 items-center">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-blue-500 rounded flex items-center justify-center text-white shadow-md border-2 border-blue-600">
                <DoorOpen className="w-5 h-5" />
              </div>
              <div className="w-12 h-12 bg-gradient-to-br from-gray-600 to-gray-700 rounded flex items-center justify-center text-white shadow-md border-2 border-gray-600">
                <div className="text-xs">🚽</div>
              </div>
              <SeatCell {...getSeat('7A')} onClick={() => onSeatClick?.('7A')} />
            </div>

            {/* Center: Aisle */}
            <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded flex items-center justify-center">
              <span className="text-gray-400 text-xs font-bold">← باب خلفي + حمام →</span>
            </div>

            {/* Left side: 2 seats */}
            <div className="flex gap-2">
              <SeatCell {...getSeat('7B')} onClick={() => onSeatClick?.('7B')} />
              <SeatCell {...getSeat('7C')} onClick={() => onSeatClick?.('7C')} />
            </div>
          </div>

          {/* Row 7: Regular seats */}
          <div className="flex items-center justify-between gap-2">
            {/* Right side: 2 seats */}
            <div className="flex gap-2">
              <SeatCell {...getSeat('8A')} onClick={() => onSeatClick?.('8A')} />
              <SeatCell {...getSeat('8B')} onClick={() => onSeatClick?.('8B')} />
            </div>

            {/* Center: Aisle */}
            <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded"></div>

            {/* Left side: 2 seats */}
            <div className="flex gap-2">
              <SeatCell {...getSeat('8C')} onClick={() => onSeatClick?.('8C')} />
              <SeatCell {...getSeat('8D')} onClick={() => onSeatClick?.('8D')} />
            </div>
          </div>
        </div>

        {/* Rows 8-11: Regular seats */}
        {[8, 9, 10, 11].map((row) => {
          const baseNum = row + 1;
          return (
            <div key={row} className="flex items-center justify-between gap-2">
              {/* Right side: 2 seats */}
              <div className="flex gap-2">
                <SeatCell {...getSeat(`${baseNum}A`)} onClick={() => onSeatClick?.(`${baseNum}A`)} />
                <SeatCell {...getSeat(`${baseNum}B`)} onClick={() => onSeatClick?.(`${baseNum}B`)} />
              </div>

              {/* Center: Aisle */}
              <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded"></div>

              {/* Left side: 2 seats */}
              <div className="flex gap-2">
                <SeatCell {...getSeat(`${baseNum}C`)} onClick={() => onSeatClick?.(`${baseNum}C`)} />
                <SeatCell {...getSeat(`${baseNum}D`)} onClick={() => onSeatClick?.(`${baseNum}D`)} />
              </div>
            </div>
          );
        })}

        {/* Row 12: Last row */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t-2 border-dashed border-blue-300">
          {/* Right side: 2 seats */}
          <div className="flex gap-2">
            <SeatCell {...getSeat('13A')} onClick={() => onSeatClick?.('13A')} />
            <SeatCell {...getSeat('13B')} onClick={() => onSeatClick?.('13B')} />
          </div>

          {/* Center: Aisle */}
          <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded"></div>

          {/* Left side: 2 seats */}
          <div className="flex gap-2">
            <SeatCell {...getSeat('13C')} onClick={() => onSeatClick?.('13C')} />
            <SeatCell {...getSeat('13D')} onClick={() => onSeatClick?.('13D')} />
          </div>
        </div>
      </div>
    </div>
  );
};
