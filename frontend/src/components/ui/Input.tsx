import React from 'react';
import clsx from 'clsx';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  helperText?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  icon,
  helperText,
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
        {icon && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </div>
        )}
        
        <input
          className={clsx(
            'w-full px-4 py-3 border-2 rounded-xl transition-all duration-300',
            'bg-white/90 backdrop-blur-sm',
            'focus:ring-4 focus:ring-gold-400/20 focus:border-gold-500 focus:outline-none',
            'placeholder:text-slate-400',
            icon && 'pr-12',
            error
              ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-400/20'
              : 'border-slate-200 hover:border-slate-300',
            className
          )}
          {...props}
        />
        
        {/* Gradient overlay on focus */}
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

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea: React.FC<TextareaProps> = ({
  label,
  error,
  helperText,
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
        <textarea
          className={clsx(
            'w-full px-4 py-3 border-2 rounded-xl transition-all duration-300',
            'bg-white/90 backdrop-blur-sm',
            'focus:ring-4 focus:ring-gold-400/20 focus:border-gold-500 focus:outline-none',
            'placeholder:text-slate-400 resize-none',
            error
              ? 'border-danger-500 focus:border-danger-500 focus:ring-danger-400/20'
              : 'border-slate-200 hover:border-slate-300',
            className
          )}
          rows={4}
          {...props}
        />
        
        {/* Gradient overlay on focus */}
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
