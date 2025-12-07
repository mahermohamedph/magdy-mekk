import { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { DepartmentTransferModal } from './DepartmentTransferModal';
import { DepartmentType, SourceType } from '@/lib/departmentTransfer';

interface DepartmentTransferButtonProps {
  sourceDepartment: DepartmentType;
  sourceType: SourceType;
  sourceId: number;
  sourceCode?: string;
  customerName?: string;
  customerId?: number;
  amount: number;
  meta?: Record<string, any>;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
}

/**
 * زر موحد للتحويل بين الإدارات
 * يمكن استخدامه في أي صفحة مع أي نوع حجز
 */
export function DepartmentTransferButton({
  sourceDepartment,
  sourceType,
  sourceId,
  sourceCode,
  customerName,
  customerId,
  amount,
  meta,
  className = '',
  size = 'md',
  disabled = false,
}: DepartmentTransferButtonProps) {
  const [showModal, setShowModal] = useState(false);

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-xs',
    lg: 'px-4 py-2 text-sm',
  };

  if (amount <= 0) {
    return null; // لا تظهر الزر إذا لم يكن هناك مبلغ
  }

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        disabled={disabled}
        className={`${sizeClasses[size]} rounded-lg font-bold flex items-center gap-1 bg-blue-600 text-white hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        title="تحويل لإدارة أخرى"
      >
        <ArrowRightLeft className={`${size === 'sm' ? 'w-3 h-3' : size === 'md' ? 'w-3.5 h-3.5' : 'w-4 h-4'}`} />
        تحويل لإدارة
      </button>

      {showModal && (
        <DepartmentTransferModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          sourceDepartment={sourceDepartment}
          sourceType={sourceType}
          sourceId={sourceId}
          sourceCode={sourceCode}
          customerName={customerName}
          customerId={customerId}
          amount={amount}
          meta={meta}
        />
      )}
    </>
  );
}

