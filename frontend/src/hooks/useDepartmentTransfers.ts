import { useQuery } from '@tanstack/react-query';
import {
  getIncomingTransfers,
  getOutgoingTransfers,
  DepartmentType,
  TransferStatus,
} from '@/lib/departmentTransfer';

/**
 * Hook لجلب التحويلات الواردة لإدارة معينة
 */
export function useIncomingTransfers(department: DepartmentType, status?: TransferStatus | 'all') {
  return useQuery({
    queryKey: ['department-transfers', 'incoming', department, status],
    queryFn: () => getIncomingTransfers(department, status),
  });
}

/**
 * Hook لجلب التحويلات الصادرة من إدارة معينة
 */
export function useOutgoingTransfers(department: DepartmentType, status?: TransferStatus | 'all') {
  return useQuery({
    queryKey: ['department-transfers', 'outgoing', department, status],
    queryFn: () => getOutgoingTransfers(department, status),
  });
}

