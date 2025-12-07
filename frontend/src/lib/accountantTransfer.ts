import api from '@/lib/api';

export type TransferSourceType =
  | 'booking'
  | 'company_booking'
  | 'flight_individual'
  | 'flight_corporate'
  | 'pilgrimage_hajj'
  | 'pilgrimage_umrah'
  | 'visa'
  | 'bus_private'
  | 'bus_corporate'
  | 'b2b_transport'
  | 'b2b_hajj_umrah_visa'
  | 'b2b_flight'
  | 'b2b_room'
  | 'internal_trip_partnership'
  | 'internal_trip_private';

interface CreateTransferPayload {
  sourceType: TransferSourceType;
  sourceId: number;
  sourceCode?: string;
  customerName?: string;
  amount: number;
  suggestedPaymentMethodId?: number;
  notes?: string;
  meta?: Record<string, any>;
}

export async function createAccountantTransfer(payload: CreateTransferPayload) {
  const res = await api.post('/accountant-transfers', payload);
  return res.data;
}




