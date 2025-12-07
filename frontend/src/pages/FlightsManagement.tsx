import React, { useState } from 'react';
import { Plane, Users, Calculator, Plus, Search, List, TrendingUp, DollarSign, ArrowRightLeft } from 'lucide-react';
import SmartBookingForm from '../components/flights/SmartBookingForm';
import AccountingSection from '../components/flights/AccountingSection';
import AllBookingsSection from '../components/flights/AllBookingsSection';
import ProfitReportSection from '../components/flights/ProfitReportSection';
import AirlineSettlementsSection from '../components/flights/AirlineSettlementsSection';
import { AirlineModal } from '../components/flights/AirlineModal';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

export function FlightsManagement() {
  const [activeTab, setActiveTab] = useState<'sales' | 'partners' | 'accounting' | 'all_bookings' | 'profit' | 'settlements' | 'transfers'>('sales');
  const [showAirlineModal, setShowAirlineModal] = useState(false);
  const [selectedAirline, setSelectedAirline] = useState<any>(null);
  const [partnerSearch, setPartnerSearch] = useState('');

  // Fetch Airlines for Partners Tab
  const { data: airlines, isLoading } = useQuery({
    queryKey: ['airlines'],
    queryFn: async () => {
      const res = await api.get('/flights/airlines');
      return res.data.data;
    }
  });

  const filteredAirlines = airlines?.filter((airline: any) =>
    airline.nameAr?.toLowerCase().includes(partnerSearch.toLowerCase()) ||
    airline.nameEn?.toLowerCase().includes(partnerSearch.toLowerCase()) ||
    airline.code?.toLowerCase().includes(partnerSearch.toLowerCase())
  );

  return (
    <div className="p-6 max-w-[1600px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Plane className="w-8 h-8 text-blue-600" />
            نظام إدارة الطيران الذكي
          </h1>
          <p className="text-gray-500 mt-1">إدارة الحجوزات، الشركاء، والحسابات المالية في مكان واحد</p>
        </div>

        <div className="flex bg-gray-100 p-1 rounded-xl overflow-x-auto">
          <button
            onClick={() => setActiveTab('sales')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'sales' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <Plane className="w-4 h-4" />
            المبيعات (حجز جديد)
          </button>
          <button
            onClick={() => setActiveTab('all_bookings')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'all_bookings' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <List className="w-4 h-4" />
            كل الحجوزات
          </button>
          <button
            onClick={() => setActiveTab('partners')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'partners' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <Users className="w-4 h-4" />
            الشركاء (شركات الطيران)
          </button>
          <button
            onClick={() => setActiveTab('accounting')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'accounting' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <Calculator className="w-4 h-4" />
            الإدارة المالية (محمي)
          </button>
          <button
            onClick={() => setActiveTab('profit')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'profit' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <TrendingUp className="w-4 h-4" />
            صافي الربح
          </button>
          <button
            onClick={() => setActiveTab('settlements')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'settlements' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <DollarSign className="w-4 h-4" />
            التسويات
          </button>
          <button
            onClick={() => setActiveTab('transfers')}
            className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'transfers' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            التحويلات
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="min-h-[600px]">
        {activeTab === 'sales' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <SmartBookingForm onSuccess={() => alert('تم الحجز بنجاح! بانتظار مراجعة المحاسب.')} />
            </div>
            <div className="bg-blue-50 rounded-xl p-6 border border-blue-100 h-fit">
              <h3 className="font-bold text-blue-900 mb-4">💡 تعليمات المبيعات</h3>
              <ul className="space-y-3 text-sm text-blue-800">
                <li className="flex gap-2">
                  <span className="font-bold">•</span>
                  قم بإدخال بيانات العميل والرحلة بدقة.
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">•</span>
                  حدد سعر البيع للعميل (شامل الربح).
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">•</span>
                  لا تشغل بالك بالتكلفة الموردة، سيقوم المحاسب بإدخالها لاحقاً.
                </li>
                <li className="flex gap-2">
                  <span className="font-bold">•</span>
                  الحجز سيظهر فوراً في قسم المحاسبة بحالة "بانتظار التكلفة".
                </li>
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'partners' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">شركاء الطيران</h2>
              <div className="flex gap-3">
                <div className="relative w-64">
                  <Search className="absolute right-3 top-2.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="بحث عن شريك..."
                    className="w-full pr-9 pl-4 py-2 text-sm border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    value={partnerSearch}
                    onChange={(e) => setPartnerSearch(e.target.value)}
                  />
                </div>
                <button
                  onClick={() => {
                    setSelectedAirline(null);
                    setShowAirlineModal(true);
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-bold shadow-lg hover:shadow-xl transition-all"
                >
                  <Plus className="w-5 h-5" />
                  إضافة شريك جديد
                </button>
              </div>
            </div>

            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">جاري تحميل الشركاء...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAirlines?.map((airline: any) => (
                  <div key={airline.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow group relative">
                    <div className="absolute top-4 left-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          setSelectedAirline(airline);
                          setShowAirlineModal(true);
                        }}
                        className="text-gray-400 hover:text-blue-600"
                      >
                        تعديل
                      </button>
                    </div>
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 font-bold text-xl">
                        {airline.code}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900">{airline.nameAr}</h3>
                        <p className="text-sm text-gray-500">{airline.nameEn}</p>
                      </div>
                    </div>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span>الدولة:</span>
                        <span className="font-medium text-gray-900">{airline.country || '-'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الهاتف:</span>
                        <span className="font-medium text-gray-900">{airline.phone || '-'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>الحالة:</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${airline.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {airline.isActive ? 'نشط' : 'غير نشط'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'accounting' && <AccountingSection />}

        {activeTab === 'all_bookings' && <AllBookingsSection />}

        {/* Profit Report Section */}
        {activeTab === 'profit' && <ProfitReportSection />}

        {/* Settlements Section */}
        {activeTab === 'settlements' && <AirlineSettlementsSection />}

        {/* Transfers Tab */}
        {activeTab === 'transfers' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <DepartmentTransfersTabs department="flights" showOutgoing={true} />
          </div>
        )}
      </div>

      {/* Airline Modal */}
      {showAirlineModal && (
        <AirlineModal
          isOpen={showAirlineModal}
          onClose={() => setShowAirlineModal(false)}
          airline={selectedAirline}
        />
      )}

      {/* Transfers Tab */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <DepartmentTransfersTabs department="flights" showOutgoing={true} />
        </div>
      )}
    </div>
  );
}
