import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, Calendar, Users, DollarSign, MapPin, Info, Trash2, Eye } from 'lucide-react';
import dayjs from 'dayjs';

interface GroupsTabProps {
    type: 'hajj' | 'umrah';
}

export default function GroupsTab({ type }: GroupsTabProps) {
    const queryClient = useQueryClient();
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [selectedGroup, setSelectedGroup] = useState<any>(null);
    const [showDetailsModal, setShowDetailsModal] = useState(false);

    // Fetch groups
    const { data: groups, isLoading } = useQuery({
        queryKey: ['pilgrimage-groups', type],
        queryFn: async () => {
            const res = await api.get(`/pilgrimage/groups?type=${type}`);
            return res.data.data;
        }
    });

    // Fetch suppliers
    const { data: suppliers } = useQuery({
        queryKey: ['pilgrimage-suppliers', type],
        queryFn: async () => {
            const res = await api.get(`/suppliers?type=${type === 'hajj' ? 'hajj' : 'umrah'}`);
            return res.data.data;
        }
    });

    const viewGroupDetails = async (groupId: number) => {
        const res = await api.get(`/pilgrimage/groups/${groupId}`);
        setSelectedGroup(res.data.data);
        setShowDetailsModal(true);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-center">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            {type === 'hajj' ? '🕋 مجموعات الحج' : '🕌 مجموعات العمرة'}
                        </h2>
                        <p className="text-gray-500 mt-1">إدارة المجموعات والرحلات</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        مجموعة جديدة
                    </button>
                </div>
            </div>

            {/* Groups Grid */}
            {isLoading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
                </div>
            ) : groups?.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">لا توجد مجموعات بعد</p>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="mt-4 text-purple-600 hover:text-purple-700 font-bold"
                    >
                        إنشاء أول مجموعة
                    </button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {groups?.map((group: any) => (
                        <div key={group.id} className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-all">
                            {/* Header */}
                            <div className="bg-gradient-to-r from-purple-600 to-purple-700 p-4 rounded-t-xl">
                                <div className="flex justify-between items-start">
                                    <div className="flex-1">
                                        <h3 className="font-bold text-white text-lg">{group.groupName}</h3>
                                        <p className="text-purple-100 text-sm mt-1">{group.groupCode}</p>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${group.status === 'active' ? 'bg-green-400 text-green-900' :
                                            group.status === 'closed' ? 'bg-gray-400 text-gray-900' :
                                                'bg-red-400 text-red-900'
                                        }`}>
                                        {group.status === 'active' ? 'نشط' : group.status === 'closed' ? 'مغلق' : 'ملغي'}
                                    </span>
                                </div>
                            </div>

                            {/* Body */}
                            <div className="p-4 space-y-3">
                                {/* Trip Type */}
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm font-medium text-gray-700">
                                        {group.tripType === 'economy' ? 'اقتصادية' :
                                            group.tripType === 'deluxe' ? 'مميزة' :
                                                group.tripType === 'vip' ? 'VIP' : 'برية'}
                                    </span>
                                </div>

                                {/* Dates */}
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-600">
                                        {dayjs(group.departureDate).format('DD/MM/YYYY')} - {dayjs(group.returnDate).format('DD/MM/YYYY')}
                                    </span>
                                </div>

                                {/* Capacity */}
                                <div className="flex items-center gap-2">
                                    <Users className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm text-gray-600">
                                        {group.bookedCount || 0} / {group.totalCapacity} حاج
                                    </span>
                                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-purple-600 h-2 rounded-full transition-all"
                                            style={{ width: `${((group.bookedCount || 0) / group.totalCapacity) * 100}%` }}
                                        ></div>
                                    </div>
                                </div>

                                {/* Price */}
                                <div className="flex items-center gap-2">
                                    <DollarSign className="w-4 h-4 text-gray-400" />
                                    <span className="text-sm font-bold text-green-600">
                                        {group.packagePrice?.toLocaleString()} ج.م / فرد
                                    </span>
                                </div>

                                {/* Supplier */}
                                {group.supplierName && (
                                    <div className="flex items-center gap-2">
                                        <Info className="w-4 h-4 text-gray-400" />
                                        <span className="text-xs text-gray-500">{group.supplierName}</span>
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="border-t border-gray-100 p-3 flex gap-2">
                                <button
                                    onClick={() => viewGroupDetails(group.id)}
                                    className="flex-1 bg-purple-50 hover:bg-purple-100 text-purple-600 px-4 py-2 rounded-lg font-bold text-sm flex items-center justify-center gap-2"
                                >
                                    <Eye className="w-4 h-4" />
                                    التفاصيل
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Create Group Modal */}
            {showCreateModal && (
                <CreateGroupModal
                    type={type}
                    suppliers={suppliers || []}
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['pilgrimage-groups'] });
                        setShowCreateModal(false);
                    }}
                />
            )}

            {/* Group Details Modal */}
            {showDetailsModal && selectedGroup && (
                <GroupDetailsModal
                    group={selectedGroup}
                    onClose={() => {
                        setShowDetailsModal(false);
                        setSelectedGroup(null);
                    }}
                />
            )}
        </div>
    );
}

// ============= CREATE GROUP MODAL =============
function CreateGroupModal({ type, suppliers, onClose, onSuccess }: any) {
    const [formData, setFormData] = useState({
        groupName: '',
        tripType: 'economy',
        departureDate: '',
        returnDate: '',
        durationDays: 0,
        totalCapacity: 0,
        totalRooms: 0,
        packagePrice: 0,
        supplierCost: 0,
        supplierId: '',
        notes: '',
    });

    const [rooms, setRooms] = useState<any[]>([]);

    const createMutation = useMutation({
        mutationFn: async (data: any) => {
            return api.post('/pilgrimage/groups', data);
        },
        onSuccess,
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const supplierData = suppliers.find((s: any) => s.id === parseInt(formData.supplierId));

        createMutation.mutate({
            ...formData,
            type,
            supplierId: formData.supplierId ? parseInt(formData.supplierId) : null,
            supplierName: supplierData?.name || null,
            profitMargin: formData.packagePrice && formData.supplierCost
                ? ((formData.packagePrice - formData.supplierCost) / formData.supplierCost * 100).toFixed(2)
                : 0,
            rooms,
        });
    };

    const addRoom = () => {
        setRooms([...rooms, {
            roomNumber: `${rooms.length + 1}`,
            roomType: 'double',
            bedsCount: 2,
            floorNumber: 1,
        }]);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 p-6 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white">
                        {type === 'hajj' ? '🕋 مجموعة حج جديدة' : '🕌 مجموعة عمرة جديدة'}
                    </h2>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Basic Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">اسم المجموعة *</label>
                            <input
                                type="text"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.groupName}
                                onChange={(e) => setFormData({ ...formData, groupName: e.target.value })}
                                placeholder="مثال: مجموعة رمضان 2024"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">نوع الرحلة *</label>
                            <select
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.tripType}
                                onChange={(e) => setFormData({ ...formData, tripType: e.target.value })}
                            >
                                <option value="economy">اقتصادية</option>
                                <option value="deluxe">مميزة</option>
                                <option value="vip">VIP</option>
                                <option value="overland">برية</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ السفر *</label>
                            <input
                                type="date"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.departureDate}
                                onChange={(e) => setFormData({ ...formData, departureDate: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ العودة *</label>
                            <input
                                type="date"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.returnDate}
                                onChange={(e) => setFormData({ ...formData, returnDate: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">المدة (بالأيام)</label>
                            <input
                                type="number"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.durationDays}
                                onChange={(e) => setFormData({ ...formData, durationDays: parseInt(e.target.value) })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">العدد الإجمالي *</label>
                            <input
                                type="number"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.totalCapacity}
                                onChange={(e) => setFormData({ ...formData, totalCapacity: parseInt(e.target.value) })}
                                placeholder="عدد الحجاج"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">عدد الغرف</label>
                            <input
                                type="number"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.totalRooms}
                                onChange={(e) => setFormData({ ...formData, totalRooms: parseInt(e.target.value) })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">سعر الباقة (للفرد) *</label>
                            <input
                                type="number"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.packagePrice}
                                onChange={(e) => setFormData({ ...formData, packagePrice: parseFloat(e.target.value) })}
                                placeholder="ج.م"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">التكلفة من المورد</label>
                            <input
                                type="number"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.supplierCost}
                                onChange={(e) => setFormData({ ...formData, supplierCost: parseFloat(e.target.value) })}
                                placeholder="ج.م"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">الشركة المزودة</label>
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                                value={formData.supplierId}
                                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                            >
                                <option value="">اختر شركة...</option>
                                {suppliers.map((s: any) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Profit Display */}
                    {formData.packagePrice > 0 && formData.supplierCost > 0 && (
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                            <div className="flex justify-between items-center">
                                <span className="text-sm font-bold text-green-800">هامش الربح المتوقع:</span>
                                <span className="text-lg font-bold text-green-600">
                                    {(formData.packagePrice - formData.supplierCost).toLocaleString()} ج.م
                                    ({((formData.packagePrice - formData.supplierCost) / formData.supplierCost * 100).toFixed(1)}%)
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Rooms Section */}
                    <div className="border-t pt-4">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-gray-800">الغرف</h3>
                            <button
                                type="button"
                                onClick={addRoom}
                                className="bg-purple-100 hover:bg-purple-200 text-purple-600 px-4 py-2 rounded-lg font-bold text-sm"
                            >
                                + إضافة غرفة
                            </button>
                        </div>

                        {rooms.map((room, idx) => (
                            <div key={idx} className="grid grid-cols-4 gap-3 mb-3 p-3 bg-gray-50 rounded-lg">
                                <input
                                    type="text"
                                    placeholder="رقم الغرفة"
                                    className="px-3 py-2 border rounded-lg"
                                    value={room.roomNumber}
                                    onChange={(e) => {
                                        const newRooms = [...rooms];
                                        newRooms[idx].roomNumber = e.target.value;
                                        setRooms(newRooms);
                                    }}
                                />
                                <select
                                    className="px-3 py-2 border rounded-lg"
                                    value={room.roomType}
                                    onChange={(e) => {
                                        const newRooms = [...rooms];
                                        newRooms[idx].roomType = e.target.value;
                                        newRooms[idx].bedsCount = e.target.value === 'single' ? 1 : e.target.value === 'double' ? 2 : e.target.value === 'triple' ? 3 : 4;
                                        setRooms(newRooms);
                                    }}
                                >
                                    <option value="single">فردي</option>
                                    <option value="double">مزدوج</option>
                                    <option value="triple">ثلاثي</option>
                                    <option value="quad">رباعي</option>
                                </select>
                                <input
                                    type="number"
                                    placeholder="عدد السراير"
                                    className="px-3 py-2 border rounded-lg"
                                    value={room.bedsCount}
                                    onChange={(e) => {
                                        const newRooms = [...rooms];
                                        newRooms[idx].bedsCount = parseInt(e.target.value);
                                        setRooms(newRooms);
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setRooms(rooms.filter((_, i) => i !== idx))}
                                    className="text-red-600 hover:text-red-700"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات</label>
                        <textarea
                            rows={3}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 outline-none"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            placeholder="أي ملاحظات إضافية..."
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t">
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="flex-1 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-lg font-bold disabled:opacity-50"
                        >
                            {createMutation.isPending ? 'جاري الإنشاء...' : '✅ إنشاء المجموعة'}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-bold"
                        >
                            إلغاء
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ============= GROUP DETAILS MODAL =============
function GroupDetailsModal({ group, onClose }: any) {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 p-6 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white">{group.group.groupName}</h2>
                    <p className="text-purple-100 text-sm mt-1">{group.group.groupCode}</p>
                </div>

                <div className="p-6 space-y-6">
                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-blue-50 p-4 rounded-lg">
                            <p className="text-sm text-blue-600 font-bold">العدد المحجوز</p>
                            <p className="text-2xl font-bold text-blue-900">{group.group.bookedCount || 0}</p>
                        </div>
                        <div className="bg-green-50 p-4 rounded-lg">
                            <p className="text-sm text-green-600 font-bold">المتبقي</p>
                            <p className="text-2xl font-bold text-green-900">{group.group.remainingCapacity || 0}</p>
                        </div>
                        <div className="bg-purple-50 p-4 rounded-lg">
                            <p className="text-sm text-purple-600 font-bold">الإجمالي</p>
                            <p className="text-2xl font-bold text-purple-900">{group.group.totalCapacity}</p>
                        </div>
                    </div>

                    {/* Rooms */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">الغرف ({group.rooms?.length || 0})</h3>
                        <div className="grid grid-cols-2 gap-3">
                            {group.rooms?.map((room: any) => (
                                <div key={room.id} className="border border-gray-200 rounded-lg p-3">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-bold text-gray-900">غرفة {room.roomNumber}</p>
                                            <p className="text-sm text-gray-500">{room.roomType}</p>
                                        </div>
                                        <span className={`px-2 py-1 rounded text-xs font-bold ${room.isFull ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                                            }`}>
                                            {room.isFull ? 'ممتلئة' : 'متاحة'}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 mt-2">
                                        {room.occupiedBeds || 0} / {room.bedsCount} سرير
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bookings */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">الحجوزات ({group.bookings?.length || 0})</h3>
                        {group.bookings?.length > 0 ? (
                            <div className="space-y-2 max-h-60 overflow-y-auto">
                                {group.bookings.map((booking: any) => (
                                    <div key={booking.id} className="border border-gray-200 rounded-lg p-3 flex justify-between items-center">
                                        <div>
                                            <p className="font-bold text-gray-900">{booking.pilgrimName}</p>
                                            <p className="text-sm text-gray-500">{booking.phone}</p>
                                        </div>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${booking.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
                                                booking.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-700' :
                                                    'bg-red-100 text-red-700'
                                            }`}>
                                            {booking.paymentStatus === 'paid' ? 'مدفوع' :
                                                booking.paymentStatus === 'partial' ? 'جزئي' : 'غير مدفوع'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-500 text-center py-4">لا توجد حجوزات بعد</p>
                        )}
                    </div>

                    <button
                        onClick={onClose}
                        className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-bold"
                    >
                        إغلاق
                    </button>
                </div>
            </div>
        </div>
    );
}
