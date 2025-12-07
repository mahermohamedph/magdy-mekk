import { DepartmentType, SourceType } from '@/lib/departmentTransfer';

/**
 * Helper functions لاستخراج بيانات التحويل من أنواع مختلفة من الحجوزات
 */

export interface TransferData {
  sourceDepartment: DepartmentType;
  sourceType: SourceType;
  sourceId: number;
  sourceCode?: string;
  customerName?: string;
  customerId?: number;
  amount: number;
  meta?: Record<string, any>;
}

/**
 * استخراج بيانات التحويل من حجز عادي (Bookings)
 */
export function extractBookingTransferData(booking: any): TransferData {
  // Handle both booking object and bookingRow format
  const bookingData = booking.booking || booking;
  const customerData = booking.customer || bookingData.customer;
  
  return {
    sourceDepartment: 'bookings',
    sourceType: 'booking',
    sourceId: bookingData.id,
    sourceCode: bookingData.bookingCode,
    customerName: customerData?.name,
    customerId: customerData?.id,
    amount: Number(bookingData.paidAmount || 0),
    meta: {
      remainingAmount: bookingData.remainingAmount,
      totalPrice: bookingData.totalPrice,
      location: bookingData.location,
      tripDate: bookingData.tripDate,
      status: bookingData.status,
    },
  };
}

/**
 * استخراج بيانات التحويل من رحلة داخلية (InternalTrips)
 */
export function extractInternalTripTransferData(trip: any): TransferData {
  return {
    sourceDepartment: 'internal_trips',
    sourceType: 'internal_trip',
    sourceId: trip.id,
    sourceCode: `IT-${trip.id}`,
    customerName: trip.customerName,
    customerId: trip.customerId,
    amount: Number(trip.paidAmount || 0),
    meta: {
      totalAmount: trip.totalAmount,
      remainingAmount: trip.remainingAmount,
      city: trip.city,
      tripType: trip.tripType,
      tripDate: trip.tripDate,
      participants: trip.participants,
      isPartnership: trip.isPartnership,
      companyName: trip.companyName,
    },
  };
}

/**
 * استخراج بيانات التحويل من حجز حافلة (Bus Bookings)
 */
export function extractBusBookingTransferData(reservation: any): TransferData {
  const sourceType: SourceType = reservation.isPartnership ? 'bus_booking' : 'bus_booking';
  
  return {
    sourceDepartment: 'buses',
    sourceType,
    sourceId: reservation.id,
    sourceCode: `BUS-${reservation.id}`,
    customerName: reservation.customerName,
    customerId: reservation.customerId,
    amount: Number(reservation.paidAmount || reservation.pricePerSeat || reservation.price || 0),
    meta: {
      seatNumber: reservation.seatNumber,
      seatNumbers: reservation.seatNumbers,
      routeFrom: reservation.routeFrom,
      routeTo: reservation.routeTo,
      tripDate: reservation.tripDate,
      busName: reservation.busName,
      isInternal: reservation.isInternal,
      isPartnership: reservation.isPartnership,
      pricePerSeat: reservation.pricePerSeat,
    },
  };
}

/**
 * استخراج بيانات التحويل من حجز طيران (Flight Bookings)
 */
export function extractFlightBookingTransferData(booking: any): TransferData {
  return {
    sourceDepartment: 'flights',
    sourceType: 'flight_booking',
    sourceId: booking.id,
    sourceCode: booking.bookingReference || `FL-${booking.id}`,
    customerName: booking.customerName,
    customerId: booking.customerId,
    amount: Number(booking.paidAmount || 0),
    meta: {
      totalAmount: booking.totalAmount,
      remainingAmount: booking.remainingAmount,
      departureCity: booking.departureCity,
      arrivalCity: booking.arrivalCity,
      departureDate: booking.departureDate,
      returnDate: booking.returnDate,
      airline: booking.airline,
      flightNumber: booking.flightNumber,
      totalPassengers: booking.totalPassengers,
    },
  };
}

/**
 * استخراج بيانات التحويل من حجز حج/عمرة (Pilgrimage)
 */
