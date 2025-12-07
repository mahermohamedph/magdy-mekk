import api from './api';

export type DepartmentType =
  | 'bookings'
  | 'hotels'
  | 'flights'
  | 'buses'
  | 'internal_trips'
  | 'pilgrimage'
  | 'sales'
  | 'b2b'
  | 'accountant';

export type SourceType =
  | 'booking'
  | 'room_booking'
  | 'flight_booking'
  | 'bus_booking'
  | 'internal_trip'
  | 'hajj'
  | 'umrah'
  | 'visa'
  | 'b2b_room'
  | 'b2b_transport'
  | 'b2b_flight'
  | 'b2b_hajj_umrah_visa';

export type TransferStatus = 'pending' | 'reviewed' | 'approved' | 'rejected' | 'forwarded_to_accountant' | 'cancelled';

export interface CreateDepartmentTransferInput {
  sourceDepartment: DepartmentType;
  sourceType: SourceType;
  sourceId: number;
  sourceCode?: string;
  customerName?: string;
  customerId?: number;
  targetDepartment: DepartmentType | DepartmentType[]; // دعم متعدد
  targetType?: string;
  amount: number;
  currency?: string;
  notes?: string;
  transferReason?: string;
  priority?: 'urgent' | 'normal' | 'low';
  deadline?: string;
  meta?: Record<string, any>;
}

export interface DepartmentTransfer {
  id: number;
  sourceDepartment: DepartmentType;
  sourceType: SourceType;
  sourceId: number;
  sourceCode?: string;
  customerName?: string;
  customerId?: number;
  targetDepartment: DepartmentType;
  targetType?: string;
  amount: number;
  currency: string;
  notes?: string;
  transferReason?: string;
  priority?: 'urgent' | 'normal' | 'low';
  deadline?: string;
  status: TransferStatus;
  reviewedAt?: string;
  reviewedBy?: number;
  reviewNotes?: string;
  forwardedToAccountant: boolean;
  accountantTransferId?: number;
  returnedAt?: string;
  returnedBy?: number;
  returnReason?: string;
  cancelledAt?: string;
  cancelledBy?: number;
  cancellationReason?: string;
  meta?: Record<string, any>;
  createdBy?: number;
  createdAt: string;
  updatedBy?: number;
  updatedAt?: string;
  createdByUser?: { id: number; name: string };
  reviewedByUser?: { id: number; name: string };
  returnedByUser?: { id: number; name: string };
  cancelledByUser?: { id: number; name: string };
}

/**
 * إنشاء تحويل بين إدارتين
 */
export async function createDepartmentTransfer(data: CreateDepartmentTransferInput): Promise<DepartmentTransfer> {
  const response = await api.post('/department-transfers', data);
  return response.data.data;
}

/**
 * جلب التحويلات الواردة لإدارة معينة
 */
export async function getIncomingTransfers(
  department: DepartmentType,
  status?: TransferStatus | 'all'
): Promise<DepartmentTransfer[]> {
  const params: any = {};
  if (status && status !== 'all') {
    params.status = status;
  }
  const response = await api.get(`/department-transfers/incoming/${department}`, { params });
  return response.data.data;
}

/**
 * جلب التحويلات الصادرة من إدارة معينة
 */
export async function getOutgoingTransfers(
  department: DepartmentType,
  status?: TransferStatus | 'all'
): Promise<DepartmentTransfer[]> {
  const params: any = {};
  if (status && status !== 'all') {
    params.status = status;
  }
  const response = await api.get(`/department-transfers/outgoing/${department}`, { params });
  return response.data.data;
}

/**
 * مراجعة تحويل (موافقة أو رفض)
 */
export async function reviewDepartmentTransfer(
  transferId: number,
  status: 'approved' | 'rejected',
  reviewNotes?: string
): Promise<DepartmentTransfer> {
  const response = await api.patch(`/department-transfers/${transferId}/review`, {
    status,
    reviewNotes,
  });
  return response.data.data;
}

/**
 * تحويل للمحاسب بعد الموافقة
 */
export async function forwardToAccountant(
  transferId: number,
  suggestedPaymentMethodId?: number,
  notes?: string
): Promise<DepartmentTransfer> {
  const response = await api.patch(`/department-transfers/${transferId}/forward-to-accountant`, {
    suggestedPaymentMethodId,
    notes,
  });
  return response.data.data;
}

/**
 * إرجاع تحويل
 */
export async function returnDepartmentTransfer(
  transferId: number,
  returnReason: string
): Promise<DepartmentTransfer> {
  const response = await api.patch(`/department-transfers/${transferId}/return`, {
    returnReason,
  });
  return response.data.data;
}

/**
 * جلب تحويل معين
 */
export async function getDepartmentTransfer(transferId: number): Promise<DepartmentTransfer> {
  const response = await api.get(`/department-transfers/${transferId}`);
  return response.data.data;
}

/**
 * إلغاء تحويل (قبل المراجعة)
 */
export async function cancelDepartmentTransfer(
  transferId: number,
  reason: string
): Promise<DepartmentTransfer> {
  const response = await api.patch(`/department-transfers/${transferId}/cancel`, {
    reason,
  });
  return response.data.data;
}

/**
 * إضافة تعليق على تحويل
 */
export async function addTransferComment(
  transferId: number,
  comment: string
): Promise<any> {
  const response = await api.post(`/department-transfers/${transferId}/comments`, {
    comment,
  });
  return response.data.data;
}

/**
 * جلب تعليقات تحويل
 */
export async function getTransferComments(transferId: number): Promise<any[]> {
  const response = await api.get(`/department-transfers/${transferId}/comments`);
  return response.data.data;
}

/**
 * جلب إحصائيات أداء الإدارات
 */
export async function getDepartmentPerformanceStats(fromDate?: string, toDate?: string): Promise<any[]> {
  const params: any = {};
  if (fromDate) params.fromDate = fromDate;
  if (toDate) params.toDate = toDate;
  const response = await api.get('/department-transfers/stats/performance', { params });
  return response.data.data;
}

