import { useState } from 'react';
import { Users, Plane, FileText, DollarSign, ArrowRightLeft } from 'lucide-react';
import HajjManagement from '../components/pilgrimage/HajjManagement';
import UmrahManagement from '../components/pilgrimage/UmrahManagement';
import VisaManagement from '../components/pilgrimage/VisaManagement';
import PilgrimageFinancial from '../components/pilgrimage/PilgrimageFinancial';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';

export function PilgrimageManagement() {
    const [activeTab, setActiveTab] = useState<'hajj' | 'umrah' | 'visa' | 'financial' | 'transfers'>('hajj');

    return (
        <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-6">
            {/* Header */}
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <Users className="w-8 h-8 text-purple-600" />
                        نظام إدارة الحج والعمرة والتأشيرات
                    </h1>
                    <p className="text-gray-500 mt-1">إدارة متكاملة للمجموعات، الحجوزات، والتأشيرات</p>
                </div>

                {/* Tabs */}
                <div className="flex bg-gray-100 p-1 rounded-xl mt-6 overflow-x-auto">
                    <button
                        onClick={() => setActiveTab('hajj')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'hajj' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <Users className="w-4 h-4" />
                        الحج
                    </button>
                    <button
                        onClick={() => setActiveTab('umrah')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'umrah' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <Users className="w-4 h-4" />
                        العمرة
                    </button>
                    <button
                        onClick={() => setActiveTab('visa')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'visa' ? 'bg-white text-blue-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <FileText className="w-4 h-4" />
                        التأشيرات
                    </button>
                    <button
                        onClick={() => setActiveTab('financial')}
                        className={`px-6 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${activeTab === 'financial' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                            }`}
                    >
                        <DollarSign className="w-4 h-4" />
                        الإدارة المالية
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

            {/* Content */}
            <div className="min-h-[600px]">
                {activeTab === 'hajj' && <HajjManagement />}
                {activeTab === 'umrah' && <UmrahManagement />}
                {activeTab === 'visa' && <VisaManagement />}
                {activeTab === 'financial' && <PilgrimageFinancial />}
                {activeTab === 'transfers' && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <DepartmentTransfersTabs department="pilgrimage" showOutgoing={true} />
                    </div>
                )}
            </div>
        </div>
    );
}
