import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';

export interface ReceiptData {
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  tripDate: string;
  city: string;
  hotel: string;
  nights: number;
  adults: number;
  children: number;
  totalPrice: number;
  paidAmount: number;
  remainingAmount: number;
  paymentMethod?: string;
  companyName?: string;
  companyPhone?: string;
  companyPolicy?: string;
}

/**
 * Generate booking receipt PDF
 */
export async function generateBookingReceipt(data: ReceiptData): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      // Create receipts directory if not exists
      const receiptsDir = path.join(process.cwd(), 'receipts');
      if (!fs.existsSync(receiptsDir)) {
        fs.mkdirSync(receiptsDir, { recursive: true });
      }

      const filename = `receipt_${data.bookingCode}_${Date.now()}.pdf`;
      const filepath = path.join(receiptsDir, filename);

      const doc = new PDFDocument({ margin: 50 });
      const stream = fs.createWriteStream(filepath);

      doc.pipe(stream);

      // Header
      doc
        .fontSize(20)
        .text(data.companyName || 'Tourism Management System', { align: 'center' })
        .fontSize(12)
        .text(data.companyPhone || '', { align: 'center' })
        .moveDown();

      // Title
      doc
        .fontSize(16)
        .text('Booking Receipt / إيصال حجز', { align: 'center' })
        .moveDown();

      // Booking details
      doc
        .fontSize(12)
        .text(`Booking Code / رقم الحجز: ${data.bookingCode}`)
        .text(`Customer / العميل: ${data.customerName}`)
        .text(`Phone / الهاتف: ${data.customerPhone}`)
        .text(`Date / التاريخ: ${data.tripDate}`)
        .text(`Destination / الوجهة: ${data.city}`)
        .text(`Hotel / الفندق: ${data.hotel}`)
        .text(`Nights / الليالي: ${data.nights}`)
        .text(`Adults / بالغين: ${data.adults}`)
        .text(`Children / أطفال: ${data.children}`)
        .moveDown();

      // Payment details
      doc
        .fontSize(14)
        .text('Payment Details / تفاصيل الدفع', { underline: true })
        .fontSize(12)
        .moveDown(0.5)
        .text(`Total / الإجمالي: ${data.totalPrice} EGP`)
        .text(`Paid / المدفوع: ${data.paidAmount} EGP`)
        .text(`Remaining / المتبقي: ${data.remainingAmount} EGP`);

      if (data.paymentMethod) {
        doc.text(`Payment Method / طريقة الدفع: ${data.paymentMethod}`);
      }

      // Policy
      if (data.companyPolicy) {
        doc
          .moveDown()
          .fontSize(10)
          .text('Terms & Conditions / الشروط والأحكام', { underline: true })
          .fontSize(9)
          .text(data.companyPolicy, { align: 'right' });
      }

      // Footer
      doc
        .moveDown()
        .fontSize(10)
        .text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });

      doc.end();

      stream.on('finish', () => {
        resolve(filepath);
      });

      stream.on('error', (error) => {
        reject(error);
      });
    } catch (error) {
      reject(error);
    }
  });
}

