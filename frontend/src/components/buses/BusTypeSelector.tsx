/**
 * BusTypeSelector Component
 * مكون اختيار نوع الحافلة
 */

import { Bus } from 'lucide-react';

interface BusType {
  id: number;
  name: string;
  nameEn: string;
  code: string;
  defaultCapacity: number;
  seatingLayout: string;
  description?: string;
}

interface BusTypeSelectorProps {
  busTypes: BusType[];
  selectedTypeId?: number;
  onSelect: (typeId: number) => void;
}

export const BusTypeSelector = ({ busTypes, selectedTypeId, onSelect }: BusTypeSelectorProps) => {
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
        <Bus className="w-5 h-5 text-primary-600" />
        اختر نوع الحافلة
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {busTypes.map((type) => {
          const isSelected = selectedTypeId === type.id;
          
          return (
            <button
              key={type.id}
              onClick={() => onSelect(type.id)}
              className={`
                relative p-4 rounded-xl border-2 transition-all duration-200 text-right
                ${isSelected 
                  ? 'border-primary-500 bg-primary-50 shadow-lg transform scale-105' 
                  : 'border-gray-200 bg-white hover:border-primary-300 hover:bg-primary-25 hover:shadow-md'
                }
              `}
            >
              {/* Selected Badge */}
              {isSelected && (
                <div className="absolute -top-2 -right-2 bg-primary-500 text-white text-xs px-2 py-1 rounded-full font-bold shadow-md">
                  ✓ محدد
                </div>
              )}
              
              <div className="flex items-start gap-3">
                <div className={`
                  p-2 rounded-lg 
                  ${isSelected ? 'bg-primary-100' : 'bg-gray-100'}
                `}>
                  <Bus className={`w-6 h-6 ${isSelected ? 'text-primary-600' : 'text-gray-600'}`} />
                </div>
                
                <div className="flex-1">
                  <div className="font-bold text-gray-900 mb-1">{type.name}</div>
                  <div className="text-xs text-gray-600 mb-2">{type.nameEn}</div>
                  
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex items-center gap-1">
                      <span className="text-gray-600">السعة:</span>
                      <span className="font-bold text-primary-600">{type.defaultCapacity}</span>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <span className="text-gray-600">الترتيب:</span>
                      <span className="font-bold text-gray-800">{type.seatingLayout}</span>
                    </div>
                  </div>
                  
                  {type.description && (
                    <p className="text-xs text-gray-500 mt-2 line-clamp-2">
                      {type.description}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      
      {busTypes.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <Bus className="w-12 h-12 mx-auto mb-2 text-gray-300" />
          <p>لا توجد أنواع حافلات متاحة</p>
        </div>
      )}
    </div>
  );
};
