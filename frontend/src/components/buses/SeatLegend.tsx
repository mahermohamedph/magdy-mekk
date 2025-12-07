/**
 * SeatLegend Component
 * شرح حالات المقاعد المختلفة
 */

export const SeatLegend = () => {
  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 rounded-xl p-6 shadow-lg">
      <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
        <span className="text-2xl">ℹ️</span>
        دليل المقاعد
      </h3>
      
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {/* Available */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-green-100 to-green-200 border-2 border-green-400 rounded-lg flex items-center justify-center text-green-900 font-bold text-xs shadow-sm">
            1A
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-sm">متاح</div>
            <div className="text-xs text-gray-600">مقعد عادي</div>
          </div>
        </div>
        
        {/* VIP Available */}
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 bg-gradient-to-br from-yellow-100 to-yellow-200 border-2 border-yellow-400 rounded-lg flex items-center justify-center text-yellow-900 font-bold text-xs shadow-sm">
            1A
            <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-[8px] px-1 rounded-full">VIP</span>
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-sm">VIP متاح</div>
            <div className="text-xs text-gray-600">مقعد VIP</div>
          </div>
        </div>
        
        {/* Reserved */}
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 bg-gradient-to-br from-red-100 to-red-200 border-2 border-red-400 rounded-lg flex items-center justify-center text-red-900 font-bold text-xs shadow-sm">
            1A
            <span className="absolute -bottom-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">✓</span>
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-sm">محجوز</div>
            <div className="text-xs text-gray-600">غير متاح</div>
          </div>
        </div>
        
        {/* VIP Reserved */}
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 bg-gradient-to-br from-orange-100 to-orange-200 border-2 border-orange-400 rounded-lg flex items-center justify-center text-orange-900 font-bold text-xs shadow-sm">
            1A
            <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-[8px] px-1 rounded-full">VIP</span>
            <span className="absolute -bottom-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">✓</span>
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-sm">VIP محجوز</div>
            <div className="text-xs text-gray-600">غير متاح</div>
          </div>
        </div>
        
        {/* Selected */}
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 bg-blue-500 border-2 border-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xs shadow-sm">
            1A
            <span className="absolute -bottom-1 -right-1 bg-blue-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">✓</span>
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-sm">محدد</div>
            <div className="text-xs text-gray-600">جاري الحجز</div>
          </div>
        </div>
        
        {/* Disabled */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gray-200 border-2 border-gray-300 rounded-lg flex items-center justify-center text-gray-500 font-bold text-xs shadow-sm">
            X
          </div>
          <div>
            <div className="font-semibold text-gray-800 text-sm">معطل</div>
            <div className="text-xs text-gray-600">غير متاح</div>
          </div>
        </div>
      </div>
      
      {/* Additional Info */}
      <div className="mt-6 pt-4 border-t border-gray-300">
        <div className="flex items-start gap-2 text-sm text-gray-700">
          <span className="text-lg">💡</span>
          <div>
            <p className="font-semibold mb-1">ملاحظات:</p>
            <ul className="text-xs text-gray-600 space-y-1">
              <li>• اضغط على المقعد لتحديده</li>
              <li>• مقاعد VIP بسعر أعلى من المقاعد العادية</li>
              <li>• المقاعد المحجوزة لا يمكن تحديدها</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
