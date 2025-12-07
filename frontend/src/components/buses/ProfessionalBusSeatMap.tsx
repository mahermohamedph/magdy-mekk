import { useState, useEffect } from 'react';
import { 
  Users, 
  DollarSign,
  Armchair,
  Navigation,
  Shield,
  AlertCircle,
  Bus,
  Info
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
  type: 'regular' | 'vip' | 'wheelchair' | 'emergency' | 'driver' | 'door';
}

interface ProfessionalBusSeatMapProps {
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

export const ProfessionalBusSeatMap = ({
  busType,
  reservedSeats = [],
  onSeatSelect,
  selectedCustomer
}: ProfessionalBusSeatMapProps) => {
  const [seats, setSeats] = useState<Seat[]>([]);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [hoveredSeat, setHoveredSeat] = useState<string | null>(null);
  const [totalPrice, setTotalPrice] = useState(0);

  // Realistic bus configurations
  const busLayouts = {
    mercedes: {
      name: 'Mercedes Sprinter 600',
      arabicName: 'مرسيدس سبرينتر 600',
      totalSeats: 50,
      rows: 13,
      layout: [
        // Row 1 - Driver area
        [
          { type: 'driver', label: 'السائق' },
          null,
          { type: 'door', label: 'باب' },
          null
        ],
        // Row 2-12 - Regular seats (2+2 configuration)
        ...Array(11).fill(null).map((_, i) => [
          { id: `${i + 2}A`, type: i === 0 ? 'vip' : 'regular' },
          { id: `${i + 2}B`, type: i === 0 ? 'vip' : 'regular' },
          null, // Aisle
          { id: `${i + 2}C`, type: i === 0 ? 'vip' : 'regular' },
          { id: `${i + 2}D`, type: i === 0 ? 'vip' : 'regular' }
        ]),
        // Row 13 - Back row (5 seats)
        [
          { id: '13A', type: 'regular' },
          { id: '13B', type: 'regular' },
          { id: '13C', type: 'regular' },
          { id: '13D', type: 'regular' },
          { id: '13E', type: 'regular' }
        ]
      ],
      priceRegular: 150,
      priceVip: 250,
      emergencySeats: ['2A', '2D'],
      wheelchairSeats: ['3A']
    },
    coaster: {
      name: 'Toyota Coaster',
      arabicName: 'تويوتا كوستر',
      totalSeats: 30,
      rows: 8,
      layout: [
        // Row 1 - Driver area
        [
          { type: 'driver', label: 'السائق' },
          null,
          { type: 'door', label: 'باب' },
          null
        ],
        // Row 2-7 - Regular seats
        ...Array(6).fill(null).map((_, i) => [
          { id: `${i + 2}A`, type: 'regular' },
          { id: `${i + 2}B`, type: 'regular' },
          null, // Aisle
          { id: `${i + 2}C`, type: 'regular' },
          { id: `${i + 2}D`, type: 'regular' }
        ]),
        // Row 8 - Back row
        [
          { id: '8A', type: 'regular' },
          { id: '8B', type: 'regular' },
          { id: '8C', type: 'regular' },
          { id: '8D', type: 'regular' }
        ]
      ],
      priceRegular: 100,
      priceVip: 150,
      emergencySeats: ['2A', '2D'],
      wheelchairSeats: []
    },
    hiace: {
      name: 'Toyota HiAce',
      arabicName: 'تويوتا هايس',
      totalSeats: 14,
      rows: 4,
      layout: [
        // Row 1 - Driver area
        [
          { type: 'driver', label: 'السائق' },
          { type: 'door', label: 'باب' },
          null,
          { id: '1C', type: 'regular' }
        ],
        // Row 2-3
        ...Array(2).fill(null).map((_, i) => [
          { id: `${i + 2}A`, type: 'regular' },
          { id: `${i + 2}B`, type: 'regular' },
          null,
          { id: `${i + 2}C`, type: 'regular' },
          { id: `${i + 2}D`, type: 'regular' }
        ]),
        // Row 4 - Back row
        [
          { id: '4A', type: 'regular' },
          { id: '4B', type: 'regular' },
          { id: '4C', type: 'regular' },
          { id: '4D', type: 'regular' }
        ]
      ],
      priceRegular: 80,
      priceVip: 100,
      emergencySeats: [],
      wheelchairSeats: []
    },
    minibus: {
      name: 'Mini Bus',
      arabicName: 'ميني باص',
      totalSeats: 20,
      rows: 5,
      layout: [
        // Row 1 - Driver area
        [
          { type: 'driver', label: 'السائق' },
          null,
          { type: 'door', label: 'باب' },
          null
        ],
        // Row 2-4
        ...Array(3).fill(null).map((_, i) => [
          { id: `${i + 2}A`, type: 'regular' },
          { id: `${i + 2}B`, type: 'regular' },
          null,
          { id: `${i + 2}C`, type: 'regular' },
          { id: `${i + 2}D`, type: 'regular' }
        ]),
        // Row 5 - Back row
        [
          { id: '5A', type: 'regular' },
          { id: '5B', type: 'regular' },
          { id: '5C', type: 'regular' },
          { id: '5D', type: 'regular' },
          { id: '5E', type: 'regular' }
        ]
      ],
      priceRegular: 60,
      priceVip: 80,
      emergencySeats: [],
      wheelchairSeats: []
    }
  };

  const currentLayout = busLayouts[busType];

  useEffect(() => {
    generateSeats();
  }, [busType, reservedSeats]);

  useEffect(() => {
    const price = selectedSeats.length * currentLayout.priceRegular;
    setTotalPrice(price);
  }, [selectedSeats, currentLayout]);

  const generateSeats = () => {
    const newSeats: Seat[] = [];
    
    currentLayout.layout.forEach((row, rowIndex) => {
      row.forEach((seatConfig: any) => {
        if (!seatConfig || !seatConfig.id) return;
        
        const reserved = reservedSeats.find(r => r.seatNumber === seatConfig.id);
        const isEmergency = currentLayout.emergencySeats.includes(seatConfig.id as never);
        const isWheelchair = currentLayout.wheelchairSeats.includes(seatConfig.id as never);
        
        let seatType = seatConfig.type || 'regular';
        if (isEmergency) seatType = 'emergency';
        if (isWheelchair) seatType = 'wheelchair';
        
        newSeats.push({
          id: seatConfig.id,
          row: rowIndex + 1,
          column: (seatConfig.id as string).slice(-1),
          number: seatConfig.id,
          isAvailable: !reserved,
          isSelected: false,
          isReserved: !!reserved,
          customerName: reserved?.customerName,
          customerId: reserved?.customerId,
          price: seatType === 'vip' ? currentLayout.priceVip : currentLayout.priceRegular,
          type: seatType as any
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

  const getSeatStyle = (seat: Seat) => {
    let baseStyle = 'relative w-14 h-14 rounded-xl flex flex-col items-center justify-center transition-all duration-200 cursor-pointer transform hover:scale-105 ';
    
    if (seat.isSelected) {
      return baseStyle + 'bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg ring-2 ring-green-300 scale-105';
    }
    if (seat.isReserved) {
      return baseStyle + 'bg-gradient-to-br from-red-500 to-red-600 text-white cursor-not-allowed opacity-80';
    }
    
    switch (seat.type) {
      case 'vip':
        return baseStyle + 'bg-gradient-to-br from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-white shadow-md border-2 border-amber-300';
      case 'emergency':
        return baseStyle + 'bg-gradient-to-br from-orange-400 to-orange-500 hover:from-orange-500 hover:to-orange-600 text-white border-2 border-orange-300';
      case 'wheelchair':
        return baseStyle + 'bg-gradient-to-br from-blue-400 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white border-2 border-blue-300';
      default:
        return baseStyle + 'bg-white hover:bg-gray-50 border-2 border-gray-300 hover:border-gray-400 text-gray-700';
    }
  };

  const renderSeatOrSpace = (seatConfig: any, rowIndex: number, colIndex: number) => {
    if (!seatConfig) {
      // Aisle space
      return <div key={`aisle-${rowIndex}-${colIndex}`} className="w-8" />;
    }
    
    if (seatConfig.type === 'driver') {
      return (
        <div key="driver" className="w-14 h-14 bg-gray-800 text-white rounded-xl flex items-center justify-center">
          <div className="text-center">
            <Bus className="w-5 h-5 mx-auto mb-1" />
            <span className="text-[10px] font-bold">{seatConfig.label}</span>
          </div>
        </div>
      );
    }
    
    if (seatConfig.type === 'door') {
      return (
        <div key="door" className="w-14 h-14 bg-blue-500 text-white rounded-xl flex items-center justify-center">
          <span className="text-xs font-bold">{seatConfig.label}</span>
        </div>
      );
    }
    
    const seat = seats.find(s => s.id === seatConfig.id);
    if (!seat) return null;
    
    return (
      <button
        key={seat.id}
        onClick={() => handleSeatClick(seat.id)}
        onMouseEnter={() => setHoveredSeat(seat.id)}
        onMouseLeave={() => setHoveredSeat(null)}
        disabled={seat.isReserved}
        className={getSeatStyle(seat)}
      >
        {seat.type === 'vip' && (
          <Shield className="w-3 h-3 absolute top-1 right-1" />
        )}
        {seat.type === 'emergency' && (
          <AlertCircle className="w-3 h-3 absolute top-1 right-1" />
        )}
        {seat.type === 'wheelchair' && (
          <Users className="w-3 h-3 absolute top-1 right-1" />
        )}
        <span className="text-xs font-bold">{seat.number}</span>
        {seat.type === 'vip' && (
          <span className="text-[8px]">VIP</span>
        )}
        
        {hoveredSeat === seat.id && seat.isReserved && (
          <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 whitespace-nowrap z-50 shadow-xl">
            <div className="font-bold">{seat.customerName}</div>
            <div className="text-gray-300">محجوز</div>
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full">
              <div className="border-4 border-transparent border-t-gray-900"></div>
            </div>
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-2xl font-bold mb-1">{currentLayout.arabicName}</h3>
            <p className="text-sm opacity-90">{currentLayout.name}</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 mb-2">
              <Armchair className="w-5 h-5" />
              <span className="text-lg font-bold">{currentLayout.totalSeats} مقعد</span>
            </div>
            <div className="text-sm opacity-90">
              متاح: {seats.filter(s => !s.isReserved).length} مقعد
            </div>
          </div>
        </div>
      </div>

      {/* Price Info */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-gray-600" />
              <span className="text-sm">عادي: <span className="font-bold">{currentLayout.priceRegular} جنيه</span></span>
            </div>
            {currentLayout.priceVip && (
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-amber-600" />
                <span className="text-sm">VIP: <span className="font-bold">{currentLayout.priceVip} جنيه</span></span>
              </div>
            )}
          </div>
          {selectedSeats.length > 0 && (
            <div className="bg-green-100 px-4 py-2 rounded-lg">
              <span className="text-sm text-green-700">الإجمالي: </span>
              <span className="text-lg font-bold text-green-800">{totalPrice} جنيه</span>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white px-6 py-4 border-b">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-white border-2 border-gray-300 rounded"></div>
            <span>متاح</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-gradient-to-br from-green-500 to-green-600 rounded"></div>
            <span>محدد</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-gradient-to-br from-red-500 to-red-600 rounded"></div>
            <span>محجوز</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-gradient-to-br from-amber-400 to-amber-500 rounded"></div>
            <span>VIP</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-gradient-to-br from-orange-400 to-orange-500 rounded"></div>
            <span>طوارئ</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 bg-gradient-to-br from-blue-400 to-blue-500 rounded"></div>
            <span>كرسي متحرك</span>
          </div>
        </div>
      </div>

      {/* Bus Layout */}
      <div className="p-8 bg-gradient-to-b from-gray-50 to-white">
        <div className="relative">
          {/* Bus Frame */}
          <div className="relative bg-gradient-to-b from-gray-100 via-white to-gray-100 rounded-3xl p-8 shadow-inner border-4 border-gray-300">
            {/* Front of Bus */}
            <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 w-32">
              <div className="bg-gradient-to-b from-gray-700 to-gray-800 text-white px-6 py-3 rounded-t-3xl text-center">
                <Navigation className="w-5 h-5 mx-auto mb-1" />
                <span className="text-xs font-bold">الأمام</span>
              </div>
            </div>

            {/* Windshield */}
            <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-48 h-8 bg-gradient-to-b from-blue-200 to-blue-100 rounded-t-2xl opacity-50"></div>

            {/* Seats Grid */}
            <div className="space-y-3 mt-4">
              {currentLayout.layout.map((row, rowIndex) => (
                <div key={rowIndex} className="flex items-center justify-center gap-2">
                  <div className="w-6 text-center font-bold text-gray-500 text-sm">
                    {rowIndex + 1}
                  </div>
                  <div className="flex items-center gap-2">
                    {row.map((seatConfig, colIndex) => 
                      renderSeatOrSpace(seatConfig, rowIndex, colIndex)
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Back of Bus */}
            <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 w-32">
              <div className="bg-gradient-to-b from-gray-800 to-gray-900 text-white px-6 py-3 rounded-b-3xl text-center">
                <span className="text-xs font-bold">الخلف</span>
              </div>
            </div>

            {/* Bus Wheels */}
            <div className="absolute -bottom-4 left-8 w-8 h-8 bg-gray-800 rounded-full"></div>
            <div className="absolute -bottom-4 right-8 w-8 h-8 bg-gray-800 rounded-full"></div>
          </div>
        </div>
      </div>

      {/* Selected Seats Summary */}
      {selectedSeats.length > 0 && (
        <div className="bg-gradient-to-r from-green-50 to-green-100 border-t-2 border-green-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-green-800 mb-3 flex items-center gap-2">
                <Info className="w-5 h-5" />
                المقاعد المحددة
              </h4>
              <div className="flex flex-wrap gap-2 mb-3">
                {selectedSeats.map(seat => (
                  <span key={seat} className="px-4 py-2 bg-white text-green-700 rounded-lg text-sm font-bold shadow-sm border border-green-200">
                    مقعد {seat}
                  </span>
                ))}
              </div>
              {selectedCustomer && (
                <div className="bg-white rounded-lg px-4 py-2 inline-block">
                  <span className="text-sm text-gray-600">العميل: </span>
                  <span className="font-bold text-gray-800">{selectedCustomer.name}</span>
                </div>
              )}
            </div>
            <div className="text-right bg-white rounded-xl p-4 shadow-sm">
              <div className="mb-2">
                <p className="text-xs text-gray-500">عدد المقاعد</p>
                <p className="text-2xl font-bold text-gray-800">{selectedSeats.length}</p>
              </div>
              <div className="pt-2 border-t">
                <p className="text-xs text-gray-500">المبلغ الإجمالي</p>
                <p className="text-3xl font-bold text-green-600">{totalPrice} <span className="text-sm">جنيه</span></p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