export function extractPilgrimageTransferData(booking: any, type: 'hajj' | 'umrah' | 'visa'): TransferData {
  const sourceType: SourceType = type === 'hajj' ? 'hajj' : type === 'umrah' ? 'umrah' : 'visa';
  
  return {
    sourceDepartment: 'pilgrimage',
    sourceType,
    sourceId: booking.id,
    sourceCode: booking.bookingCode || booking.bookingReference || booking.applicationNumber || `${type.toUpperCase()}-${booking.id}`,
    customerName: booking.customerName || booking.pilgrimName || booking.applicantName,
    customerId: booking.customerId,
    amount: Number(booking.paidAmount || 0),
    meta: {
      totalAmount: booking.totalAmount,
      remainingAmount: booking.remainingAmount,
      travelDate: booking.travelDate,
      returnDate: booking.returnDate,
      packageName: booking.packageName,
      groupId: booking.groupId,
      type,
      passportNumber: booking.passportNumber,
      visaType: booking.visaType,
      visaCountry: booking.visaCountry,
    },
  };
}

/**
 * استخراج بيانات التحويل من حجز غرفة B2B
 */
export function extractB2BRoomTransferData(booking: any): TransferData {
  return {
    sourceDepartment: 'b2b',
    sourceType: 'b2b_room',
    sourceId: booking.id,
    sourceCode: booking.receiptNumber || `B2B-ROOM-${booking.id}`,
    customerName: booking.customerName,
    amount: Number(booking.paidAmount || 0),
    meta: {
      totalAmount: booking.sellingPrice,
      remainingAmount: booking.remainingAmount,
      hotelName: booking.hotelName,
      hotelCity: booking.hotelCity,
      checkInDate: booking.checkInDate,
      checkOutDate: booking.checkOutDate,
      nightsCount: booking.nightsCount,
      roomsCount: booking.roomsCount,
      transactionType: booking.transactionType,
      companyId: booking.companyId,
    },
  };
}

/**
 * استخراج بيانات التحويل من حجز نقل B2B
 */
export function extractB2BTransportTransferData(booking: any): TransferData {
  return {
    sourceDepartment: 'b2b',
    sourceType: 'b2b_transport',
    sourceId: booking.id,
    sourceCode: booking.receiptNumber || `B2B-TRANS-${booking.id}`,
    customerName: booking.customerName,
    amount: Number(booking.paidAmount || 0),
    meta: {
      totalAmount: booking.sellingPrice,
      remainingAmount: booking.remainingAmount,
      seatNumber: booking.seatNumber,
      busTripId: booking.busTripId,
      companyId: booking.companyId,
    },
  };
}

/**
 * استخراج بيانات التحويل من حجز طيران B2B
 */
export function extractB2BFlightTransferData(booking: any): TransferData {
  return {
    sourceDepartment: 'b2b',
    sourceType: 'b2b_flight',
    sourceId: booking.id,
    sourceCode: booking.receiptNumber || `B2B-FLIGHT-${booking.id}`,
    customerName: booking.customerName,
    amount: Number(booking.paidAmount || 0),
    meta: {
      totalAmount: booking.sellingPrice,
      remainingAmount: booking.remainingAmount,
      departureCity: booking.departureCity,
      arrivalCity: booking.arrivalCity,
      departureDate: booking.departureDate,
      companyId: booking.companyId,
    },
  };
}

/**
 * استخراج بيانات التحويل من حجز حج/عمرة B2B
 */
export function extractB2BHajjUmrahTransferData(booking: any): TransferData {
  return {
    sourceDepartment: 'b2b',
    sourceType: 'b2b_hajj_umrah_visa',
    sourceId: booking.id,
    sourceCode: booking.receiptNumber || `B2B-HAJJ-${booking.id}`,
    customerName: booking.customerName,
    amount: Number(booking.paidAmount || 0),
    meta: {
      totalAmount: booking.sellingPrice,
      remainingAmount: booking.remainingAmount,
      bookingType: booking.bookingType,
      travelDate: booking.travelDate,
      companyId: booking.companyId,
    },
  };
}

