import { useQuery } from '@tanstack/react-query';
import api from '../../lib/api';
import { ArrowLeft, Download, Printer, FileText } from 'lucide-react';
import dayjs from 'dayjs';

interface BankStatementProps {
  accountId: number;
  dateRange: { from: string; to: string };
  onBack: () => void;
}

export default function BankStatement({ accountId, dateRange, onBack }: BankStatementProps) {
  // Fetch account details and transactions
  const { data: accountData, isLoading } = useQuery({
    queryKey: ['account-statement', accountId, dateRange],
    queryFn: async () => {
      const response = await api.get(`/accounting/account-statement/${accountId}`, {
        params: dateRange
      });
      return response.data.data;
    }
  });

  const handlePrint = () => {
    // Create a printable version
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    
    const printContent = `
      <!DOCTYPE html>
      <html dir="rtl">
        <head>
          <meta charset="UTF-8">
          <title>كشف حساب - ${accountData?.account?.name}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; direction: rtl; }
            .header { text-align: center; margin-bottom: 30px; }
            .info { margin-bottom: 20px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
            th { background-color: #f3f4f6; }
            .summary { background-color: #f9fafb; padding: 15px; margin: 20px 0; }
            .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; }
            .summary-item { text-align: center; }
            .summary-label { font-size: 14px; color: #666; }
            .summary-value { font-size: 20px; font-weight: bold; }
            @media print {
              body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>كشف حساب</h1>
            <h2>${accountData?.account?.name}</h2>
            <p>من ${dayjs(dateRange.from).format('YYYY/MM/DD')} إلى ${dayjs(dateRange.to).format('YYYY/MM/DD')}</p>
          </div>
          
          <div class="summary">
            <div class="summary-grid">
              <div class="summary-item">
                <div class="summary-label">الرصيد الافتتاحي</div>
                <div class="summary-value">${accountData?.summary?.openingBalance?.toLocaleString() || 0} ج.م</div>
              </div>
              <div class="summary-item">
                <div class="summary-label">إجمالي الإيرادات</div>
                <div class="summary-value" style="color: green;">+${accountData?.summary?.totalIn?.toLocaleString() || 0} ج.م</div>
              </div>
              <div class="summary-item">
                <div class="summary-label">إجمالي المصروفات</div>
                <div class="summary-value" style="color: red;">-${accountData?.summary?.totalOut?.toLocaleString() || 0} ج.م</div>
              </div>
              <div class="summary-item">
                <div class="summary-label">الرصيد الختامي</div>
                <div class="summary-value">${accountData?.summary?.closingBalance?.toLocaleString() || 0} ج.م</div>
              </div>
            </div>
          </div>
          
          <table>
            <thead>
              <tr>
                <th>التاريخ</th>
                <th>الكود</th>
                <th>الوصف</th>
                <th>مدين</th>
                <th>دائن</th>
                <th>الرصيد</th>
              </tr>
            </thead>
            <tbody>
              ${accountData?.transactions?.map((t: any) => `
                <tr>
                  <td>${dayjs(t.date).format('YYYY/MM/DD')}</td>
                  <td>${t.code}</td>
                  <td>${t.description}</td>
                  <td style="color: green;">${t.debit ? '+' + t.debit.toLocaleString() : '-'}</td>
                  <td style="color: red;">${t.credit ? '-' + t.credit.toLocaleString() : '-'}</td>
                  <td><strong>${t.balance?.toLocaleString() || 0}</strong></td>
                </tr>
              `).join('') || '<tr><td colspan="6" style="text-align: center;">لا توجد معاملات</td></tr>'}
            </tbody>
          </table>
          
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 500);
            };
          </script>
        </body>
      </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const handleExportPDF = async () => {
    try {
      // Create PDF using browser print with hidden iframe
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('الرجاء السماح بالنوافذ المنبثقة');
        return;
      }
      
      const pdfContent = `
        <!DOCTYPE html>
        <html dir="rtl">
          <head>
            <meta charset="UTF-8">
            <title>كشف حساب - ${accountData?.account?.name}</title>
            <style>
              @page { size: A4; margin: 20mm; }
              body { 
                font-family: 'Segoe UI', 'Cairo', Tahoma, sans-serif; 
                direction: rtl; 
                margin: 0;
                padding: 20px;
              }
              .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
              .header h1 { margin: 0; font-size: 28px; color: #333; }
              .header h2 { margin: 10px 0; font-size: 20px; color: #666; }
              .header p { margin: 5px 0; color: #888; }
              .summary { background-color: #f3f4f6; padding: 20px; margin: 20px 0; border-radius: 8px; }
              .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; }
              .summary-item { text-align: center; }
              .summary-label { font-size: 12px; color: #666; margin-bottom: 5px; }
              .summary-value { font-size: 18px; font-weight: bold; }
              table { width: 100%; border-collapse: collapse; margin-top: 20px; }
              th, td { border: 1px solid #ddd; padding: 10px; text-align: right; }
              th { background-color: #f3f4f6; font-weight: bold; }
              tr:nth-child(even) { background-color: #fafafa; }
              .debit { color: #059669; font-weight: bold; }
              .credit { color: #dc2626; font-weight: bold; }
              .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #ddd; padding-top: 20px; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>كشف حساب</h1>
              <h2>${accountData?.account?.name}</h2>
              <p>من ${dayjs(dateRange.from).format('YYYY/MM/DD')} إلى ${dayjs(dateRange.to).format('YYYY/MM/DD')}</p>
            </div>
            
            <div class="summary">
              <div class="summary-grid">
                <div class="summary-item">
                  <div class="summary-label">الرصيد الافتتاحي</div>
                  <div class="summary-value">${accountData?.summary?.openingBalance?.toLocaleString() || 0} ج.م</div>
                </div>
                <div class="summary-item">
                  <div class="summary-label">إجمالي الإيرادات</div>
                  <div class="summary-value debit">+${accountData?.summary?.totalIn?.toLocaleString() || 0} ج.م</div>
                </div>
                <div class="summary-item">
                  <div class="summary-label">إجمالي المصروفات</div>
                  <div class="summary-value credit">-${accountData?.summary?.totalOut?.toLocaleString() || 0} ج.م</div>
                </div>
                <div class="summary-item">
                  <div class="summary-label">الرصيد الختامي</div>
                  <div class="summary-value">${accountData?.summary?.closingBalance?.toLocaleString() || 0} ج.م</div>
                </div>
              </div>
            </div>
            
            <table>
              <thead>
                <tr>
                  <th>التاريخ</th>
                  <th>الكود</th>
                  <th>الوصف</th>
                  <th>مدين</th>
                  <th>دائن</th>
                  <th>الرصيد</th>
                </tr>
              </thead>
              <tbody>
                ${accountData?.transactions?.map((t: any) => `
                  <tr>
                    <td>${dayjs(t.date).format('YYYY/MM/DD')}</td>
                    <td style="font-family: monospace;">${t.code}</td>
                    <td>${t.description}</td>
                    <td class="debit">${t.debit ? '+' + t.debit.toLocaleString() : '-'}</td>
                    <td class="credit">${t.credit ? '-' + t.credit.toLocaleString() : '-'}</td>
                    <td><strong>${t.balance?.toLocaleString() || 0}</strong></td>
                  </tr>
                `).join('') || '<tr><td colspan="6" style="text-align: center;">لا توجد معاملات</td></tr>'}
              </tbody>
            </table>
            
            <div class="footer">
              <p>تم الطباعة في ${dayjs().format('YYYY/MM/DD HH:mm')}</p>
            </div>
            
            <script>
              window.onload = function() {
                // تأخير قصير للتأكد من تحميل الأنماط
                setTimeout(function() {
                  window.print();
                }, 500);
              };
              
              // إغلاق النافذة بعد الطباعة أو الإلغاء
              window.onafterprint = function() {
                setTimeout(function() { window.close(); }, 100);
              };
            </script>
          </body>
        </html>
      `;
      
      printWindow.document.write(pdfContent);
      printWindow.document.close();
    } catch (error) {
      console.error('Export error:', error);
      alert('حدث خطأ في التصدير');
    }
  };

  const handleExportExcel = async () => {
    try {
      const response = await api.get(`/accounting/export/statement/${accountId}`, {
        params: { ...dateRange, format: 'excel' },
        responseType: 'blob'
      });
      
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `statement-${accountId}-${dayjs().format('YYYYMMDD')}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Export error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5" />
          رجوع
        </button>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center gap-2"
          >
            <Printer className="w-4 h-4" />
            طباعة
          </button>
          <button
            onClick={handleExportPDF}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
          >
            <FileText className="w-4 h-4" />
            PDF
          </button>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Excel
          </button>
        </div>
      </div>

      {/* Account Info */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold">{accountData?.account?.name}</h2>
            <p className="text-gray-600">
              من {dayjs(dateRange.from).format('YYYY/MM/DD')} 
              إلى {dayjs(dateRange.to).format('YYYY/MM/DD')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-600">الرصيد الحالي</p>
            <p className="text-3xl font-bold text-indigo-600">
              {accountData?.account?.currentBalance?.toLocaleString() || 0} ج.م
            </p>
          </div>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-4 gap-4 mb-6 p-4 bg-gray-50 rounded-lg">
          <div>
            <p className="text-sm text-gray-600">الرصيد الافتتاحي</p>
            <p className="font-bold">{accountData?.summary?.openingBalance?.toLocaleString() || 0} ج.م</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">إجمالي الإيرادات</p>
            <p className="font-bold text-green-600">+{accountData?.summary?.totalIn?.toLocaleString() || 0} ج.م</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">إجمالي المصروفات</p>
            <p className="font-bold text-red-600">-{accountData?.summary?.totalOut?.toLocaleString() || 0} ج.م</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">الرصيد الختامي</p>
            <p className="font-bold">{accountData?.summary?.closingBalance?.toLocaleString() || 0} ج.م</p>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-right py-3 px-4">التاريخ</th>
                <th className="text-right py-3 px-4">الكود</th>
                <th className="text-right py-3 px-4">الوصف</th>
                <th className="text-right py-3 px-4">مدين</th>
                <th className="text-right py-3 px-4">دائن</th>
                <th className="text-right py-3 px-4">الرصيد</th>
              </tr>
            </thead>
            <tbody>
              {accountData?.transactions?.length > 0 ? (
                accountData.transactions.map((transaction: any) => (
                  <tr key={transaction.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">
                      {dayjs(transaction.date).format('YYYY/MM/DD')}
                    </td>
                    <td className="py-3 px-4 font-mono text-sm">
                      {transaction.code}
                    </td>
                    <td className="py-3 px-4">
                      {transaction.description}
                    </td>
                    <td className="py-3 px-4">
                      {transaction.debit ? (
                        <span className="text-green-600 font-bold">
                          +{transaction.debit.toLocaleString()}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="py-3 px-4">
                      {transaction.credit ? (
                        <span className="text-red-600 font-bold">
                          -{transaction.credit.toLocaleString()}
                        </span>
                      ) : '-'}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {transaction.balance?.toLocaleString() || 0}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-500">
                    لا توجد معاملات في هذه الفترة
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
