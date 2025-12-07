import dayjs from 'dayjs';

export const generateCustomerCode = (): string => {
  const yearMonth = dayjs().format('YYYYMM');
  const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
  return `C-${yearMonth}-${random}`;
};

export const generateBookingCode = (): string => {
  const yearMonth = dayjs().format('YYYYMM');
  const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
  return `B-${yearMonth}-${random}`;
};

export const generatePartnerCode = (prefix: string = 'P'): string => {
  const count = Math.floor(Math.random() * 999).toString().padStart(3, '0');
  return `${prefix}-${count}`;
};

export const generatePettyCashCode = (): string => {
  const yearMonth = dayjs().format('YYYYMM');
  const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
  return `PC-${yearMonth}-${random}`;
};

export const generateUserCode = (count: number): string => {
  return `U-${count.toString().padStart(3, '0')}`;
};

export const generateEmployeeCode = (count: number): string => {
  return `EMP-${count.toString().padStart(3, '0')}`;
};

export const generateCompanyCode = (): string => {
  const yearMonth = dayjs().format('YYYYMM');
  const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
  return `COMP-${yearMonth}-${random}`;
};

export const generateLeadCode = (): string => {
  const yearMonth = dayjs().format('YYYYMM');
  const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
  return `L-${yearMonth}-${random}`;
};

