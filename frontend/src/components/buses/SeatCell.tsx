/**
 * SeatCell Component
 * مكون المقعد الواحد - يعرض حالة المقعد ويسمح بالتفاعل معه
 */

import { clsx } from 'clsx';

const cn = (...classes: any[]) => clsx(classes);

interface SeatCellProps {
  seatNumber: string;
  status: 'available' | 'reserved' | 'disabled' | 'selected';
  isVip?: boolean;
  onClick?: () => void;
  price?: number;
  customerName?: string;
}

export const SeatCell = ({
  seatNumber,
  status,
  isVip = false,
  onClick,
  price,
  customerName,
}: SeatCellProps) => {
  const getStatusColor = () => {
    if (status === 'selected') {
      return isVip ? 'bg-yellow-500 text-white border-yellow-600' : 'bg-blue-500 text-white border-blue-600';
    }
    
    switch (status) {
      case 'available':
        return isVip 
          ? 'bg-gradient-to-br from-yellow-100 to-yellow-200 text-yellow-900 border-yellow-400 hover:from-yellow-200 hover:to-yellow-300' 
          : 'bg-gradient-to-br from-green-100 to-green-200 text-green-900 border-green-400 hover:from-green-200 hover:to-green-300';
      case 'reserved':
        return isVip
          ? 'bg-gradient-to-br from-orange-100 to-orange-200 text-orange-900 border-orange-400 cursor-not-allowed'
          : 'bg-gradient-to-br from-red-100 to-red-200 text-red-900 border-red-400 cursor-not-allowed';
      case 'disabled':
        return 'bg-gray-200 text-gray-500 border-gray-300 cursor-not-allowed';
      default:
        return 'bg-white text-gray-700 border-gray-300';
    }
  };

  const isClickable = status === 'available' || status === 'selected';

  return (
    <div className="relative group">
      <button
        onClick={isClickable ? onClick : undefined}
        disabled={!isClickable}
        className={cn(
          'w-12 h-12 rounded-lg border-2 font-bold text-xs transition-all duration-200',
          'flex items-center justify-center relative',
          getStatusColor(),
          isClickable && 'cursor-pointer transform hover:scale-105 hover:shadow-md',
          !isClickable && 'cursor-not-allowed opacity-75'
        )}
        title={
          status === 'reserved' 
            ? `محجوز - ${customerName || 'غير معروف'}` 
            : status === 'disabled'
            ? 'غير متاح'
            : `${seatNumber}${isVip ? ' - VIP' : ''} - ${price ? `${price} ج.م` : ''}`
        }
      >
        {seatNumber}
        
        {/* VIP Badge */}
        {isVip && (
          <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-[8px] px-1 rounded-full font-bold">
            VIP
          </span>
        )}
        
        {/* Status Icon */}
        {status === 'reserved' && (
          <span className="absolute -bottom-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
            ✓
          </span>
        )}
        
        {status === 'selected' && (
          <span className="absolute -bottom-1 -right-1 bg-blue-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
            ✓
          </span>
        )}
      </button>
      
      {/* Tooltip on hover */}
      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block z-50">
        <div className="bg-gray-900 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap shadow-xl">
          <div className="font-bold">{seatNumber}</div>
          {isVip && <div className="text-yellow-300">VIP</div>}
          {price && <div>{price.toLocaleString()} ج.م</div>}
          {status === 'reserved' && customerName && (
            <div className="text-red-300 mt-1">محجوز: {customerName}</div>
          )}
          {status === 'available' && <div className="text-green-300">متاح للحجز</div>}
          {status === 'disabled' && <div className="text-gray-400">غير متاح</div>}
          
          {/* Arrow */}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-900"></div>
        </div>
      </div>
    </div>
  );
};
