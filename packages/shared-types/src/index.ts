// Shared Types
export type UserRole = 'Admin' | 'Manager' | 'Accountant' | 'Sales' | 'Operations' | 'Partner';

export type PermissionAction = 'read' | 'create' | 'update' | 'delete';

export type BookingStatus = 'pending' | 'confirmed' | 'partially_paid' | 'paid' | 'cancelled';

export type PartnerType = 'Supplier' | 'Channel' | 'Transport' | 'Hotel' | 'Airline' | 'Agency';

export type CommissionType = 'percent' | 'fixed';

export type CommissionMode = 'in' | 'out';

export type PettyCashType = 'in' | 'out';

export type VisaType = 'Hajj' | 'Umrah' | 'Tourist';

export type VisaStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled';

export type NotificationType = 'booking' | 'payment' | 'alert' | 'task' | 'system';

export type PaymentMethod = 'cash' | 'card' | 'bank_transfer' | 'installment';

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Auth Types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: UserData;
  accessToken: string;
  refreshToken: string;
}

export interface UserData {
  id: number;
  code: string;
  name: string;
  email: string;
  phone?: string;
  role: string;
  roleId: number;
  permissions: PermissionData[];
  isActive: boolean;
}

export interface PermissionData {
  id: number;
  module: string;
  action: PermissionAction;
}

// Booking Types
export interface BookingFormData {
  customerId?: number;
  customerName: string;
  customerPhone1: string;
  customerPhone2?: string;
  employeeId: number;
  partnerId?: number;
  packageId?: number;
  tripDate: string;
  location: string;
  hotelId?: number;
  nights: number;
  adultsCount: number;
  childrenCount: number;
  basePricePp: number;
  childPrice: number;
  extraBusSeats: number;
  extraBusSeatPrice: number;
  baseBusSeats: number;
  baseBusSeatPrice: number;
  roomsCount: number;
  discountAmount: number;
  paidAmount: number;
  paymentMethod: PaymentMethod;
  busCollection: number;
  expensesTotal: number;
  expensesDetails?: string;
  status: BookingStatus;
  notes?: string;
}

export interface BookingData extends BookingFormData {
  id: number;
  bookingCode: string;
  customerCode: string;
  totalPrice: number;
  remainingAmount: number;
  createdAt: string;
  updatedAt?: string;
}

// Customer Types
export interface CustomerData {
  id: number;
  customerCode: string;
  name: string;
  phone1: string;
  phone2?: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string;
}

// Partner Types
export interface PartnerData {
  id: number;
  partnerCode: string;
  type: PartnerType;
  name: string;
  phones: string;
  commissionType: CommissionType;
  commissionValue: number;
  notes?: string;
  createdAt: string;
}

// Package Types
export interface PackageData {
  id: number;
  packageCode: string;
  title: string;
  city: string;
  nights: number;
  basePricePerson: number;
  hotelId?: number;
  hotelName?: string;
  includes?: string;
  excludes?: string;
  isActive: boolean;
  createdAt: string;
}

// Notification Types
export interface NotificationData {
  id: number;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  userId?: number;
  relatedBookingId?: number;
  createdAt: string;
}

// Payment Types
export interface PaymentData {
  id: number;
  bookingId: number;
  amount: number;
  method: PaymentMethod;
  date: string;
  reference?: string;
  notes?: string;
  createdAt: string;
}

// Expense Types
export interface ExpenseData {
  id: number;
  bookingId?: number;
  category: string;
  amount: number;
  date: string;
  notes?: string;
  createdAt: string;
}

// Petty Cash Types
export interface PettyCashData {
  id: number;
  txnCode: string;
  type: PettyCashType;
  amount: number;
  date: string;
  reference?: string;
  notes?: string;
  employeeId?: number;
  employeeName?: string;
  createdAt: string;
}

// Report Types
export interface DashboardStats {
  todayBookings: number;
  todayRevenue: number;
  pendingPayments: number;
  upcomingTrips: number;
  totalCustomers: number;
  activePackages: number;
  unreadNotifications: number;
}

export interface RevenueReport {
  totalRevenue: number;
  totalPaid: number;
  totalRemaining: number;
  totalExpenses: number;
  netProfit: number;
  period: {
    from: string;
    to: string;
  };
}



