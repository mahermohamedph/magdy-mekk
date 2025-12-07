/**
 * Company Autocomplete Component
 * مكون ذكي لاختيار الشركة مع فلترة وكتابة
 */

import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Building2, Search, X, Check, AlertCircle } from 'lucide-react';

interface CompanyAutocompleteProps {
  value?: number | string;
  manualValue?: string; // للقيمة اليدوية
  onChange: (companyId: number | undefined, companyName: string) => void;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  onTypeChange?: (isB2B: boolean) => void;
}

export const CompanyAutocomplete = ({
  value,
  manualValue,
  onChange,
  placeholder = 'ابحث عن شركة أو اكتب اسم جديد...',
  required = false,
  disabled = false,
  onTypeChange,
}: CompanyAutocompleteProps) => {
  const [searchTerm, setSearchTerm] = useState(manualValue || '');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isManual, setIsManual] = useState(!!manualValue && !value);
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Fetch companies
  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const response = await api.get('/companies');
      return response.data.data || [];
    },
  });

  // Filter companies based on search term
  const filteredCompanies = companies?.filter((company: any) =>
    company.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.type?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Load selected company when value changes
  useEffect(() => {
    if (value && companies) {
      const company = companies.find((c: any) => c.id === value);
      if (company) {
        setSelectedCompany(company);
        setSearchTerm(company.name);
        setIsManual(false);
        // Only call onTypeChange when company is selected (B2B)
        onTypeChange?.(true); // B2B booking
      }
    } else if (!value && manualValue) {
      setSelectedCompany(null);
      setSearchTerm(manualValue);
      setIsManual(true);
      // Only call onTypeChange when manual value is set (B2B)
      onTypeChange?.(true); // B2B booking (manual)
    } else if (!value && !manualValue) {
      setSelectedCompany(null);
      setSearchTerm('');
      setIsManual(false);
      // Don't call onTypeChange here - let parent component control isB2B state
      // The parent component (BookingForm) controls isB2B via buttons, not via CompanyAutocomplete
    }
  }, [value, manualValue, companies]); // Removed onTypeChange from dependencies to prevent re-runs

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectCompany = (company: any) => {
    setSelectedCompany(company);
    setSearchTerm(company.name);
    setShowDropdown(false);
    setIsManual(false);
    onChange(company.id, company.name);
    onTypeChange?.(true); // B2B booking
  };

  const handleManualInput = () => {
    setIsManual(true);
    setSelectedCompany(null);
    setShowDropdown(false);
    onChange(undefined, searchTerm);
    onTypeChange?.(true); // B2B booking (manual company)
    // Don't clear searchTerm here - keep it for display
  };

  const handleClear = () => {
    setSelectedCompany(null);
    setSearchTerm('');
    setIsManual(false);
    onChange(undefined, '');
    // Don't call onTypeChange here - let parent component control isB2B state
    // onTypeChange?.(false); // Regular booking
  };

  return (
    <div className="relative" ref={wrapperRef}>
      <div className="relative">
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 z-10">
          {selectedCompany ? (
            <Building2 className="w-5 h-5 text-blue-600" />
          ) : (
            <Search className="w-5 h-5 text-gray-400" />
          )}
        </div>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setShowDropdown(true);
            setIsManual(false);
            setSelectedCompany(null);
            onChange(undefined, '');
            onTypeChange?.(false);
          }}
          onFocus={() => setShowDropdown(true)}
          placeholder={placeholder}
          required={required && !selectedCompany && !isManual}
          disabled={disabled}
          className="w-full pr-10 pl-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        {selectedCompany && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-red-500 hover:text-red-700"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {showDropdown && searchTerm && !selectedCompany && (
        <div className="absolute top-full mt-2 w-full bg-white rounded-lg shadow-xl border border-gray-200 max-h-60 overflow-y-auto z-50">
          {isLoading ? (
            <div className="p-4 text-center text-gray-500">جاري التحميل...</div>
          ) : filteredCompanies.length > 0 ? (
            <>
              {filteredCompanies.map((company: any) => (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => handleSelectCompany(company)}
                  className="w-full p-3 text-right hover:bg-blue-50 transition-colors border-b last:border-b-0 flex items-center justify-between group"
                >
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 group-hover:text-blue-600">
                      {company.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        company.type === 'agent' 
                          ? 'bg-green-100 text-green-700'
                          : company.type === 'supplier'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {company.type === 'agent' ? 'وكيل' : company.type === 'supplier' ? 'مورد' : company.type}
                      </span>
                      {company.phone && (
                        <span className="text-xs text-gray-500">{company.phone}</span>
                      )}
                    </div>
                  </div>
                  <Check className="w-5 h-5 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
              {/* Manual entry option */}
              <button
                type="button"
                onClick={handleManualInput}
                className="w-full p-3 text-right hover:bg-yellow-50 transition-colors border-t border-gray-200 flex items-center justify-between group bg-yellow-50/50"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                  <div>
                    <p className="font-bold text-gray-900">إضافة شركة جديدة</p>
                    <p className="text-xs text-gray-500">"{searchTerm}"</p>
                  </div>
                </div>
                <Check className="w-5 h-5 text-yellow-600" />
              </button>
            </>
          ) : (
            <div className="p-4">
              <div className="text-center text-gray-500 mb-3">لا توجد شركات مطابقة</div>
              <button
                type="button"
                onClick={handleManualInput}
                className="w-full p-3 bg-yellow-50 hover:bg-yellow-100 rounded-lg border border-yellow-200 flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-yellow-600" />
                  <div>
                    <p className="font-bold text-gray-900">إضافة شركة جديدة</p>
                    <p className="text-xs text-gray-500">"{searchTerm}"</p>
                  </div>
                </div>
                <Check className="w-5 h-5 text-yellow-600" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Selected Company Badge */}
      {selectedCompany && (
        <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <div>
              <p className="font-bold text-blue-900">{selectedCompany.name}</p>
              <p className="text-xs text-blue-600">
                {selectedCompany.type === 'agent' ? 'وكيل' : selectedCompany.type === 'supplier' ? 'مورد' : selectedCompany.type}
              </p>
            </div>
          </div>
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded font-bold">
            B2B
          </span>
        </div>
      )}

      {/* Manual Company Badge */}
      {isManual && searchTerm && !selectedCompany && (
        <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <div>
              <p className="font-bold text-yellow-900">شركة جديدة: {searchTerm}</p>
              <p className="text-xs text-yellow-600">سيتم إنشاؤها تلقائياً</p>
            </div>
          </div>
          <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded font-bold">
            B2B جديد
          </span>
        </div>
      )}
    </div>
  );
};

