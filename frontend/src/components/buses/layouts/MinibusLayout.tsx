/**
 * Minibus Layout Component
 * تخطيط مينى باص - 15 مقعد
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

interface MinibusLayoutProps {
  seats: Seat[];
  onSeatClick?: (seatNumber: string) => void;
}

export const MinibusLayout = ({ seats, onSeatClick }: MinibusLayoutProps) => {
  const getSeat = (seatNumber: string) => {
    return seats.find(s => s.seatNumber === seatNumber) || {
      seatNumber,
      status: 'available' as const,
      isVip: false,
    };
  };

  return (
    <div className="bg-gradient-to-b from-cyan-50 to-gray-50 rounded-2xl p-5 shadow-2xl border-2 border-cyan-200 max-w-sm mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-gray-700 to-gray-600 rounded-t-3xl p-3 mb-3 shadow-lg">
        <div className="flex items-center justify-between text-white text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></div>
            <span className="font-bold">مينى باص</span>
          </div>
          <div className="flex items-center gap-1">
            <Armchair className="w-3 h-3" />
            <span>15 مقعد</span>
          </div>
        </div>
      </div>

      <div className="space-y-2">
        {/* Row 0: Driver + 2 seats */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-cyan-300">
          <div className="w-10 h-10 bg-gradient-to-br from-gray-800 to-gray-700 rounded-lg flex items-center justify-center text-white text-xs font-bold shadow-md">
            🚗
          </div>
          <div className="flex-1 h-10 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded text-center text-[10px] text-gray-400 flex items-center justify-center">
            الممر
          </div>
          <div className="flex gap-2">
            <SeatCell {...getSeat('1A')} onClick={() => onSeatClick?.('1A')} />
            <SeatCell {...getSeat('1B')} onClick={() => onSeatClick?.('1B')} />
          </div>
        </div>

        {/* Row 1: Door + 4 seats */}
        <div className="py-2 border-y-2 border-dashed border-cyan-300">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-400 to-cyan-500 rounded-lg flex items-center justify-center text-white shadow-md">
              <DoorOpen className="w-5 h-5" />
            </div>
            <div className="text-xs text-gray-600 font-bold">← الباب الجانبي</div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-2">
              <SeatCell {...getSeat('2A')} onClick={() => onSeatClick?.('2A')} />
              <SeatCell {...getSeat('2B')} onClick={() => onSeatClick?.('2B')} />
            </div>
            <div className="flex-1 h-12 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded"></div>
            <div className="flex gap-2">
              <SeatCell {...getSeat('2C')} onClick={() => onSeatClick?.('2C')} />
              <SeatCell {...getSeat('2D')} onClick={() => onSeatClick?.('2D')} />
            </div>
          </div>
        </div>

        {/* Rows 2-3: Regular 2+2 */}
        {[2, 3].map((row) => {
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

        {/* Row 4: Last row - 1 seat */}
        <div className="flex items-center justify-center gap-2 pt-2 border-t-2 border-dashed border-cyan-300">
          <SeatCell {...getSeat('5A')} onClick={() => onSeatClick?.('5A')} />
        </div>

        {/* Footer */}
        <div className="bg-gradient-to-r from-gray-700 to-gray-600 rounded-b-3xl p-2 mt-3 shadow-lg">
          <div className="text-center text-white text-xs font-bold">النهاية</div>
        </div>
      </div>
    </div>
  );
};
