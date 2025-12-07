import { z } from 'zod';

export const createBookingSchema = z.object({
  customerId: z.number().int().positive().optional().nullable(),
  customerName: z.string().min(2, 'Customer name is required'),
  customerPhone1: z.string().min(10, 'Phone number is required'),
  customerPhone2: z.string().optional(),
  employeeId: z.number().int().positive(),
  partnerId: z.number().int().positive().optional().nullable(), // Accept null
  packageId: z.number().int().positive().optional().nullable(), // Accept null
  tripDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format'),
  location: z.string().min(2, 'Location is required'),
  hotelId: z.number().int().positive().optional().nullable(), // Accept null
  nights: z.number().int().min(1, 'Nights must be at least 1'),
  adultsCount: z.number().int().min(1, 'At least 1 adult required'),
  childrenCount: z.number().int().min(0).default(0),
  basePricePp: z.number().min(0, 'Base price must be positive'),
  childPrice: z.number().min(0).default(0),
  baseBusSeats: z.number().int().min(0).default(0),
  baseBusSeatPrice: z.number().min(0).default(0),
  extraBusSeats: z.number().int().min(0).default(0),
  extraBusSeatPrice: z.number().min(0).default(0),
  roomsCount: z.number().int().min(1, 'At least 1 room required'),
  discountAmount: z.number().min(0).default(0),
  paidAmount: z.number().min(0).default(0),
  paymentMethod: z.enum(['cash', 'card', 'bank_transfer', 'installment']).optional(), // OLD - for backward compatibility
  paymentMethodId: z.number().int().positive().optional().nullable(), // NEW - accept null
  busCollection: z.number().min(0).default(0),
  expensesTotal: z.number().min(0).default(0),
  expensesDetails: z.string().optional(),
  status: z.enum(['pending', 'confirmed', 'partially_paid', 'paid', 'cancelled']).default('pending'),
  notes: z.string().optional(),
});

export const updateBookingSchema = createBookingSchema.partial();



