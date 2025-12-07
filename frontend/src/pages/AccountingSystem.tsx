import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  FileText,
  TrendingUp,
  Calendar,
  Download,
  Printer,
  Search,
  Filter,
  Eye,
  CreditCard,
  Building2,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  BookOpen,
  BarChart3,
  Activity,
  Receipt,
  Calculator,
  FileSpreadsheet,
  FilePlus,
  ArrowRightLeft
} from 'lucide-react';
import { exportToCSV, exportToHTML, printReport } from '@/utils/exportUtils';
import toast from 'react-hot-toast';
import BankStatementComponent from '../components/accounting/BankStatement';
import { AccountantTransfersTab } from '@/components/accounting/AccountantTransfersTab';

export const AccountingSystem = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'statements' | 'ledger' | 'journal' | 'reports' | 'transfers'>('overview');
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [dateRange, setDateRange] = useState({
    from: new Date(new Date().setMonth(new Date().getMonth() - 1)).toISOString().split('T')[0],
    to: new Date().toISOString().split('T')[0]
  });
  const [, setShowJournalModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch comprehensive statement
  const { data: comprehensiveData } = useQuery({
    queryKey: ['comprehensive-statement', dateRange],
    queryFn: async () => {
      const response = await api.get('/accounting/comprehensive-statement', {
        params: dateRange
      });
      return response.data.data;
    }
  });

  // Fetch general ledger
  const { data: ledgerData, isLoading: loadingLedger } = useQuery({
    queryKey: ['general-ledger', dateRange, searchTerm],
    queryFn: async () => {
      const response = await api.get('/accounting/general-ledger', {
        params: { ...dateRange, search: searchTerm, limit: 100 }
      });
      return response.data.data;
    },
    enabled: activeTab === 'ledger'
  });

  // Fetch journal entries
  const { data: journalData, isLoading: loadingJournal } = useQuery({
    queryKey: ['journal-entries', dateRange],
    queryFn: async () => {
      const response = await api.get('/accounting/journal-entries', {
        params: dateRange
      });
      return response.data.data;
    },
    enabled: activeTab === 'journal'
  });

  // Fetch cash flow
  const { data: cashFlowData } = useQuery({
    queryKey: ['cash-flow', dateRange],
    queryFn: async () => {
      const response = await api.get('/accounting/cash-flow', {
        params: dateRange
      });
      return response.data.data;
    }
  });

  // Export functions
  const exportStatement = (accountId?: number) => {
    const dataToExport = accountId 
      ? comprehensiveData?.statements.find((s: any) => s.method.id === accountId)?.recentTransactions || []
      : ledgerData?.entries || [];

    if (!dataToExport.length) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }

    const formatted = dataToExport.map((t: any) => ({
      'التاريخ': t.date || t.entryDate,
      'الرمز': t.code || t.entryCode,
      'الوصف': t.description,
      'مدين': t.debit || 0,
      'دائن': t.credit || 0,
      'الرصيد': t.balance || 0,
      'النوع': t.type || t.entryType,
      'المرجع': t.referenceCode || ''
    }));

    exportToCSV(formatted, `كشف_حساب_${new Date().toISOString().split('T')[0]}`);
    toast.success('تم تصدير البيانات بنجاح');
  };

  const printStatement = () => {
    printReport('accounting-content', 'كشف الحساب');
  };

  // Generate financial report
  const generateReport = async (type: string) => {
    try {
      const response = await api.get(`/accounting/financial-reports/${type}`, {
        params: dateRange
      });
      
      if (response.data.success) {
        const reportData = response.data.data;
        
        // Create CSV data based on report type
        let csvData: any[] = [];
        let filename = '';
        
        if (type === 'income_statement') {
          filename = 'قائمة_الدخل';
          csvData = [
            ['البند', 'المبلغ'],
            ['إجمالي الإيرادات', reportData.data?.revenues?.total || 0],
            ['إجمالي المصروفات', reportData.data?.expenses?.total || 0],
            ['صافي الربح', reportData.data?.netIncome || 0],
            ['هامش الربح %', reportData.data?.profitMargin?.toFixed(2) || 0]
          ];
        } else if (type === 'balance_sheet') {
          filename = 'الميزانية_العمومية';
          csvData = [
            ['البند', 'المبلغ'],
            ['الأصول', reportData.data?.totalAssets || 0],
            ['الالتزامات', reportData.data?.totalLiabilities || 0],
            ['حقوق الملكية', reportData.data?.totalEquity || 0]
          ];
        } else if (type === 'trial_balance') {
          filename = 'ميزان_المراجعة';
          csvData = [
            ['رمز الحساب', 'اسم الحساب', 'مدين', 'دائن'],
            ...(reportData.data?.accounts || []).map((acc: any) => [
              acc.accountCode,
              acc.accountName,
              acc.debit || 0,
              acc.credit || 0
            ])
          ];
        } else {
          filename = 'تقرير_مالي';
          csvData = [
            ['البيانات', 'غير متوفرة'],
          ];
        }
        
        // Convert to CSV and download
        const csv = csvData.map(row => row.join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        toast.success(`تم تصدير تقرير ${getReportName(type)} بنجاح`);
      }
    } catch (error) {
      console.error('Generate report error:', error);
      toast.error('فشل توليد التقرير');
    }
  };

  const getReportName = (type: string) => {
    const names: any = {
      income_statement: 'قائمة الدخل',
      balance_sheet: 'الميزانية العمومية',
      cash_flow: 'التدفق النقدي',
      trial_balance: 'ميزان المراجعة'
    };
    return names[type] || type;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Calculator className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold">النظام المحاسبي المتكامل</h1>
              <p className="text-white/90 text-sm mt-1">نظام محاسبي ذكي يتتبع كل المعاملات المالية</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => exportStatement()}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg flex items-center gap-2"
            >
              <Download className="w-5 h-5" />
              تصدير
            </button>
            <button
              onClick={printStatement}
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
            onChange={(e) => setDateRange({ ...dateRange, from: e.target.value })}
            className="px-3 py-1 bg-white/20 border border-white/30 rounded text-white placeholder-white/70"
          />
          <span>إلى</span>
          <input
            type="date"
            value={dateRange.to}
            onChange={(e) => setDateRange({ ...dateRange, to: e.target.value })}
            className="px-3 py-1 bg-white/20 border border-white/30 rounded text-white placeholder-white/70"
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-lg">
        <div className="border-b">
          <div className="flex">
            {[
              { id: 'overview', label: 'نظرة عامة', icon: BarChart3 },
              { id: 'statements', label: 'كشوف الحسابات', icon: FileText },
              { id: 'ledger', label: 'دفتر الأستاذ', icon: BookOpen },
              { id: 'journal', label: 'دفتر اليومية', icon: Receipt },
              { id: 'reports', label: 'التقارير المالية', icon: FileSpreadsheet },
              { id: 'transfers', label: 'تحويلات المحاسب', icon: ArrowRightLeft }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                    activeTab === tab.id
                      ? 'text-indigo-600 border-b-2 border-indigo-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div id="accounting-content" className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Wallet className="w-8 h-8 text-green-600" />
                    <span className="text-2xl font-bold text-green-700">
                      {comprehensiveData?.totals.totalBalance?.toLocaleString() || 0} ج.م
                    </span>
                  </div>
                  <h3 className="text-gray-600 text-sm">إجمالي الأرصدة</h3>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <ArrowUpRight className="w-8 h-8 text-blue-600" />
                    <span className="text-2xl font-bold text-blue-700">
                      {comprehensiveData?.totals.totalIn?.toLocaleString() || 0} ج.م
                    </span>
                  </div>
                  <h3 className="text-gray-600 text-sm">إجمالي الإيرادات</h3>
                </div>

                <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <ArrowDownRight className="w-8 h-8 text-red-600" />
                    <span className="text-2xl font-bold text-red-700">
                      {comprehensiveData?.totals.totalOut?.toLocaleString() || 0} ج.م
                    </span>
                  </div>
                  <h3 className="text-gray-600 text-sm">إجمالي المصروفات</h3>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <Activity className="w-8 h-8 text-purple-600" />
                    <span className="text-2xl font-bold text-purple-700">
                      {comprehensiveData?.totals.totalTransactions || 0}
                    </span>
                  </div>
                  <h3 className="text-gray-600 text-sm">عدد المعاملات</h3>
                </div>
              </div>

              {/* Cash Flow Summary */}
              {cashFlowData && (
                <div className="bg-gray-50 rounded-xl p-6">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-indigo-600" />
                    التدفق النقدي
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">التدفقات الداخلة</p>
                      <p className="text-xl font-bold text-green-600">
                        +{cashFlowData.totals?.totalInflow?.toLocaleString() || 0} ج.م
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">التدفقات الخارجة</p>
                      <p className="text-xl font-bold text-red-600">
                        -{cashFlowData.totals?.totalOutflow?.toLocaleString() || 0} ج.م
                      </p>
                    </div>
                    <div className="bg-white rounded-lg p-4">
                      <p className="text-sm text-gray-600 mb-1">صافي التدفق</p>
                      <p className={`text-xl font-bold ${(cashFlowData.totals?.netCashFlow || 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {(cashFlowData.totals?.netCashFlow || 0) >= 0 ? '+' : ''}{cashFlowData.totals?.netCashFlow?.toLocaleString() || 0} ج.م
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Accounts Overview */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-indigo-600" />
                  الحسابات والأرصدة
                </h3>
                {comprehensiveData?.statements?.map((statement: any) => (
                  <div key={statement.method.id} className="bg-gray-50 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        {statement.method.type === 'cash' ? (
                          <Wallet className="w-6 h-6 text-green-600" />
                        ) : (
                          <Building2 className="w-6 h-6 text-blue-600" />
                        )}
                        <div>
                          <h4 className="font-bold">{statement.method.name}</h4>
                          <p className="text-sm text-gray-600">{statement.method.type === 'cash' ? 'نقدي' : 'بنكي'}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">{statement.method.currentBalance?.toLocaleString() || 0} ج.م</p>
                        <p className="text-sm text-gray-600">{statement.summary.transactionCount || 0} معاملة</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600">إيرادات</p>
                        <p className="font-bold text-green-600">+{statement.summary.totalIn?.toLocaleString() || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">مصروفات</p>
                        <p className="font-bold text-red-600">-{statement.summary.totalOut?.toLocaleString() || 0}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setSelectedAccount(statement.method.id);
                        setActiveTab('statements');
                      }}
                      className="w-full py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      عرض كشف الحساب
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bank Statements Tab */}
          {activeTab === 'statements' && (
            <div className="space-y-6">
              {selectedAccount ? (
                <BankStatementComponent 
                  accountId={selectedAccount} 
                  dateRange={dateRange}
                  onBack={() => setSelectedAccount(null)}
                />
              ) : (
                <div className="text-center py-12">
                  <p className="text-gray-500">اختر حساب من النظرة العامة لعرض كشف الحساب</p>
                </div>
              )}
            </div>
          )}

          {/* General Ledger Tab */}
          {activeTab === 'ledger' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1 relative">
                  <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="بحث في دفتر الأستاذ..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pr-10 px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button className="px-4 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  فلترة
                </button>
              </div>

              {loadingLedger ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">التاريخ</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الرمز</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الوصف</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">مدين</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">دائن</th>
                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">الرصيد</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {ledgerData?.entries?.map((entry: any) => (
                        <tr key={entry.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm">{entry.entryDate}</td>
                          <td className="px-4 py-3 text-sm font-medium">{entry.entryCode}</td>
                          <td className="px-4 py-3 text-sm">{entry.description}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 text-xs rounded-full ${
                              entry.entryType === 'receipt' ? 'bg-green-100 text-green-700' :
                              entry.entryType === 'payment' ? 'bg-blue-100 text-blue-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {entry.entryType}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-green-600">
                            {entry.debit > 0 ? entry.debit.toLocaleString() : '-'}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-red-600">
                            {entry.credit > 0 ? entry.credit.toLocaleString() : '-'}
                          </td>
                          <td className="px-4 py-3 text-sm font-bold">{entry.balance?.toLocaleString() || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Journal Entries Tab */}
          {activeTab === 'journal' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold">قيود اليومية</h3>
                <button
                  onClick={() => setShowJournalModal(true)}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2"
                >
                  <FilePlus className="w-5 h-5" />
                  قيد جديد
                </button>
              </div>

              {loadingJournal ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                </div>
              ) : (
                <div className="space-y-4">
                  {journalData?.map((entry: any) => (
                    <div key={entry.id} className="bg-gray-50 rounded-xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h4 className="font-bold">{entry.journalCode}</h4>
                          <p className="text-sm text-gray-600">{entry.entryDate}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-sm ${
                          entry.status === 'posted' ? 'bg-green-100 text-green-700' :
                          entry.status === 'draft' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {entry.status === 'posted' ? 'مرحل' : 'مسودة'}
                        </span>
                      </div>
                      <p className="text-gray-700 mb-4">{entry.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Financial Reports Tab */}
          {activeTab === 'reports' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { id: 'income_statement', name: 'قائمة الدخل', icon: TrendingUp, color: 'green' },
                { id: 'balance_sheet', name: 'الميزانية العمومية', icon: BarChart3, color: 'blue' },
                { id: 'cash_flow', name: 'التدفق النقدي', icon: Activity, color: 'purple' },
                { id: 'trial_balance', name: 'ميزان المراجعة', icon: Calculator, color: 'orange' }
              ].map((report) => {
                const Icon = report.icon;
                return (
                  <div
                    key={report.id}
                    className="bg-white border-2 border-gray-200 rounded-xl p-6 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => generateReport(report.id)}
                  >
                    <Icon className="w-12 h-12 text-indigo-600 mb-4" />
                    <h4 className="font-bold text-lg mb-2">{report.name}</h4>
                    <p className="text-sm text-gray-600">اضغط لتوليد التقرير</p>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'transfers' && (
            <AccountantTransfersTab />
          )}
        </div>
      </div>
    </div>
  );
};
