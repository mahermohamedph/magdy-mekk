import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { TransferSourceType } from '@/lib/accountantTransfer';

export function usePendingTransfers(sourceType: TransferSourceType) {
  return useQuery({
    queryKey: ['accountant-transfers', sourceType],
    queryFn: async () => {
      const response = await api.get('/accountant-transfers', {
        params: { sourceType, status: 'pending' },
      });
      return response.data.data || [];
    },
  });
}




