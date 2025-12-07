import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  FileText,
  Download,
  Printer,
  TrendingUp,
  BarChart3,
  Activity,
  Calendar,
  PieChart
} from 'lucide-react';
import toast from 'react-hot-toast';
import { exportToCSV, exportToHTML, printReport } from '@/utils/exportUtils';

interface ReportData {
  income: number;
  expenses: number;
  netProfit: number;
  assets: number;
  liabilities: number;
  equity: number;
  cashFlow: number;
  accountsReceivable: number;
  accountsPayable: number;
  inventory: number;
}

export const FinancialReports = () => {
  const [reportType, setReportType] = useState<'income' | 'balance' | 'cashflow' | 'trial'>('income');
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().setDate(1)).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });

  // Fetch financial data
  const { data: reportData, isLoading } = useQuery({
    queryKey: ['financial-reports', reportType, dateRange],
    queryFn: async () => {
      try {
        const response = await api.get(`/reports/financial/${reportType}`, {
          params: dateRange
        });
        return response.data.data;
      } catch (error) {
        console.error('Error fetching report:', error);
        return null;
      }
    }
  });

  // Export to Excel (CSV)
  const exportToExcel = () => {
    if (!reportData) return;
    
    const dataToExport = reportType === 'income' ? [
      { 'البند': 'الإيرادات', 'المبلغ': reportData.income || 0 },
      { 'البند': 'المصروفات', 'المبلغ': reportData.expenses || 0 },
      { 'البند': 'صافي الربح', 'المبلغ': reportData.netProfit || 0 }
    ] : reportType === 'balance' ? [
      { 'البند': 'الأصول', 'المبلغ': reportData.assets || 0 },
      { 'البند': 'الخصوم', 'المبلغ': reportData.liabilities || 0 },
      { 'البند': 'حقوق الملكية', 'المبلغ': reportData.equity || 0 }
    ] : [];
    
    exportToCSV(dataToExport, `تقرير_${reportType}`);
    toast.success('تم تصدير التقرير بنجاح');
  };

  // Export to HTML (as PDF alternative)
  const exportToPDF = () => {
    if (!reportData) return;
    
    const dataToExport = reportType === 'income' ? [
      { 'البند': 'الإيرادات', 'المبلغ': `${(reportData.income || 0).toLocaleString()} جنيه` },
      { 'البند': 'المصروفات', 'المبلغ': `${(reportData.expenses || 0).toLocaleString()} جنيه` },
      { 'البند': 'صافي الربح', 'المبلغ': `${(reportData.netProfit || 0).toLocaleString()} جنيه` }
    ] : reportType === 'balance' ? [
      { 'البند': 'الأصول', 'المبلغ': `${(reportData.assets || 0).toLocaleString()} جنيه` },
      { 'البند': 'الخصوم', 'المبلغ': `${(reportData.liabilities || 0).toLocaleString()} جنيه` },
      { 'البند': 'حقوق الملكية', 'المبلغ': `${(reportData.equity || 0).toLocaleString()} جنيه` }
    ] : [];
    
    const title = reportType === 'income' ? 'قائمة الدخل' : 
                  reportType === 'balance' ? 'الميزانية العمومية' :
                  reportType === 'cashflow' ? 'التدفق النقدي' : 'ميزان المراجعة';
    
    exportToHTML(dataToExport, title, `تقرير_${reportType}`);
    toast.success('تم تصدير التقرير بنجاح');
  };

  // Print report
  const handlePrintReport = () => {
    printReport('report-content', 'التقرير المالي');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold mb-2">التقارير المالية</h2>
            <p className="text-white/90">تقارير شاملة ومفصلة للوضع المالي</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={exportToExcel}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              Excel
            </button>
            <button
              onClick={exportToPDF}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2"
            >
              <FileText className="w-5 h-5" />
              PDF
            </button>
            <button
              onClick={handlePrintReport}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2"
            >
              <Printer className="w-5 h-5" />
              طباعة
            </button>
          </div>
        </div>

        {/* Date Range */}
        <div className="flex items-center gap-4">
          <Calendar className="w-5 h-5" />
          <input
            type="date"
            value={dateRange.from}
            onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value }))}
            className="px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/70"
          />
          <span>إلى</span>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value }))}
            className="px-3 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/70"
          />
        </div>
      </div>

      {/* Report Type Tabs */}
      <div className="bg-white rounded-xl shadow-sm p-1">
        <div className="flex gap-1">
          {[
            { id: 'income', label: 'قائمة الدخل', icon: TrendingUp },
            { id: 'balance', label: 'الميزانية العمومية', icon: BarChart3 },
            { id: 'cashflow', label: 'التدفق النقدي', icon: Activity },
            { id: 'trial', label: 'ميزان المراجعة', icon: PieChart }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setReportType(tab.id as any)}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-colors ${
                reportType === tab.id
                  ? 'bg-indigo-50 text-indigo-600 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Report Content */}
      <div id="report-content" className="bg-white rounded-xl shadow-sm p-6">
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          </div>
        ) : (
          <>
            {reportType === 'income' && (
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">قائمة الدخل</h3>
                
                <div className="space-y-4">
                  <div className="border-b pb-4">
                    <h4 className="font-bold text-gray-700 mb-3">الإيرادات</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>إيرادات المبيعات</span>
                        <span className="font-bold">150,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>إيرادات الخدمات</span>
                        <span className="font-bold">50,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>إيرادات أخرى</span>
                        <span className="font-bold">10,000 جنيه</span>
                      </div>
                      <div className="flex justify-between font-bold text-green-600 pt-2 border-t">
                        <span>إجمالي الإيرادات</span>
                        <span>210,000 جنيه</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-b pb-4">
                    <h4 className="font-bold text-gray-700 mb-3">المصروفات</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>تكلفة البضاعة المباعة</span>
                        <span className="font-bold">80,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الرواتب والأجور</span>
                        <span className="font-bold">40,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الإيجار</span>
                        <span className="font-bold">15,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>مصروفات أخرى</span>
                        <span className="font-bold">10,000 جنيه</span>
                      </div>
                      <div className="flex justify-between font-bold text-red-600 pt-2 border-t">
                        <span>إجمالي المصروفات</span>
                        <span>145,000 جنيه</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-4">
                    <div className="flex justify-between items-center">
                      <span className="text-xl font-bold">صافي الربح</span>
                      <span className="text-2xl font-bold text-green-600">65,000 جنيه</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {reportType === 'balance' && (
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-gray-800 mb-4">الميزانية العمومية</h3>
                
                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h4 className="font-bold text-gray-700 border-b pb-2">الأصول</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>النقدية</span>
                        <span className="font-bold">100,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الذمم المدينة</span>
                        <span className="font-bold">50,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>المخزون</span>
                        <span className="font-bold">75,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الأصول الثابتة</span>
                        <span className="font-bold">200,000 جنيه</span>
                      </div>
                      <div className="flex justify-between font-bold text-blue-600 pt-2 border-t">
                        <span>إجمالي الأصول</span>
                        <span>425,000 جنيه</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-bold text-gray-700 border-b pb-2">الخصوم وحقوق الملكية</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>الذمم الدائنة</span>
                        <span className="font-bold">30,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>القروض قصيرة الأجل</span>
                        <span className="font-bold">45,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>رأس المال</span>
                        <span className="font-bold">300,000 جنيه</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الأرباح المحتجزة</span>
                        <span className="font-bold">50,000 جنيه</span>
                      </div>
                      <div className="flex justify-between font-bold text-purple-600 pt-2 border-t">
                        <span>إجمالي الخصوم وحقوق الملكية</span>
                        <span>425,000 جنيه</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
