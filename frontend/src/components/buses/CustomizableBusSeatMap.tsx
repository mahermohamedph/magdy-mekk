import { useState, useEffect } from 'react';
import { 
  Plus,
  Move,
  Save,
  Trash2,
  User,
  DoorOpen,
  Settings,
  Grid,
  MousePointer
} from 'lucide-react';

interface SeatPosition {
  id: string;
  x: number;
  y: number;
  type: 'seat' | 'driver' | 'door' | 'space';
  seatNumber?: string;
  rotation?: number;
  isReserved?: boolean;
  customerName?: string;
  isSelected?: boolean;
}

interface CustomizableBusSeatMapProps {
  busType: string;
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
  savedLayout?: SeatPosition[];
  onSaveLayout?: (layout: SeatPosition[]) => void;
}

export const CustomizableBusSeatMap = ({
  busType,
  reservedSeats = [],
  onSeatSelect,
  selectedCustomer,
  savedLayout,
  onSaveLayout
}: CustomizableBusSeatMapProps) => {
  const [seats, setSeats] = useState<SeatPosition[]>(savedLayout || []);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [editMode, setEditMode] = useState(!savedLayout);
  const [selectedTool, setSelectedTool] = useState<'seat' | 'driver' | 'door' | 'move' | 'delete'>('seat');
  const [draggedSeat, setDraggedSeat] = useState<string | null>(null);
  const [gridSize, setGridSize] = useState(30);
  const [showGrid, setShowGrid] = useState(true);
  const [nextSeatNumber, setNextSeatNumber] = useState(1);
  const [busWidth, setBusWidth] = useState(300);
  const [busHeight, setBusHeight] = useState(600);

  // Canvas dimensions
  const canvasWidth = 400;
  const canvasHeight = 700;

  useEffect(() => {
    if (savedLayout) {
      setSeats(savedLayout);
      setEditMode(false);
    }
  }, [savedLayout]);

  const snapToGrid = (value: number) => {
    return Math.round(value / gridSize) * gridSize;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!editMode) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = snapToGrid(e.clientX - rect.left);
    const y = snapToGrid(e.clientY - rect.top);

    if (selectedTool === 'seat') {
      const newSeat: SeatPosition = {
        id: `seat-${Date.now()}`,
        x,
        y,
        type: 'seat',
        seatNumber: `${nextSeatNumber}`,
        rotation: 0
      };
      setSeats([...seats, newSeat]);
      setNextSeatNumber(nextSeatNumber + 1);
    } else if (selectedTool === 'driver') {
      // Remove existing driver seat
      const filtered = seats.filter(s => s.type !== 'driver');
      const newDriver: SeatPosition = {
        id: `driver-${Date.now()}`,
        x,
        y,
        type: 'driver',
        rotation: 0
      };
      setSeats([...filtered, newDriver]);
    } else if (selectedTool === 'door') {
      const newDoor: SeatPosition = {
        id: `door-${Date.now()}`,
        x,
        y,
        type: 'door',
        rotation: 0
      };
      setSeats([...seats, newDoor]);
    }
  };

  const handleSeatClick = (seatId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (editMode) {
      if (selectedTool === 'delete') {
        setSeats(seats.filter(s => s.id !== seatId));
      } else if (selectedTool === 'move') {
        setDraggedSeat(seatId);
      }
    } else {
      const seat = seats.find(s => s.id === seatId);
      if (!seat || seat.type !== 'seat' || !seat.seatNumber) return;
      
      const reserved = reservedSeats.find(r => r.seatNumber === seat.seatNumber);
      if (reserved) return;
      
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
      
      const selected = updatedSeats
        .filter(s => s.isSelected && s.seatNumber)
        .map(s => s.seatNumber!);
      
      setSelectedSeats(selected);
      onSeatSelect(selected);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!draggedSeat || !editMode) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = snapToGrid(e.clientX - rect.left);
    const y = snapToGrid(e.clientY - rect.top);
    
    setSeats(seats.map(s => 
      s.id === draggedSeat ? { ...s, x, y } : s
    ));
  };

  const handleMouseUp = () => {
    setDraggedSeat(null);
  };

  const rotateSeat = (seatId: string) => {
    setSeats(seats.map(s => 
      s.id === seatId 
        ? { ...s, rotation: ((s.rotation || 0) + 90) % 360 }
        : s
    ));
  };

  const updateSeatNumber = (seatId: string, newNumber: string) => {
    setSeats(seats.map(s => 
      s.id === seatId ? { ...s, seatNumber: newNumber } : s
    ));
  };

  const saveCurrentLayout = () => {
    if (onSaveLayout) {
      onSaveLayout(seats);
      setEditMode(false);
    }
  };

  const clearAll = () => {
    if (confirm('هل أنت متأكد من حذف جميع العناصر؟')) {
      setSeats([]);
      setNextSeatNumber(1);
    }
  };

  const getSeatColor = (seat: SeatPosition) => {
    if (seat.type === 'driver') return '#1f2937'; // gray-800
    if (seat.type === 'door') return '#3b82f6'; // blue-500
    
    const reserved = reservedSeats.find(r => r.seatNumber === seat.seatNumber);
    if (reserved) return '#ef4444'; // red-500
    if (seat.isSelected) return '#10b981'; // green-500
    
    return '#e5e7eb'; // gray-200
  };

  const renderSeat = (seat: SeatPosition) => {
    const isReserved = seat.seatNumber && reservedSeats.find(r => r.seatNumber === seat.seatNumber);
    
    return (
      <div
        key={seat.id}
        onClick={(e) => handleSeatClick(seat.id, e)}
        onContextMenu={(e) => {
          e.preventDefault();
          if (editMode) rotateSeat(seat.id);
        }}
        style={{
          position: 'absolute',
          left: seat.x - 20,
          top: seat.y - 20,
          width: 40,
          height: 40,
          backgroundColor: getSeatColor(seat),
          border: editMode ? '2px dashed #6b7280' : '2px solid #9ca3af',
          borderRadius: seat.type === 'door' ? '4px' : '8px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: editMode ? 'move' : seat.type === 'seat' ? 'pointer' : 'default',
          transform: `rotate(${seat.rotation || 0}deg)`,
          transition: 'all 0.2s',
          fontSize: '12px',
          fontWeight: 'bold',
          color: isReserved || seat.isSelected || seat.type === 'driver' || seat.type === 'door' ? 'white' : '#374151',
          boxShadow: seat.isSelected ? '0 0 0 3px rgba(16, 185, 129, 0.3)' : 'none',
          zIndex: draggedSeat === seat.id ? 1000 : 1
        }}
        title={
          isReserved ? `محجوز: ${isReserved.customerName}` : 
          seat.type === 'driver' ? 'السائق' :
          seat.type === 'door' ? 'باب' :
          `مقعد ${seat.seatNumber}`
        }
      >
        {seat.type === 'driver' ? (
          <User size={20} />
        ) : seat.type === 'door' ? (
          <DoorOpen size={20} />
        ) : editMode ? (
          <input
            type="text"
            value={seat.seatNumber || ''}
            onChange={(e) => {
              e.stopPropagation();
              updateSeatNumber(seat.id, e.target.value);
            }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '30px',
              background: 'transparent',
              border: 'none',
              textAlign: 'center',
              outline: 'none',
              color: 'inherit'
            }}
          />
        ) : (
          seat.seatNumber
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold">تصميم مخطط الحافلة - {busType}</h3>
          <button
            onClick={() => setEditMode(!editMode)}
            className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Settings size={20} />
            {editMode ? 'وضع العرض' : 'وضع التحرير'}
          </button>
        </div>
      </div>

      {/* Toolbar */}
      {editMode && (
        <div className="bg-gray-100 p-4 border-b">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-2 bg-white rounded-lg p-1">
              <button
                onClick={() => setSelectedTool('seat')}
                className={`p-2 rounded ${selectedTool === 'seat' ? 'bg-blue-500 text-white' : 'hover:bg-gray-100'}`}
                title="إضافة مقعد"
              >
                <Plus size={20} />
              </button>
              <button
                onClick={() => setSelectedTool('driver')}
                className={`p-2 rounded ${selectedTool === 'driver' ? 'bg-blue-500 text-white' : 'hover:bg-gray-100'}`}
                title="مقعد السائق"
              >
                <User size={20} />
              </button>
              <button
                onClick={() => setSelectedTool('door')}
                className={`p-2 rounded ${selectedTool === 'door' ? 'bg-blue-500 text-white' : 'hover:bg-gray-100'}`}
                title="باب"
              >
                <DoorOpen size={20} />
              </button>
              <button
                onClick={() => setSelectedTool('move')}
                className={`p-2 rounded ${selectedTool === 'move' ? 'bg-blue-500 text-white' : 'hover:bg-gray-100'}`}
                title="تحريك"
              >
                <Move size={20} />
              </button>
              <button
                onClick={() => setSelectedTool('delete')}
                className={`p-2 rounded ${selectedTool === 'delete' ? 'bg-red-500 text-white' : 'hover:bg-gray-100'}`}
                title="حذف"
              >
                <Trash2 size={20} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowGrid(!showGrid)}
                className={`p-2 rounded ${showGrid ? 'bg-gray-300' : 'bg-white'}`}
                title="إظهار الشبكة"
              >
                <Grid size={20} />
              </button>
              <label className="flex items-center gap-2">
                <span className="text-sm">حجم الشبكة:</span>
                <input
                  type="range"
                  min="10"
                  max="50"
                  value={gridSize}
                  onChange={(e) => setGridSize(Number(e.target.value))}
                  className="w-24"
                />
                <span className="text-sm font-bold">{gridSize}px</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm">عرض الحافلة:</label>
              <input
                type="number"
                value={busWidth}
                onChange={(e) => setBusWidth(Number(e.target.value))}
                className="w-20 px-2 py-1 border rounded"
              />
              <label className="text-sm">طول:</label>
              <input
                type="number"
                value={busHeight}
                onChange={(e) => setBusHeight(Number(e.target.value))}
                className="w-20 px-2 py-1 border rounded"
              />
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                onClick={clearAll}
                className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center gap-2"
              >
                <Trash2 size={16} />
                مسح الكل
              </button>
              <button
                onClick={saveCurrentLayout}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2"
              >
                <Save size={16} />
                حفظ التصميم
              </button>
            </div>
          </div>

          <div className="mt-2 text-xs text-gray-600">
            • انقر لإضافة عنصر • انقر بالزر الأيمن للتدوير • اسحب لتحريك العناصر
          </div>
        </div>
      )}

      {/* Legend */}
      {!editMode && (
        <div className="bg-gray-50 p-3 border-b">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-gray-200 border-2 border-gray-400 rounded"></div>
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
              <div className="w-6 h-6 bg-gray-800 rounded"></div>
              <span>السائق</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 bg-blue-500 rounded"></div>
              <span>باب</span>
            </div>
          </div>
        </div>
      )}

      {/* Canvas */}
      <div className="p-6 bg-gray-50">
        <div className="flex justify-center">
          <div
            className="relative bg-white rounded-2xl shadow-inner overflow-hidden"
            style={{
              width: canvasWidth,
              height: canvasHeight,
              cursor: editMode ? (selectedTool === 'move' ? 'move' : 'crosshair') : 'default',
              backgroundImage: showGrid && editMode ? 
                `repeating-linear-gradient(0deg, #f3f4f6 0px, transparent 1px, transparent ${gridSize}px, #f3f4f6 ${gridSize}px),
                 repeating-linear-gradient(90deg, #f3f4f6 0px, transparent 1px, transparent ${gridSize}px, #f3f4f6 ${gridSize}px)` : 
                'none'
            }}
            onClick={handleCanvasClick}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
          >
            {/* Bus Frame */}
            <div
              className="absolute border-4 border-gray-300 rounded-2xl"
              style={{
                left: (canvasWidth - busWidth) / 2,
                top: (canvasHeight - busHeight) / 2,
                width: busWidth,
                height: busHeight,
                pointerEvents: 'none'
              }}
            >
              {/* Bus front indicator */}
              <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-700 text-white px-4 py-1 rounded-t-xl text-xs font-bold">
                الأمام
              </div>
              {/* Bus back indicator */}
              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-gray-700 text-white px-4 py-1 rounded-b-xl text-xs font-bold">
                الخلف
              </div>
            </div>

            {/* Render all seats/elements */}
            {seats.map(renderSeat)}
          </div>
        </div>
      </div>

      {/* Selected Seats Summary */}
      {!editMode && selectedSeats.length > 0 && (
        <div className="bg-green-50 border-t-2 border-green-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-bold text-green-800 mb-2">المقاعد المحددة</h4>
              <div className="flex flex-wrap gap-2">
                {selectedSeats.map(seat => (
                  <span key={seat} className="px-3 py-1 bg-green-200 text-green-800 rounded-lg text-sm font-bold">
                    مقعد {seat}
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
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      {editMode && seats.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-white/90 rounded-xl p-6 text-center max-w-sm">
            <MousePointer className="w-12 h-12 mx-auto mb-4 text-blue-500" />
            <h4 className="font-bold text-lg mb-2">ابدأ في تصميم الحافلة</h4>
            <p className="text-sm text-gray-600">
              اختر أداة من الأعلى ثم انقر على اللوحة لإضافة المقاعد والعناصر
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
