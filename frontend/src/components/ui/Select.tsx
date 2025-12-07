import React from 'react';
import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: Array<{ value: string | number; label: string }>;
  placeholder?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  helperText,
  options,
  placeholder = 'اختر...',
  className,
  ...props
}) => {
  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-sm font-bold text-primary-800">
          {label}
          {props.required && <span className="text-danger-500 ml-1">*</span>}
        </label>
      )}
      
      <div className="relative">
        <select
          className={clsx(
            'w-full px-4 py-3 border-2 rounded-xl transition-all duration-300',
            'bg-white/90 backdrop-blur-sm appearance-none cursor-pointer',
            'focus:ring-4 focus:ring-gold-400/20 focus:border-gold-500 focus:outline-none',
            'text-slate-700',
            error
              ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-400/20'
              : 'border-slate-200 hover:border-slate-300',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        
        {/* Custom Arrow */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <ChevronDown className="w-5 h-5 text-slate-400" />
        </div>
        
        {/* Gradient overlay */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-gold-500/0 via-gold-500/5 to-gold-500/0 pointer-events-none" />
      </div>
      
      {helperText && !error && (
        <p className="text-xs text-slate-500">{helperText}</p>
      )}
      
      {error && (
        <p className="text-xs text-danger-500 font-medium">{error}</p>
      )}
    </div>
  );
};
