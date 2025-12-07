import { useState, useEffect } from 'react';
import { Users } from 'lucide-react';
import toast from 'react-hot-toast';

interface Seat {
  seatNumber: string;
  row: number;
  column: string;
  isAvailable: boolean;
  isSelected: boolean;
  customerId?: number;
  customerName?: string;
  isDriverSeat?: boolean;
  isDoor?: boolean;
  isWheelchair?: boolean;
}

interface BusSeatMapProps {
  busType: 'mercedes' | 'coaster' | 'hiace' | 'minibus';
  capacity: number;
  reservedSeats?: { seatNumber: string; customerId: number; customerName: string }[];
  onSeatSelect: (seats: string[]) => void;
  selectedCustomer?: { id: number; name: string };
}

export const BusSeatMap = ({ 
  busType, 
  capacity, 
  reservedSeats = [], 
  onSeatSelect,
  selectedCustomer 
}: BusSeatMapProps) => {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [hoveredSeat, setHoveredSeat] = useState<string | null>(null);

  // Bus configurations based on real models
  const busConfigs = {
    mercedes: {
      name: 'Mercedes 600',
      capacity: 49,
      rows: 13,
      layout: '2+2', // 2 seats + aisle + 2 seats
      wheelchairSeats: ['1A', '1D'],
      lastRowSeats: 5, // Last row has 5 seats
    },
    coaster: {
      name: 'Toyota Coaster',
      capacity: 30,
      rows: 8,
      layout: '2+2',
      wheelchairSeats: ['1A'],
      lastRowSeats: 4,
    },
    hiace: {
      name: 'Toyota HiAce',
      capacity: 14,
      rows: 4,
      layout: '2+1+1', // 2 + aisle + 1 + 1
      wheelchairSeats: [],
      lastRowSeats: 4,
    },
    minibus: {
      name: 'Mini Bus',
      capacity: 20,
      rows: 5,
      layout: '2+2',
      wheelchairSeats: [],
      lastRowSeats: 4,
    },
  };

  const config = busConfigs[busType];

  useEffect(() => {
    generateSeats();
  }, [busType, capacity, reservedSeats]);

  const generateSeats = () => {
    const newSeats: Seat[] = [];
    const columns = busType === 'hiace' ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D'];
    let seatCount = 0;

    // Generate regular rows
    for (let row = 1; row <= config.rows - 1; row++) {
      for (const column of columns) {
        if (seatCount >= capacity) break;
        
        // Skip aisle space
        if (busType === 'mercedes' || busType === 'coaster') {
          if (row === 1 && column === 'B') continue; // Door space
        }

        const seatNumber = `${row}${column}`;
        const reserved = reservedSeats.find(r => r.seatNumber === seatNumber);
        
        newSeats.push({
          seatNumber,
          row,
          column,
          isAvailable: !reserved,
          isSelected: false,
          customerId: reserved?.customerId,
          customerName: reserved?.customerName,
          isWheelchair: (config.wheelchairSeats as readonly string[]).includes(seatNumber),
          isDoor: row === 1 && column === 'B',
        });
        
        seatCount++;
      }
    }

    // Generate last row (usually has 5 seats)
    const lastRow = config.rows;
    const lastRowColumns = ['A', 'B', 'C', 'D', 'E'];
    for (let i = 0; i < config.lastRowSeats && seatCount < capacity; i++) {
      const column = lastRowColumns[i];
      const seatNumber = `${lastRow}${column}`;
      const reserved = reservedSeats.find(r => r.seatNumber === seatNumber);
      
      newSeats.push({
        seatNumber,
        row: lastRow,
        column,
        isAvailable: !reserved,
        isSelected: false,
        customerId: reserved?.customerId,
        customerName: reserved?.customerName,
      });
      
      seatCount++;
    }

    setSeats(newSeats);
  };

  const handleSeatClick = (seatNumber: string) => {
    const seat = seats.find(s => s.seatNumber === seatNumber);
    
    if (!seat) return;
    
    if (!seat.isAvailable && !seat.isSelected) {
      toast.error(`المقعد ${seatNumber} محجوز بالفعل لـ ${seat.customerName}`);
      return;
    }

    if (!selectedCustomer) {
      toast.error('يرجى اختيار عميل أولاً');
      return;
    }

    const newSeats = seats.map(s => {
      if (s.seatNumber === seatNumber) {
        return { ...s, isSelected: !s.isSelected };
      }
      return s;
    });

    setSeats(newSeats);

    const newSelectedSeats = newSeats
      .filter(s => s.isSelected)
      .map(s => s.seatNumber);
    
    setSelectedSeats(newSelectedSeats);
    onSeatSelect(newSelectedSeats);
  };

  const getSeatColor = (seat: Seat) => {
    if (seat.isDoor) return 'bg-transparent';
    if (seat.isDriverSeat) return 'bg-gray-800 text-white cursor-not-allowed';
    if (seat.isSelected) return 'bg-green-500 text-white hover:bg-green-600';
    if (!seat.isAvailable) return 'bg-red-500 text-white cursor-not-allowed';
    if (seat.isWheelchair) return 'bg-blue-100 hover:bg-blue-200 border-2 border-blue-500';
    return 'bg-gray-100 hover:bg-gray-200 border-2 border-gray-300';
  };

  const renderSeat = (seat: Seat) => {
    if (seat.isDoor) {
      return (
        <div key={`door-${seat.row}`} className="w-12 h-12 flex items-center justify-center">
          <span className="text-xs text-gray-400">باب</span>
        </div>
      );
    }

    return (
      <button
        key={seat.seatNumber}
        onClick={() => handleSeatClick(seat.seatNumber)}
        onMouseEnter={() => setHoveredSeat(seat.seatNumber)}
        onMouseLeave={() => setHoveredSeat(null)}
        disabled={!seat.isAvailable && !seat.isSelected}
        className={`
          relative w-12 h-12 rounded-lg flex items-center justify-center
          transition-all duration-200 transform hover:scale-105
          ${getSeatColor(seat)}
          ${seat.isSelected ? 'ring-2 ring-green-300' : ''}
        `}
      >
        {seat.isWheelchair && (
          <Users className="w-4 h-4 absolute top-0 right-0 text-blue-600" />
        )}
        <span className="text-xs font-bold">{seat.seatNumber}</span>
        
        {hoveredSeat === seat.seatNumber && !seat.isAvailable && (
          <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-10">
            {seat.customerName}
          </div>
        )}
      </button>
    );
  };

  const renderRow = (rowNumber: number) => {
    const rowSeats = seats.filter(s => s.row === rowNumber);
    const isLastRow = rowNumber === config.rows;
    
    return (
      <div key={rowNumber} className="flex items-center gap-2 justify-center">
        <span className="text-sm font-bold text-gray-600 w-6">{rowNumber}</span>
        
        <div className={`flex gap-2 ${isLastRow ? 'gap-1' : ''}`}>
          {/* Left seats */}
          {rowSeats.filter(s => s.column === 'A' || s.column === 'B').map(renderSeat)}
          
          {/* Aisle */}
          {!isLastRow && <div className="w-8" />}
          
          {/* Right seats */}
          {rowSeats.filter(s => s.column === 'C' || s.column === 'D').map(renderSeat)}
          
          {/* Extra seat in last row */}
          {isLastRow && rowSeats.filter(s => s.column === 'E').map(renderSeat)}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="mb-6">
        <h3 className="text-xl font-bold mb-2">{config.name}</h3>
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-2">
            <div className="w-4 h-4 bg-gray-100 border-2 border-gray-300 rounded"></div>
            متاح
          </span>
          <span className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded"></div>
            محدد
          </span>
          <span className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded"></div>
            محجوز
          </span>
          <span className="flex items-center gap-2">
            <div className="w-4 h-4 bg-blue-100 border-2 border-blue-500 rounded"></div>
            كرسي متحرك
          </span>
        </div>
      </div>

      {/* Bus Layout */}
      <div className="relative bg-gradient-to-b from-gray-50 to-gray-100 rounded-xl p-6 border-4 border-gray-300">
        {/* Driver area */}
        <div className="absolute top-2 left-2 bg-gray-800 text-white rounded px-3 py-1 text-xs">
          السائق
        </div>
        
        {/* Front of bus */}
        <div className="mb-4 text-center">
          <div className="inline-block bg-gray-300 rounded-t-full px-8 py-2">
            <span className="text-xs font-bold text-gray-600">الأمام</span>
          </div>
        </div>

        {/* Seats */}
        <div className="space-y-3">
          {Array.from({ length: config.rows }, (_, i) => i + 1).map(renderRow)}
        </div>

        {/* Back of bus */}
        <div className="mt-4 text-center">
          <div className="inline-block bg-gray-300 rounded-b-lg px-8 py-2">
            <span className="text-xs font-bold text-gray-600">الخلف</span>
          </div>
        </div>
      </div>

      {/* Selected seats summary */}
      {selectedSeats.length > 0 && (
        <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-green-800">المقاعد المحددة:</h4>
              <p className="text-sm text-green-600 mt-1">
                {selectedSeats.join(', ')} ({selectedSeats.length} مقعد)
              </p>
              {selectedCustomer && (
                <p className="text-sm text-green-600 mt-1">
                  للعميل: {selectedCustomer.name}
                </p>
              )}
            </div>
            <button
              onClick={() => {
                setSeats(seats.map(s => ({ ...s, isSelected: false })));
                setSelectedSeats([]);
                onSeatSelect([]);
              }}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
            >
              إلغاء التحديد
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
