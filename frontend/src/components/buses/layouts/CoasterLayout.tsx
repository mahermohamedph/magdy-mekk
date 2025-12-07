/**
 * Coaster Layout Component
 * تخطيط كوستر - 27 مقعد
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

interface CoasterLayoutProps {
  seats: Seat[];
  onSeatClick?: (seatNumber: string) => void;
}

export const CoasterLayout = ({ seats, onSeatClick }: CoasterLayoutProps) => {
  const getSeat = (seatNumber: string) => {
    return seats.find(s => s.seatNumber === seatNumber) || {
      seatNumber,
      status: 'available' as const,
      isVip: false,
    };
  };

  return (
    <div className="bg-gradient-to-b from-teal-50 to-gray-50 rounded-2xl p-6 shadow-2xl border-2 border-teal-200 max-w-md mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-700 to-gray-600 rounded-t-3xl p-3 mb-3 shadow-lg">
        <div className="flex items-center justify-between text-white text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-teal-400 rounded-full animate-pulse"></div>
            <span className="font-bold">كوستر</span>
          </div>
          <div className="flex items-center gap-1">
            <Armchair className="w-3 h-3" />
            <span>27 مقعد</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {/* Row 0: Driver + Door + 2 seats */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-teal-300">
          <div className="flex gap-2">
            <div className="w-10 h-10 bg-gradient-to-br from-gray-800 to-gray-700 rounded-lg flex items-center justify-center text-white text-[10px] font-bold shadow-md">
              🚗
            </div>
          </div>
          <div className="flex-1 h-10 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded text-center text-[10px] text-gray-400 flex items-center justify-center">
            الممر
          </div>
          <div className="flex gap-2 items-center">
            <SeatCell {...getSeat('1A')} onClick={() => onSeatClick?.('1A')} />
            <SeatCell {...getSeat('1B')} onClick={() => onSeatClick?.('1B')} />
            <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-teal-500 rounded-lg flex items-center justify-center text-white shadow-md">
              <DoorOpen className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Rows 1-6: Regular 2+2 */}
        {[1, 2, 3, 4, 5, 6].map((row) => {
          const baseNum = row + 1;
          return (
            <div key={row} className="flex items-center justify-between gap-2">
              <div className="flex gap-2">
                <SeatCell {...getSeat(`${baseNum}A`)} onClick={() => onSeatClick?.(`${baseNum}A`)} />
                <SeatCell {...getSeat(`${baseNum}B`)} onClick={() => onSeatClick?.(`${baseNum}B`)} />
              </div>
              <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded"></div>
              <div className="flex gap-2">
                <SeatCell {...getSeat(`${baseNum}C`)} onClick={() => onSeatClick?.(`${baseNum}C`)} />
                <SeatCell {...getSeat(`${baseNum}D`)} onClick={() => onSeatClick?.(`${baseNum}D`)} />
              </div>
            </div>
          );
        })}

        {/* Row 7: Last row - 3 seats */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t-2 border-dashed border-teal-300">
          <div className="flex gap-2">
            <SeatCell {...getSeat('8A')} onClick={() => onSeatClick?.('8A')} />
            <SeatCell {...getSeat('8B')} onClick={() => onSeatClick?.('8B')} />
          </div>
          <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded"></div>
          <div className="flex gap-2">
            <SeatCell {...getSeat('8C')} onClick={() => onSeatClick?.('8C')} />
            <div className="w-12"></div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gradient-to-r from-gray-700 to-gray-600 rounded-b-3xl p-2 mt-3 shadow-lg">
          <div className="text-center text-white text-xs font-bold">النهاية</div>
        </div>
      </div>
    </div>
  );
};
