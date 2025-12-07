import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Home, Users, Bed, Plus, Eye, User, Phone } from 'lucide-react';

interface RoomsTabProps {
    type: 'hajj' | 'umrah';
}

export default function RoomsTab({ type }: RoomsTabProps) {
    const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
    const [showOccupantsModal, setShowOccupantsModal] = useState(false);
    const [selectedRoom, setSelectedRoom] = useState<any>(null);

    // Fetch groups
    const { data: groups } = useQuery({
        queryKey: ['pilgrimage-groups-rooms', type],
        queryFn: async () => {
            const res = await api.get(`/pilgrimage/groups?type=${type}`);
            return res.data.data;
        }
    });

    // Fetch rooms for selected group
    const { data: rooms, isLoading } = useQuery({
        queryKey: ['pilgrimage-rooms', selectedGroupId],
        queryFn: async () => {
            if (!selectedGroupId) return [];
            const res = await api.get(`/pilgrimage/rooms/${selectedGroupId}`);
            return res.data.data;
        },
        enabled: !!selectedGroupId
    });

    const viewOccupants = (room: any) => {
        setSelectedRoom(room);
        setShowOccupantsModal(true);
    };

    return (
        <div className="space-y-6">
            {/* Header & Group Selection */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                            <Home className="w-7 h-7 text-blue-600" />
                            {type === 'hajj' ? 'غرف الحج' : 'غرف العمرة'}
                        </h2>
                        <p className="text-gray-500 mt-1">إدارة الغرف والإشغال</p>
                    </div>
                </div>

                {/* Group Selector */}
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">اختر المجموعة</label>
                    <select
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={selectedGroupId || ''}
                        onChange={(e) => setSelectedGroupId(e.target.value ? parseInt(e.target.value) : null)}
                    >
                        <option value="">-- اختر مجموعة --</option>
                        {groups?.map((g: any) => (
                            <option key={g.id} value={g.id}>
                                {g.groupName} ({g.totalRooms || 0} غرفة)
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Rooms Display */}
            {!selectedGroupId ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <Home className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">اختر مجموعة لعرض الغرف</p>
                </div>
            ) : isLoading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                </div>
            ) : rooms?.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <Home className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">لا توجد غرف في هذه المجموعة</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {rooms?.map((room: any) => {
                        const occupancyPercentage = ((room.occupiedBeds || 0) / room.bedsCount) * 100;
                        const isFull = room.isFull === 1;

                        return (
                            <div
                                key={room.id}
                                className={`bg-white rounded-xl shadow-sm border-2 transition-all hover:shadow-md ${isFull ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'
                                    }`}
                            >
                                {/* Room Header */}
                                <div className={`p-4 rounded-t-xl ${isFull ? 'bg-red-500' : 'bg-green-500'}`}>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-white text-lg">غرفة {room.roomNumber}</h3>
                                            <p className="text-white text-opacity-90 text-sm mt-1">
                                                {room.roomType === 'single' ? 'فردي' :
                                                    room.roomType === 'double' ? 'مزدوج' :
                                                        room.roomType === 'triple' ? 'ثلاثي' : 'رباعي'}
                                            </p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${isFull ? 'bg-red-700 text-white' : 'bg-green-700 text-white'
                                            }`}>
                                            {isFull ? 'ممتلئة' : 'متاحة'}
                                        </span>
                                    </div>
                                </div>

                                {/* Room Body */}
                                <div className="p-4 space-y-3">
                                    {/* Beds Info */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <Bed className={`w-5 h-5 ${isFull ? 'text-red-600' : 'text-green-600'}`} />
                                            <span className="text-sm font-bold text-gray-700">السراير</span>
                                        </div>
                                        <span className="text-sm font-bold text-gray-900">
                                            {room.occupiedBeds || 0} / {room.bedsCount}
                                        </span>
                                    </div>

                                    {/* Occupancy Bar */}
                                    <div className="w-full bg-gray-200 rounded-full h-3">
                                        <div
                                            className={`h-3 rounded-full transition-all ${occupancyPercentage === 100 ? 'bg-red-500' :
                                                    occupancyPercentage >= 75 ? 'bg-yellow-500' : 'bg-green-500'
                                                }`}
                                            style={{ width: `${occupancyPercentage}%` }}
                                        ></div>
                                    </div>

                                    {/* Available Beds */}
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-gray-600">المتاح:</span>
                                        <span className={`font-bold ${isFull ? 'text-red-600' : 'text-green-600'}`}>
                                            {room.availableBeds || 0} سرير
                                        </span>
                                    </div>

                                    {/* Floor */}
                                    {room.floorNumber && (
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-gray-600">الطابق:</span>
                                            <span className="font-bold text-gray-900">{room.floorNumber}</span>
                                        </div>
                                    )}

                                    {/* Occupants Count */}
                                    <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-200">
                                        <span className="text-gray-600">عدد النزلاء:</span>
                                        <span className="font-bold text-blue-600">{room.occupants?.length || 0}</span>
                                    </div>

                                    {/* View Button */}
                                    {room.occupants && room.occupants.length > 0 && (
                                        <button
                                            onClick={() => viewOccupants(room)}
                                            className="w-full bg-blue-50 hover:bg-blue-100 text-blue-600 px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2 mt-2"
                                        >
                                            <Eye className="w-4 h-4" />
                                            عرض النزلاء
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Occupants Modal */}
            {showOccupantsModal && selectedRoom && (
                <OccupantsModal
                    room={selectedRoom}
                    onClose={() => {
                        setShowOccupantsModal(false);
                        setSelectedRoom(null);
                    }}
                />
            )}
        </div>
    );
}

// ============= OCCUPANTS MODAL =============
function OccupantsModal({ room, onClose }: any) {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                        <Home className="w-7 h-7" />
                        غرفة {room.roomNumber} - النزلاء
                    </h2>
                    <p className="text-blue-100 text-sm mt-1">
                        {room.roomType} - {room.occupiedBeds} / {room.bedsCount} سرير
                    </p>
                </div>

                <div className="p-6">
                    {/* Occupants List */}
                    {room.occupants && room.occupants.length > 0 ? (
                        <div className="space-y-3">
                            {room.occupants.map((occupant: any, index: number) => (
                                <div
                                    key={occupant.id}
                                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-all"
                                >
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-start gap-3">
                                            <div className="bg-blue-100 rounded-full p-2">
                                                <User className="w-5 h-5 text-blue-600" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-bold text-gray-900">{occupant.pilgrimName}</h3>
                                                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">
                                                        #{index + 1}
                                                    </span>
                                                </div>
                                                <p className="text-sm text-gray-500 mt-1">
                                                    {occupant.age} سنة - {occupant.gender === 'male' ? 'ذكر' : 'أنثى'}
                                                </p>

                                                {/* Contact */}
                                                <div className="flex items-center gap-4 mt-2 text-sm">
                                                    <div className="flex items-center gap-1 text-gray-600">
                                                        <Phone className="w-3 h-3" />
                                                        <span>{occupant.phone}</span>
                                                    </div>
                                                    {occupant.passportNumber && (
                                                        <div className="text-gray-500">
                                                            جواز: {occupant.passportNumber}
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Medical Info */}
                                                {(occupant.needsWheelchair || occupant.medicalConditions) && (
                                                    <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs">
                                                        {occupant.needsWheelchair && (
                                                            <p className="text-yellow-800">♿ يحتاج كرسي متحرك</p>
                                                        )}
                                                        {occupant.medicalConditions && (
                                                            <p className="text-yellow-700">🏥 {occupant.medicalConditions}</p>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Payment Status */}
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${occupant.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
                                                occupant.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-700' :
                                                    'bg-red-100 text-red-700'
                                            }`}>
                                            {occupant.paymentStatus === 'paid' ? 'مدفوع' :
                                                occupant.paymentStatus === 'partial' ? 'جزئي' : 'غير مدفوع'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-gray-500">
                            <User className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                            <p>لا يوجد نزلاء في هذه الغرفة</p>
                        </div>
                    )}

                    {/* Close Button */}
                    <button
                        onClick={onClose}
                        className="w-full mt-6 bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-bold"
                    >
                        إغلاق
                    </button>
                </div>
            </div>
        </div>
    );
}
