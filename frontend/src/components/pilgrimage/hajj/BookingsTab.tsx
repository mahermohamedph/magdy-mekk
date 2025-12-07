import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, User, Phone, Home, AlertCircle, FileCheck, ArrowRightLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { extractPilgrimageTransferData } from '@/utils/departmentTransferHelpers';

interface BookingsTabProps {
    type: 'hajj' | 'umrah';
}

export default function BookingsTab({ type }: BookingsTabProps) {
    const queryClient = useQueryClient();
    const sourceType = type === 'hajj' ? 'pilgrimage_hajj' : 'pilgrimage_umrah';
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    // Fetch bookings
    const { data: bookings, isLoading } = useQuery({
        queryKey: ['pilgrimage-bookings', type],
        queryFn: async () => {
            const res = await api.get(`/pilgrimage/bookings?type=${type}`);
            return res.data.data;
        }
    });

    // Fetch groups
    const { data: groups } = useQuery({
        queryKey: ['pilgrimage-groups-list', type],
        queryFn: async () => {
            const res = await api.get(`/pilgrimage/groups?type=${type}&status=active`);
            return res.data.data;
        }
    });

    const { data: pendingTransfers } = usePendingTransfers(sourceType);

    const pendingMap = useMemo(() => {
        const map = new Map<number, any>();
        pendingTransfers?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
        return map;
    }, [pendingTransfers]);

    const transferMutation = useMutation({
        mutationFn: createAccountantTransfer,
        onSuccess: () => {
            toast.success('تم إرسال التحويل للمحاسب');
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers', sourceType] });
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
        },
        onError: (error: any) => {
            const message = error?.response?.data?.error || 'فشل إرسال التحويل';
            toast.error(message);
        }
    });

    const handleTransfer = (booking: any) => {
        const amount = Number(booking.paidAmount || 0);
        if (amount <= 0) {
            toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
            return;
        }

        transferMutation.mutate({
            sourceType,
            sourceId: booking.id,
            sourceCode: booking.bookingReference,
            customerName: booking.pilgrimName,
            amount,
            suggestedPaymentMethodId: booking.paymentMethodId || undefined,
            meta: {
                groupId: booking.groupId,
                roomId: booking.roomId,
            },
        });
    };

    const filteredBookings = bookings?.filter((b: any) =>
        b.pilgrimName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.phone.includes(searchTerm) ||
        b.passportNumber.includes(searchTerm)
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">
                            {type === 'hajj' ? '👤 حجوزات الحجاج' : '👤 حجوزات المعتمرين'}
                        </h2>
                        <p className="text-gray-500 mt-1">إدارة حجوزات {type === 'hajj' ? 'الحجاج' : 'المعتمرين'}</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        حجز جديد
                    </button>
                </div>

                {/* Search */}
                <input
                    type="text"
                    placeholder="بحث بالاسم، رقم الهاتف، أو رقم الجواز..."
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {/* Bookings Table */}
            {isLoading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
                </div>
            ) : filteredBookings?.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">لا توجد حجوزات بعد</p>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="mt-4 text-green-600 hover:text-green-700 font-bold"
                    >
                        إنشاء أول حجز
                    </button>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">رقم الحجز</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الاسم</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">النوع</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">رقم الجواز</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الهاتف</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">المجموعة</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الغرفة</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">السعر</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">المدفوع</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الحالة</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredBookings?.map((booking: any) => (
                                    <tr key={booking.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="font-mono text-sm font-bold text-blue-600">{booking.bookingReference}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="font-bold text-gray-900">{booking.pilgrimName}</p>
                                                <p className="text-sm text-gray-500">{booking.age} سنة</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-gray-600">{booking.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-gray-600">{booking.passportNumber || '-'}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-gray-600">{booking.phone || '-'}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-gray-600">مجموعة #{booking.groupId}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {booking.roomId ? (
                                                <div className="flex items-center gap-2">
                                                    <Home className="w-4 h-4 text-green-500" />
                                                    <span className="text-sm">غرفة #{booking.roomId}</span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-red-500 flex items-center gap-1">
                                                    <AlertCircle className="w-3 h-3" />
                                                    غير محدد
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <p className="text-sm font-bold text-green-600">{booking.packagePrice?.toLocaleString()} ج.م</p>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="text-sm font-bold text-blue-600">{booking.paidAmount?.toLocaleString() || 0} ج.م</p>
                                                {booking.paidAmount > 0 && (
                                                    <p className={`text-xs ${pendingMap.has(booking.id) ? 'text-yellow-600' : 'text-gray-500'}`}>
                                                        {pendingMap.has(booking.id) ? 'بانتظار المحاسب' : 'غير محول'}
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${booking.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' :
                                                booking.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-700' :
                                                    'bg-red-100 text-red-700'
                                                }`}>
                                                {booking.paymentStatus === 'paid' ? 'مدفوع' :
                                                    booking.paymentStatus === 'partial' ? 'جزئي' : 'غير مدفوع'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                {booking.paidAmount > 0 && (
                                                    <>
                                                        <DepartmentTransferButton
                                                            {...extractPilgrimageTransferData(booking, type)}
                                                            size="sm"
                                                            disabled={pendingMap.has(booking.id)}
                                                        />
                                                        {!pendingMap.has(booking.id) && (
                                                            <button
                                                                onClick={() => handleTransfer(booking)}
                                                                disabled={transferMutation.isPending}
                                                                className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 bg-yellow-600 text-white hover:bg-yellow-500"
                                                                title="إرسال للمحاسب"
                                                            >
                                                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                                                تحويل للمحاسب
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                                {pendingMap.has(booking.id) && (
                                                    <span className="text-xs text-yellow-600 font-bold">بانتظار المحاسب</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Create Booking Modal */}
            {showCreateModal && (
                <CreateBookingModal
                    type={type}
                    groups={groups || []}
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['pilgrimage-bookings'] });
                        queryClient.invalidateQueries({ queryKey: ['pilgrimage-groups'] });
                        setShowCreateModal(false);
                    }}
                />
            )}
        </div>
    );
}

// ============= CREATE BOOKING MODAL =============
function CreateBookingModal({ type, groups, onClose, onSuccess }: any) {
    const [formData, setFormData] = useState({
        groupId: '',
        roomId: '',
        pilgrimName: '',
        gender: 'male',
        age: 0,
        dateOfBirth: '',
        nationality: 'مصري',
        passportNumber: '',
        passportExpiry: '',
        nationalId: '',
        phone: '',
        alternativePhone: '',
        email: '',
        address: '',
        city: '',
        emergencyContactName: '',
        emergencyContactPhone: '',
        bloodType: '',
        medicalConditions: '',
        packagePrice: 0,
        paidAmount: 0,
        paymentMethodId: '',
        needsWheelchair: false,
        specialRequests: '',
    });

    const [availableRooms, setAvailableRooms] = useState<any[]>([]);

    const queryClient = useQueryClient();

    // Fetch rooms when group changes
    const fetchRooms = async (groupId: number) => {
        const res = await api.get(`/pilgrimage/rooms/${groupId}`);
        setAvailableRooms(res.data.data.filter((r: any) => !r.isFull));
    };

    // Fetch payment methods
    const { data: paymentMethods } = useQuery({
        queryKey: ['payment-methods'],
        queryFn: async () => {
            const res = await api.get('/treasury/summary');
            return res.data.data.byMethod;
        }
    });

    const createMutation = useMutation({
        mutationFn: async (data: any) => {
            return api.post('/pilgrimage/bookings', {
                ...data,
                type,
                groupId: parseInt(data.groupId),
                roomId: data.roomId ? parseInt(data.roomId) : null,
                paymentMethodId: data.paymentMethodId ? parseInt(data.paymentMethodId) : null,
                needsWheelchair: data.needsWheelchair ? 1 : 0,
            });
        },
        onSuccess: async (res) => {
            const bookingId = res.data.data?.id || res.data.id;
            const bookingData = res.data.data || res.data;
            const sourceType = type === 'hajj' ? 'pilgrimage_hajj' : 'pilgrimage_umrah';
            
            // ✅ إرسال تلقائي للمحاسب إذا كان هناك مبلغ مدفوع
            if (formData.paidAmount > 0 && bookingId) {
                try {
                    await createAccountantTransfer({
                        sourceType,
                        sourceId: bookingId,
                        sourceCode: bookingData.bookingReference || `PILG-${bookingId}`,
                        customerName: formData.pilgrimName,
                        amount: formData.paidAmount,
                        suggestedPaymentMethodId: formData.paymentMethodId ? parseInt(formData.paymentMethodId) : undefined,
                        notes: `دفعة حجز ${type === 'hajj' ? 'حج' : 'عمرة'} - ${bookingData.bookingReference || bookingId}${formData.specialRequests ? ' - ' + formData.specialRequests : ''}`,
                        meta: {
                            groupId: formData.groupId ? parseInt(formData.groupId) : null,
                            roomId: formData.roomId ? parseInt(formData.roomId) : null,
                            packagePrice: formData.packagePrice,
                        },
                    });
                    toast.success('✅ تم إرسال المبلغ المدفوع للمحاسب للمراجعة');
                } catch (error: any) {
                    console.error('فشل إرسال التحويل للمحاسب:', error);
                    toast.error('تم حفظ الحجز لكن فشل إرسال المبلغ للمحاسب. يرجى إرساله يدوياً');
                }
            }
            
            onSuccess();
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.error || 'فشل حفظ الحجز');
        },
    });

    const handleGroupChange = (groupId: string) => {
        setFormData({ ...formData, groupId, roomId: '' });
        if (groupId) {
            fetchRooms(parseInt(groupId));
            const group = groups.find((g: any) => g.id === parseInt(groupId));
            if (group) {
                setFormData(prev => ({ ...prev, packagePrice: group.packagePrice || 0 }));
            }
        } else {
            setAvailableRooms([]);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createMutation.mutate({
            ...formData,
            type,
            groupId: parseInt(formData.groupId),
            roomId: formData.roomId ? parseInt(formData.roomId) : null,
            paymentMethodId: formData.paymentMethodId ? parseInt(formData.paymentMethodId) : null,
            needsWheelchair: formData.needsWheelchair ? 1 : 0,
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full my-8">
                <div className="sticky top-0 bg-gradient-to-r from-green-600 to-green-700 p-6 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white">
                        {type === 'hajj' ? '🕋 حجز حاج جديد' : '🕌 حجز معتمر جديد'}
                    </h2>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[calc(100vh-200px)] overflow-y-auto">
                    {/* Group & Room Selection */}
                    <div className="grid grid-cols-2 gap-4 bg-purple-50 p-4 rounded-lg">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">المجموعة *</label>
                            <select
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                value={formData.groupId}
                                onChange={(e) => handleGroupChange(e.target.value)}
                            >
                                <option value="">اختر مجموعة...</option>
                                {groups.map((g: any) => (
                                    <option key={g.id} value={g.id}>
                                        {g.groupName} - ({g.remainingCapacity || 0} متاح)
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">الغرفة</label>
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                value={formData.roomId}
                                onChange={(e) => setFormData({ ...formData, roomId: e.target.value })}
                                disabled={!formData.groupId}
                            >
                                <option value="">لم تُحدد بعد</option>
                                {availableRooms.map((r: any) => (
                                    <option key={r.id} value={r.id}>
                                        غرفة {r.roomNumber} - {r.roomType} ({r.availableBeds} سرير متاح)
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Personal Info */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">البيانات الشخصية</h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="col-span-2">
                                <label className="block text-sm font-bold text-gray-700 mb-2">الاسم الكامل *</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.pilgrimName}
                                    onChange={(e) => setFormData({ ...formData, pilgrimName: e.target.value })}
                                    placeholder="كما هو في الجواز"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">النوع *</label>
                                <select
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.gender}
                                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                >
                                    <option value="male">ذكر</option>
                                    <option value="female">أنثى</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">العمر</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.age}
                                    onChange={(e) => setFormData({ ...formData, age: parseInt(e.target.value) })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ الميلاد</label>
                                <input
                                    type="date"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.dateOfBirth}
                                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">الجنسية</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.nationality}
                                    onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Documents */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">المستندات</h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">رقم الجواز *</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.passportNumber}
                                    onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ انتهاء الجواز</label>
                                <input
                                    type="date"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.passportExpiry}
                                    onChange={(e) => setFormData({ ...formData, passportExpiry: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">الرقم القومي</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.nationalId}
                                    onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact Info */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">بيانات الاتصال</h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف *</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">هاتف بديل</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.alternativePhone}
                                    onChange={(e) => setFormData({ ...formData, alternativePhone: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
                                <input
                                    type="email"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                />
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-bold text-gray-700 mb-2">العنوان</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">المدينة</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.city}
                                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Emergency Contact */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">جهة الاتصال للطوارئ</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">الاسم</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.emergencyContactName}
                                    onChange={(e) => setFormData({ ...formData, emergencyContactName: e.target.value })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
                                <input
                                    type="text"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.emergencyContactPhone}
                                    onChange={(e) => setFormData({ ...formData, emergencyContactPhone: e.target.value })}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Medical Info */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">المعلومات الطبية</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">فصيلة الدم</label>
                                <select
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.bloodType}
                                    onChange={(e) => setFormData({ ...formData, bloodType: e.target.value })}
                                >
                                    <option value="">غير محدد</option>
                                    <option value="A+">A+</option>
                                    <option value="A-">A-</option>
                                    <option value="B+">B+</option>
                                    <option value="B-">B-</option>
                                    <option value="O+">O+</option>
                                    <option value="O-">O-</option>
                                    <option value="AB+">AB+</option>
                                    <option value="AB-">AB-</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={formData.needsWheelchair}
                                        onChange={(e) => setFormData({ ...formData, needsWheelchair: e.target.checked })}
                                    />
                                    يحتاج كرسي متحرك
                                </label>
                            </div>

                            <div className="col-span-2">
                                <label className="block text-sm font-bold text-gray-700 mb-2">الحالات الصحية أو الأمراض</label>
                                <textarea
                                    rows={2}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.medicalConditions}
                                    onChange={(e) => setFormData({ ...formData, medicalConditions: e.target.value })}
                                    placeholder="مثال: سكري، ضغط، حساسية..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* Payment Info */}
                    <div className="bg-green-50 p-4 rounded-lg">
                        <h3 className="font-bold text-gray-800 mb-3">المعلومات المالية</h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">سعر الباقة *</label>
                                <input
                                    type="number"
                                    required
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.packagePrice}
                                    onChange={(e) => setFormData({ ...formData, packagePrice: parseFloat(e.target.value) })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">المبلغ المدفوع</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.paidAmount}
                                    onChange={(e) => setFormData({ ...formData, paidAmount: parseFloat(e.target.value) })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">طريقة الدفع</label>
                                <select
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                                    value={formData.paymentMethodId}
                                    onChange={(e) => setFormData({ ...formData, paymentMethodId: e.target.value })}
                                >
                                    <option value="">لم يُدفع بعد</option>
                                    {paymentMethods?.map((m: any) => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {formData.packagePrice > 0 && (
                            <div className="mt-3 p-3 bg-white rounded border border-green-200">
                                <div className="flex justify-between text-sm">
                                    <span>المتبقي:</span>
                                    <span className={`font-bold ${(formData.packagePrice - formData.paidAmount) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                        {(formData.packagePrice - formData.paidAmount).toLocaleString()} ج.م
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Special Requests */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">طلبات خاصة</label>
                        <textarea
                            rows={2}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
                            value={formData.specialRequests}
                            onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                            placeholder="أي طلبات أو ملاحظات خاصة..."
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t sticky bottom-0 bg-white">
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-bold disabled:opacity-50"
                        >
                            {createMutation.isPending ? 'جاري الحفظ...' : '✅ تأكيد الحجز'}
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
