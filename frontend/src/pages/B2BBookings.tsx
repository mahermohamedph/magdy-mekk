import { useState } from 'react';
import { Building2, Bus, Plane, Hotel, FileText, ArrowRightLeft, Receipt } from 'lucide-react';
import { TransportBookingForm } from '@/components/b2b/TransportBookingForm';
import { TransportBookingsList } from '@/components/b2b/TransportBookingsList';
import { TransportTransfersTab } from '@/components/b2b/TransportTransfersTab';
import { HajjUmrahVisaBookingForm } from '@/components/b2b/HajjUmrahVisaBookingForm';
import { HajjUmrahVisaBookingsList } from '@/components/b2b/HajjUmrahVisaBookingsList';
import { HajjUmrahVisaTransfersTab } from '@/components/b2b/HajjUmrahVisaTransfersTab';
import { FlightBookingForm } from '@/components/b2b/FlightBookingForm';
import { FlightBookingsList } from '@/components/b2b/FlightBookingsList';
import { FlightTransfersTab } from '@/components/b2b/FlightTransfersTab';
import { RoomBookingForm } from '@/components/b2b/RoomBookingForm';
import { RoomBookingsList } from '@/components/b2b/RoomBookingsList';
import { RoomTransfersTab } from '@/components/b2b/RoomTransfersTab';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';

/**
 * صفحة حجوزات الشركات B2B الجديدة
 * تحتوي على 4 تابات رئيسية:
 * 1. النقل
 * 2. الحج والعمرة والتأشيرات
 * 3. الطيران
 * 4. الغرف
 * 
 * كل تاب رئيسي يحتوي على 3 تابات فرعية:
 * - فورم الحجز
 * - عرض الحجوزات
 * - التحويلات (للمحاسب)
 */
export default function B2BBookings() {
  const [mainTab, setMainTab] = useState<'transport' | 'hajj_umrah_visa' | 'flights' | 'rooms' | 'department_transfers'>('transport');
  const [subTab, setSubTab] = useState<'form' | 'list' | 'transfers'>('form');

  return (
    <div className="space-y-6 max-w-[1800px] mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">نظام حجوزات الشركات (B2B)</h1>
          <p className="text-sm text-gray-500 mt-1">إدارة التعاملات مع الوكلاء والموردين - نظام موحد ومتكامل</p>
        </div>
      </div>

      {/* Main Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="flex border-b bg-gray-50 overflow-x-auto">
          <button
            onClick={() => { setMainTab('transport'); setSubTab('form'); }}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              mainTab === 'transport'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Bus className="w-5 h-5" />
            النقل
          </button>
          <button
            onClick={() => { setMainTab('hajj_umrah_visa'); setSubTab('form'); }}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              mainTab === 'hajj_umrah_visa'
                ? 'text-green-600 border-b-2 border-green-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FileText className="w-5 h-5" />
            الحج والعمرة والتأشيرات
          </button>
          <button
            onClick={() => { setMainTab('flights'); setSubTab('form'); }}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              mainTab === 'flights'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Plane className="w-5 h-5" />
            الطيران
          </button>
          <button
            onClick={() => { setMainTab('rooms'); setSubTab('form'); }}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              mainTab === 'rooms'
                ? 'text-orange-600 border-b-2 border-orange-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Hotel className="w-5 h-5" />
            الغرف
          </button>
          <button
            onClick={() => setMainTab('department_transfers')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              mainTab === 'department_transfers'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <ArrowRightLeft className="w-5 h-5" />
            التحويلات بين الإدارات
          </button>
        </div>

        {/* Sub Tabs */}
        <div className="flex border-b bg-gray-50 px-6">
          <button
            onClick={() => setSubTab('form')}
            className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
              subTab === 'form'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Building2 className="w-4 h-4" />
            فورم الحجز
          </button>
          <button
            onClick={() => setSubTab('list')}
            className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
              subTab === 'list'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Receipt className="w-4 h-4" />
            عرض الحجوزات
          </button>
          <button
            onClick={() => setSubTab('transfers')}
            className={`px-4 py-2 font-medium transition-colors flex items-center gap-2 ${
              subTab === 'transfers'
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <ArrowRightLeft className="w-4 h-4" />
            التحويلات
          </button>
        </div>

        {/* Content */}
        <div className="p-6 min-h-[600px]">
          {mainTab === 'transport' && (
            <>
              {subTab === 'form' && <TransportBookingForm />}
              {subTab === 'list' && <TransportBookingsList />}
              {subTab === 'transfers' && <TransportTransfersTab />}
            </>
          )}
          {mainTab === 'hajj_umrah_visa' && (
            <>
              {subTab === 'form' && <HajjUmrahVisaBookingForm />}
              {subTab === 'list' && <HajjUmrahVisaBookingsList />}
              {subTab === 'transfers' && <HajjUmrahVisaTransfersTab />}
            </>
          )}
          {mainTab === 'flights' && (
            <>
              {subTab === 'form' && <FlightBookingForm />}
              {subTab === 'list' && <FlightBookingsList />}
              {subTab === 'transfers' && <FlightTransfersTab />}
            </>
          )}
          {mainTab === 'rooms' && (
            <>
              {subTab === 'form' && <RoomBookingForm />}
              {subTab === 'list' && <RoomBookingsList />}
              {subTab === 'transfers' && <RoomTransfersTab />}
            </>
          )}
          {mainTab === 'department_transfers' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <DepartmentTransfersTabs department="b2b" showOutgoing={true} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

