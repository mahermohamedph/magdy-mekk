import { useState } from 'react';
import { Home, List } from 'lucide-react';
import GroupsTab from './hajj/GroupsTab';
import BookingsTab from './hajj/BookingsTab';
import RoomsTab from './hajj/RoomsTab';

export default function UmrahManagement() {
    const [activeSubTab, setActiveSubTab] = useState<'groups' | 'bookings' | 'rooms'>('groups');

    return (
        <div className="space-y-6">
            {/* Sub Tabs */}
            <div className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex gap-3">
                    <button
                        onClick={() => setActiveSubTab('groups')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 ${activeSubTab === 'groups' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <Home className="w-4 h-4" />
                        مجموعات العمرة
                    </button>
                    <button
                        onClick={() => setActiveSubTab('bookings')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 ${activeSubTab === 'bookings' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <List className="w-4 h-4" />
                        حجوزات المعتمرين
                    </button>
                    <button
                        onClick={() => setActiveSubTab('rooms')}
                        className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-2 ${activeSubTab === 'rooms' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'
                            }`}
                    >
                        <Home className="w-4 h-4" />
                        الغرف
                    </button>
                </div>
            </div>

            {/* Content */}
            {activeSubTab === 'groups' && <GroupsTab type="umrah" />}
            {activeSubTab === 'bookings' && <BookingsTab type="umrah" />}
            {activeSubTab === 'rooms' && <RoomsTab type="umrah" />}
        </div>
    );
}
