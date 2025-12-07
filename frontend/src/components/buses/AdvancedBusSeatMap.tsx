import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, 
  DollarSign,
  Armchair,
  Navigation,
  Shield,
  AlertCircle
} from 'lucide-react';

interface Seat {
  id: string;
  row: number;
  column: string;
  number: string;
  isAvailable: boolean;
  isSelected: boolean;
  isReserved: boolean;
  customerName?: string;
  customerId?: number;
  price?: number;
  type: 'regular' | 'vip' | 'wheelchair' | 'emergency';
}

interface AdvancedBusSeatMapProps {
  busType: 'mercedes' | 'coaster' | 'hiace' | 'minibus';
  reservedSeats?: Array<{
    seatNumber: string;
    customerId: number;
    customerName: string;
  }>;
  onSeatSelect: (seats: string[]) => void;
  selectedCustomer?: {
    id: number;
    name: string;
  };
}

export const AdvancedBusSeatMap = ({
  busType,
  reservedSeats = [],
  onSeatSelect,
  selectedCustomer
}: AdvancedBusSeatMapProps) => {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [hoveredSeat, setHoveredSeat] = useState<string | null>(null);
  const [totalPrice, setTotalPrice] = useState(0);

  // Bus configurations with realistic layouts
  const busLayouts = {
    mercedes: {
      name: 'Mercedes Sprinter 600',
      totalSeats: 50,
      rows: 13,
      seatsPerRow: [
        { row: 1, seats: ['A', 'B', null, 'D'] }, // Driver row with door
        { row: 2, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 3, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 4, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 5, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 6, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 7, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 8, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 9, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 10, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 11, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 12, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 13, seats: ['A', 'B', 'C', 'D', 'E'] } // Last row with 5 seats
      ],
      vipRows: [1, 2],
      emergencySeats: ['2A', '2D'],
      wheelchairSeats: ['3A'],
      priceRegular: 150,
      priceVip: 200,
    },
    coaster: {
      name: 'Toyota Coaster',
      totalSeats: 30,
      rows: 8,
      seatsPerRow: [
        { row: 1, seats: [null, 'B', null, 'D'] }, // Driver row
        { row: 2, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 3, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 4, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 5, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 6, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 7, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 8, seats: ['A', 'B', 'C', 'D'] }
      ],
      vipRows: [2],
      emergencySeats: ['2A', '2D'],
      wheelchairSeats: [],
      priceRegular: 100,
      priceVip: 150,
    },
    hiace: {
      name: 'Toyota HiAce',
      totalSeats: 14,
      rows: 4,
      seatsPerRow: [
        { row: 1, seats: ['A', null, 'C'] }, // Driver row
        { row: 2, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 3, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 4, seats: ['A', 'B', 'C', 'D'] }
      ],
      vipRows: [],
      emergencySeats: ['2A'],
      wheelchairSeats: [],
      priceRegular: 80,
      priceVip: 100,
    },
    minibus: {
      name: 'Mini Bus',
      totalSeats: 20,
      rows: 5,
      seatsPerRow: [
        { row: 1, seats: [null, 'B', null, 'D'] }, // Driver row
        { row: 2, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 3, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 4, seats: ['A', 'B', null, 'C', 'D'] },
        { row: 5, seats: ['A', 'B', 'C', 'D', 'E'] }
      ],
      vipRows: [],
      emergencySeats: ['2A', '2D'],
      wheelchairSeats: [],
      priceRegular: 60,
      priceVip: 80,
    }
  };

  const currentLayout = busLayouts[busType];

  useEffect(() => {
    generateSeats();
  }, [busType, reservedSeats]);

  useEffect(() => {
    // Calculate total price
    const price = selectedSeats.length * currentLayout.priceRegular;
    setTotalPrice(price);
  }, [selectedSeats, currentLayout]);

  const generateSeats = () => {
    const newSeats: Seat[] = [];
    
    currentLayout.seatsPerRow.forEach(({ row, seats: rowSeats }) => {
      rowSeats.forEach((column) => {
        if (column === null) return; // Skip aisle
        
        const seatNumber = `${row}${column}`;
        const reserved = reservedSeats.find(r => r.seatNumber === seatNumber);
        
        // Determine seat type
        let seatType: 'regular' | 'vip' | 'wheelchair' | 'emergency' = 'regular';
        if (currentLayout.vipRows.includes(row as never)) seatType = 'vip';
        if (currentLayout.emergencySeats.includes(seatNumber as never)) seatType = 'emergency';
        if (currentLayout.wheelchairSeats.includes(seatNumber as never)) seatType = 'wheelchair';
        
        newSeats.push({
          id: seatNumber,
          row,
          column,
          number: seatNumber,
          isAvailable: !reserved,
          isSelected: false,
          isReserved: !!reserved,
          customerName: reserved?.customerName,
          customerId: reserved?.customerId,
          price: seatType === 'vip' ? currentLayout.priceVip : currentLayout.priceRegular,
          type: seatType,
        });
      });
    });
    
    setSeats(newSeats);
  };

  const handleSeatClick = (seatId: string) => {
    const seat = seats.find(s => s.id === seatId);
    if (!seat || seat.isReserved) return;
    
    if (!selectedCustomer) {
      alert('يرجى اختيار عميل أولاً');
      return;
    }

    const updatedSeats = seats.map(s => {
      if (s.id === seatId) {
        return { ...s, isSelected: !s.isSelected };
      }
      return s;
    });

    setSeats(updatedSeats);
    
    const newSelectedSeats = updatedSeats
      .filter(s => s.isSelected)
      .map(s => s.number);
    
    setSelectedSeats(newSelectedSeats);
    onSeatSelect(newSelectedSeats);
  };

  const getSeatColor = (seat: Seat) => {
    if (seat.isSelected) return 'bg-green-500 hover:bg-green-600 text-white shadow-lg ring-2 ring-green-300';
    if (seat.isReserved) return 'bg-red-500 text-white cursor-not-allowed opacity-80';
    
    switch (seat.type) {
      case 'vip':
        return 'bg-gradient-to-br from-yellow-400 to-yellow-500 hover:from-yellow-500 hover:to-yellow-600 text-white shadow-md';
      case 'emergency':
        return 'bg-gradient-to-br from-orange-400 to-orange-500 hover:from-orange-500 hover:to-orange-600 text-white';
      case 'wheelchair':
        return 'bg-gradient-to-br from-blue-400 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white';
      default:
        return 'bg-gray-100 hover:bg-gray-200 border-2 border-gray-300 hover:border-gray-400';
    }
  };

  const getSeatIcon = (type: string) => {
    switch (type) {
      case 'vip':
        return <Shield className="w-3 h-3" />;
      case 'emergency':
        return <AlertCircle className="w-3 h-3" />;
      case 'wheelchair':
        return <Users className="w-3 h-3" />;
      default:
        return null;
    }
  };

  const renderSeat = (seat: Seat) => (
    <motion.button
      key={seat.id}
      whileHover={{ scale: seat.isReserved ? 1 : 1.1 }}
      whileTap={{ scale: seat.isReserved ? 1 : 0.95 }}
      onClick={() => handleSeatClick(seat.id)}
      onMouseEnter={() => setHoveredSeat(seat.id)}
      onMouseLeave={() => setHoveredSeat(null)}
      disabled={seat.isReserved}
      className={`
        relative w-12 h-12 rounded-lg flex flex-col items-center justify-center
        transition-all duration-200 cursor-pointer
        ${getSeatColor(seat)}
      `}
    >
      {getSeatIcon(seat.type) && (
        <div className="absolute top-0.5 right-0.5">
          {getSeatIcon(seat.type)}
        </div>
      )}
      <span className="text-xs font-bold">{seat.number}</span>
      {seat.type === 'vip' && (
        <span className="text-[8px]">VIP</span>
      )}
      
      <AnimatePresence>
        {hoveredSeat === seat.id && seat.isReserved && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 
                     bg-gray-900 text-white text-xs rounded-lg px-3 py-2 
                     whitespace-nowrap z-50 shadow-xl"
          >
            <div className="font-bold">{seat.customerName}</div>
            <div className="text-gray-300">محجوز</div>
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full">
              <div className="border-4 border-transparent border-t-gray-900"></div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  );

  const renderRow = (rowNumber: number) => {
    const rowConfig = currentLayout.seatsPerRow.find(r => r.row === rowNumber);
    if (!rowConfig) return null;
    
    return (
      <div key={rowNumber} className="flex items-center gap-2">
        <div className="w-8 text-center font-bold text-gray-600">
          {rowNumber}
        </div>
        <div className="flex gap-2">
          {rowConfig.seats.map((column, index) => {
            if (column === null) {
              // Render aisle
              return <div key={`aisle-${index}`} className="w-8" />;
            }
            const seat = seats.find(s => s.row === rowNumber && s.column === column);
            return seat ? renderSeat(seat) : null;
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
        <h3 className="text-2xl font-bold mb-2">{currentLayout.name}</h3>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <Armchair className="w-4 h-4" />
            <span>السعة: {currentLayout.totalSeats} مقعد</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            <span>المتاح: {seats.filter(s => !s.isReserved).length} مقعد</span>
          </div>
          {selectedSeats.length > 0 && (
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4" />
              <span>الإجمالي: {totalPrice} جنيه</span>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="bg-gray-50 p-4 border-b">
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gray-100 border-2 border-gray-300 rounded"></div>
            <span>متاح</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-green-500 rounded"></div>
            <span>محدد</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-red-500 rounded"></div>
            <span>محجوز</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-yellow-400 to-yellow-500 rounded"></div>
            <span>VIP</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-orange-400 to-orange-500 rounded"></div>
            <span>طوارئ</span>
          </div>
        </div>
      </div>

      {/* Bus Layout */}
      <div className="p-6">
        <div className="relative bg-gradient-to-b from-gray-100 to-gray-50 rounded-2xl p-8 border-4 border-gray-300">
          {/* Bus Front */}
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div className="bg-gray-700 text-white px-6 py-2 rounded-t-2xl flex items-center gap-2">
              <Navigation className="w-4 h-4" />
              <span className="text-xs font-bold">الأمام</span>
            </div>
          </div>

          {/* Driver Seat */}
          <div className="absolute top-4 left-4 bg-gray-800 text-white px-3 py-2 rounded-lg text-xs font-bold">
            السائق
          </div>

          {/* Door Indicator */}
          <div className="absolute top-16 right-4 bg-blue-500 text-white px-3 py-2 rounded-lg text-xs font-bold">
            باب
          </div>

          {/* Seats Grid */}
          <div className="space-y-3 mt-12">
            {Array.from({ length: currentLayout.rows }, (_, i) => i + 1).map(renderRow)}
          </div>

          {/* Bus Back */}
          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2">
            <div className="bg-gray-700 text-white px-6 py-2 rounded-b-2xl text-xs font-bold">
              الخلف
            </div>
          </div>
        </div>
      </div>

      {/* Selected Seats Summary */}
      <AnimatePresence>
        {selectedSeats.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-green-50 border-t-2 border-green-200 p-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-bold text-green-800 mb-2">المقاعد المحددة</h4>
                <div className="flex flex-wrap gap-2">
                  {selectedSeats.map(seat => (
                    <span key={seat} className="px-3 py-1 bg-green-200 text-green-800 rounded-lg text-sm font-bold">
                      {seat}
                    </span>
                  ))}
                </div>
                {selectedCustomer && (
                  <p className="text-sm text-green-600 mt-2">
                    العميل: <span className="font-bold">{selectedCustomer.name}</span>
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">عدد المقاعد</p>
                <p className="text-2xl font-bold text-green-800">{selectedSeats.length}</p>
                <p className="text-sm text-gray-600 mt-2">الإجمالي</p>
                <p className="text-2xl font-bold text-green-800">{totalPrice} جنيه</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
