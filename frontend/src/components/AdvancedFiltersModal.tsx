import { useState } from 'react';
import { X, Filter } from 'lucide-react';

interface FilterField {
  name: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'number' | 'daterange';
  options?: { value: string; label: string }[];
  placeholder?: string;
}

interface AdvancedFiltersModalProps {
  isOpen: boolean;
  onClose: () => void;
  fields: FilterField[];
  onApply: (filters: Record<string, any>) => void;
  initialValues?: Record<string, any>;
}

export const AdvancedFiltersModal = ({
  isOpen,
  onClose,
  fields,
  onApply,
  initialValues = {},
}: AdvancedFiltersModalProps) => {
  const [filters, setFilters] = useState<Record<string, any>>(initialValues);

  if (!isOpen) return null;

  const handleApply = () => {
    // Remove empty values
    const cleanFilters = Object.entries(filters).reduce((acc, [key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {} as Record<string, any>);
    onApply(cleanFilters);
    onClose();
  };

  const handleReset = () => {
    setFilters({});
    onApply({});
    onClose();
  };

  const handleChange = (name: string, value: any) => {
    setFilters({ ...filters, [name]: value });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Filter className="w-6 h-6 text-primary-600" />
            <h2 className="text-2xl font-bold">فلاتر متقدمة</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fields.map((field) => (
              <div key={field.name} className={field.type === 'daterange' ? 'md:col-span-2' : ''}>
                <label className="block text-sm font-medium mb-2">{field.label}</label>
                
                {field.type === 'text' && (
                  <input
                    type="text"
                    value={filters[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                )}

                {field.type === 'number' && (
                  <input
                    type="number"
                    value={filters[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                )}

                {field.type === 'select' && (
                  <select
                    value={filters[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="">الكل</option>
                    {field.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )}

                {field.type === 'date' && (
                  <input
                    type="date"
                    value={filters[field.name] || ''}
                    onChange={(e) => handleChange(field.name, e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                )}

                {field.type === 'daterange' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">من</label>
                      <input
                        type="date"
                        value={filters[`${field.name}_from`] || ''}
                        onChange={(e) => handleChange(`${field.name}_from`, e.target.value)}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">إلى</label>
                      <input
                        type="date"
                        value={filters[`${field.name}_to`] || ''}
                        onChange={(e) => handleChange(`${field.name}_to`, e.target.value)}
                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-4 pt-6 mt-6 border-t">
            <button
              onClick={handleReset}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              إعادة تعيين
            </button>
            <button
              onClick={handleApply}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
            >
              تطبيق الفلاتر
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};



