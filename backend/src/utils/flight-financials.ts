/**
 * 🧮 Flight Booking Financial Calculator
 * دوال ذكية لحساب التكاليف والأرباح والقيود المحاسبية تلقائياً
 */

export interface BookingFinancials {
    supplierCost: number;        // تكلفة الشركة
    agentCommission: number;     // عمولة الوكيل
    ticketPrice: number;         // سعر التذكرة
    totalAmount: number;         // الإجمالي
    netProfit: number;           // صافي الربح
    profitPercentage: number;    // نسبة الربح
}

/**
 * حساب التفاصيل المالية للحجز تلقائياً
 */
export function calculateBookingFinancials(data: {
    supplierCost: number;
    totalPassengers: number;
    agentCommission?: number;
    profitMargin?: number;       // هامش الربح المرغوب (%)
    sellingPrice?: number;        // سعر البيع (إذا محدد مسبقاً)
}): BookingFinancials {
    const {
        supplierCost,
        totalPassengers,
        agentCommission = 0,
        profitMargin = 15, // default 15% profit
        sellingPrice,
    } = data;

    // إذا كان سعر البيع محدد، احسب الربح منه
    if (sellingPrice) {
        const totalAmount = sellingPrice * totalPassengers;
        const totalCost = (supplierCost * totalPassengers) + agentCommission;
        const netProfit = totalAmount - totalCost;
        const profitPercentage = (netProfit / totalCost) * 100;

        return {
            supplierCost,
            agentCommission,
            ticketPrice: sellingPrice,
            totalAmount,
            netProfit,
            profitPercentage,
        };
    }

    // إذا لم يكن محدد، احسب سعر البيع من هامش الربح
    const totalCost = (supplierCost * totalPassengers) + agentCommission;
    const desiredProfit = totalCost * (profitMargin / 100);
    const totalAmount = totalCost + desiredProfit;
    const ticketPrice = totalAmount / totalPassengers;

    return {
        supplierCost,
        agentCommission,
        ticketPrice,
        totalAmount,
        netProfit: desiredProfit,
        profitPercentage: profitMargin,
    };
}

/**
 * حساب حالة الدفع للشركة
 */
export function calculateAirlinePaymentStatus(data: {
    supplierCost: number;
    totalPassengers: number;
    airlinePaidAmount: number;
}): {
    airlinePaymentStatus: 'pending' | 'partial' | 'paid';
    airlineRemainingAmount: number;
    airlineTotalDue: number;
} {
    const airlineTotalDue = data.supplierCost * data.totalPassengers;
    const airlineRemainingAmount = airlineTotalDue - data.airlinePaidAmount;

    let airlinePaymentStatus: 'pending' | 'partial' | 'paid' = 'pending';
    if (data.airlinePaidAmount >= airlineTotalDue) {
        airlinePaymentStatus = 'paid';
    } else if (data.airlinePaidAmount > 0) {
        airlinePaymentStatus = 'partial';
    }

    return {
        airlinePaymentStatus,
        airlineRemainingAmount,
        airlineTotalDue,
    };
}

/**
 * إنشاء قيد محاسبي تلقائي لحجز الطيران
 */
export interface JournalEntryData {
    date: string;
    description: string;
    debits: Array<{ accountName: string; accountId?: number; amount: number }>;
    credits: Array<{ accountName: string; accountId?: number; amount: number }>;
    reference: string;
}

export function generateBookingJournalEntry(data: {
    bookingReference: string;
    customerName: string;
    totalAmount: number;
    supplierCost: number;
    totalPassengers: number;
    netProfit: number;
    airlineNameAr: string;
    bookingDate: string;
}): JournalEntryData {
    const totalSupplierCost = data.supplierCost * data.totalPassengers;

    return {
        date: data.bookingDate,
        reference: `حجز طيران ${data.bookingReference}`,
        description: `حجز طيران ${data.bookingReference} - ${data.customerName} - ${data.airlineNameAr}`,
        debits: [
            {
                accountName: `مدينون - ${data.customerName}`,
                amount: data.totalAmount,
            },
        ],
        credits: [
            {
                accountName: `إيرادات الطيران`,
                amount: data.netProfit,
            },
            {
                accountName: `دائنون - ${data.airlineNameAr}`,
                amount: totalSupplierCost,
            },
        ],
    };
}

/**
 * إنشاء قيد محاسبي للدفع للشركة
 */
export function generateAirlinePaymentJournalEntry(data: {
    airlineNameAr: string;
    amount: number;
    paymentMethod: string;
    referenceNumber?: string;
    paymentDate: string;
}): JournalEntryData {
    const paymentAccount = data.paymentMethod === 'cash' ? 'الخزنة' :
        data.paymentMethod === 'bank_transfer' ? 'البنك' : 'حسابات الدفع';

    return {
        date: data.paymentDate,
        reference: `دفعة لشركة ${data.airlineNameAr} ${data.referenceNumber ? `- ${data.referenceNumber}` : ''}`,
        description: `دفع مستحقات شركة ${data.airlineNameAr}`,
        debits: [
            {
                accountName: `دائنون - ${data.airlineNameAr}`,
                amount: data.amount,
            },
        ],
        credits: [
            {
                accountName: paymentAccount,
                amount: data.amount,
            },
        ],
    };
}

/**
 * حساب ملخص حساب الشركة
 */
export function calculateAirlineSummary(transactions: Array<{
    debit: number;
    credit: number;
}>): {
    totalDebit: number;
    totalCredit: number;
    balance: number;
    balanceLabel: string;
} {
    const totalDebit = transactions.reduce((sum, t) => sum + (t.debit || 0), 0);
    const totalCredit = transactions.reduce((sum, t) => sum + (t.credit || 0), 0);
    const balance = totalCredit - totalDebit; // موجب = لنا عندهم، سالب = لهم علينا

    let balanceLabel = 'متوازن';
    if (balance > 0) {
        balanceLabel = 'لنا عندهم';
    } else if (balance < 0) {
        balanceLabel = 'لهم علينا';
    }

    return {
        totalDebit,
        totalCredit,
        balance,
        balanceLabel,
    };
}

/**
 * تحليل أداء الشركة
 */
export interface AirlinePerformance {
    totalBookings: number;
    totalRevenue: number;
    totalProfit: number;
    averageProfit: number;
    pendingPayments: number;
    lastSettlementDate?: string;
}

export function analyzeAirlinePerformance(data: {
    bookings: Array<{
        totalAmount: number;
        netProfit: number;
        airlinePaymentStatus: string;
        airlineRemainingAmount: number;
    }>;
    settlements: Array<{
        settlementDate: string;
    }>;
}): AirlinePerformance {
    const totalBookings = data.bookings.length;
    const totalRevenue = data.bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const totalProfit = data.bookings.reduce((sum, b) => sum + (b.netProfit || 0), 0);
    const averageProfit = totalBookings > 0 ? totalProfit / totalBookings : 0;

    const pendingPayments = data.bookings
        .filter(b => b.airlinePaymentStatus !== 'paid')
        .reduce((sum, b) => sum + (b.airlineRemainingAmount || 0), 0);

    const lastSettlement = data.settlements.length > 0
        ? data.settlements.sort((a, b) => b.settlementDate.localeCompare(a.settlementDate))[0]
        : null;

    return {
        totalBookings,
        totalRevenue,
        totalProfit,
        averageProfit,
        pendingPayments,
        lastSettlementDate: lastSettlement?.settlementDate,
    };
}
