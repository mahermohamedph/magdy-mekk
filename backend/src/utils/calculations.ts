export const calculateBookingTotal = (data: {
  adultsCount: number;
  childrenCount: number;
  basePricePp: number;
  childPrice: number;
  baseBusSeats: number;
  baseBusSeatPrice: number;
  extraBusSeats: number;
  extraBusSeatPrice: number;
  discountAmount: number;
}): number => {
  const adultsTotal = data.adultsCount * data.basePricePp;
  const childrenTotal = data.childrenCount * data.childPrice;
  const baseBusTotal = data.baseBusSeats * data.baseBusSeatPrice;
  const extraBusTotal = data.extraBusSeats * data.extraBusSeatPrice;
  
  const total = adultsTotal + childrenTotal + baseBusTotal + extraBusTotal - data.discountAmount;
  return Math.max(0, total);
};

export const calculateCommission = (
  totalPrice: number,
  commissionType: 'percent' | 'fixed',
  commissionValue: number
): number => {
  if (commissionType === 'percent') {
    return (totalPrice * commissionValue) / 100;
  }
  return commissionValue;
};



