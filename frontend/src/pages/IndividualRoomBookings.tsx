import { useState } from 'react';
import { Hotel, Bed, ArrowRightLeft, Plus, Users, Calendar, DollarSign, Building2 } from 'lucide-react';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import dayjs from 'dayjs';
import { useAuthStore } from '@/store/auth';
import { createDepartmentTransfer } from '@/lib/departmentTransfer';

/**
 * صفحة إدارة الغرف - للعملاء الأفراد
 * منفصلة تماماً عن حجوزات الشركات B2B
 * تحتوي على:
 * - حجز غرفة جديدة للعميل
 * - عرض الحجوزات
 * - التحويلات بين الإدارات
 */
export default function IndividualRoomBookings() {
    const [activeTab, setActiveTab] = useState<'new_booking' | 'bookings' | 'transfers'>('new_booking');
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    // نموذج حجز غرفة جديد
    const [formData, setFormData] = useState({
        customerName: '',
        customerPhone: '',
        hotelName: '',
        hotelCity: '',
        roomType: 'single',
        boardType: 'BB',
        checkInDate: '',
        checkOutDate: '',
        nightsCount: 1,
        roomsCount: 1,
        adultsCount: 2,
        childrenCount: 0,
        sellingPrice: 0,
        costPrice: 0,
        paidAmount: 0,
        notes: '',
    });

    // جلب حجوزات الغرف للأفراد
    const { data: bookings, isLoading } = useQuery({
        queryKey: ['individual-room-bookings'],
        queryFn: async () => {
            try {
                const response = await api.get('/individual-room-bookings');
                return response.data.data || [];
            } catch (error) {
                console.error('Error fetching room bookings:', error);
                return [];
            }
        },
    });

    // حفظ حجز جديد
    const createBookingMutation = useMutation({
        mutationFn: async (data: typeof formData) => {
            const response = await api.post('/individual-room-bookings', data);
            return response.data;
        },
        onSuccess: () => {
            toast.success('تم حفظ الحجز بنجاح');
            queryClient.invalidateQueries({ queryKey: ['individual-room-bookings'] });
            resetForm();
        },
        onError: (error: any) => {
            toast.error(error?.response?.data?.error || 'فشل حفظ الحجز');
        },
    });

    const resetForm = () => {
        setFormData({
            customerName: '',
            customerPhone: '',
            hotelName: '',
            hotelCity: '',
            roomType: 'single',
            boardType: 'BB',
            checkInDate: '',
            checkOutDate: '',
            nightsCount: 1,
            roomsCount: 1,
            adultsCount: 2,
            childrenCount: 0,
            sellingPrice: 0,
            costPrice: 0,
            paidAmount: 0,
            notes: '',
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.customerName || !formData.hotelName || !formData.checkInDate || !formData.checkOutDate) {
            toast.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        createBookingMutation.mutate(formData);
    };

    // حساب عدد الليالي
    const calculateNights = () => {
        if (formData.checkInDate && formData.checkOutDate) {
            const diff = dayjs(formData.checkOutDate).diff(dayjs(formData.checkInDate), 'day');
            setFormData(prev => ({ ...prev, nightsCount: diff > 0 ? diff : 1 }));
        }
    };

    // تحويل للمحاسب
    const handleTransferToAccountant = async (bookingId: number, amount: number, customerName: string) => {
        try {
            await createDepartmentTransfer({
                sourceDepartment: 'hotels',
                sourceType: 'room_booking',
                sourceId: bookingId,
                customerName,
                targetDepartment: 'accountant',
                amount,
                transferReason: 'تحويل مبلغ حجز غرفة للمحاسب',
            });
            toast.success('تم إرسال طلب التحويل للمحاسب');
            queryClient.invalidateQueries({ queryKey: ['department-transfers'] });
        } catch (error: any) {
            toast.error(error?.message || 'فشل إرسال التحويل');
        }
    };

    const roomTypes = [
        { value: 'single', label: 'غرفة مفردة' },
        { value: 'double', label: 'غرفة مزدوجة' },
        { value: 'triple', label: 'غرفة ثلاثية' },
        { value: 'quad', label: 'غرفة رباعية' },
        { value: 'suite', label: 'جناح' },
        { value: 'family', label: 'عائلية' },
    ];

    const boardTypes = [
        { value: 'RO', label: 'بدون وجبات (RO)' },
        { value: 'BB', label: 'إفطار فقط (BB)' },
        { value: 'HB', label: 'نصف إقامة (HB)' },
        { value: 'FB', label: 'إقامة كاملة (FB)' },
        { value: 'AI', label: 'شامل كلياً (AI)' },
    ];

    return (
        <div className="space-y-6 max-w-[1800px] mx-auto p-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-orange-600 to-amber-600 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex items-center gap-4">
                    <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                        <Hotel className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold">إدارة الغرف</h1>
                        <p className="text-orange-100 mt-1">حجوزات الغرف الفندقية للعملاء الأفراد</p>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="flex border-b">
                    <button
                        onClick={() => setActiveTab('new_booking')}
                        className={`px-6 py-4 font-medium transition-colors flex items-center gap-2 ${activeTab === 'new_booking'
                                ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                                : 'text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        <Plus className="w-5 h-5" />
                        حجز جديد
                    </button>
                    <button
                        onClick={() => setActiveTab('bookings')}
                        className={`px-6 py-4 font-medium transition-colors flex items-center gap-2 ${activeTab === 'bookings'
                                ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                                : 'text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        <Bed className="w-5 h-5" />
                        الحجوزات
                    </button>
                    <button
                        onClick={() => setActiveTab('transfers')}
                        className={`px-6 py-4 font-medium transition-colors flex items-center gap-2 ${activeTab === 'transfers'
                                ? 'text-orange-600 border-b-2 border-orange-600 bg-orange-50'
                                : 'text-gray-600 hover:bg-gray-50'
                            }`}
                    >
                        <ArrowRightLeft className="w-5 h-5" />
                        التحويلات بين الإدارات
                    </button>
                </div>

                {/* Content */}
                <div className="p-6">
                    {/* حجز جديد */}
                    {activeTab === 'new_booking' && (
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* بيانات العميل */}
                            <div className="bg-gray-50 rounded-xl p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                    <Users className="w-5 h-5 text-orange-600" />
                                    بيانات العميل
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">اسم العميل *</label>
                                        <input
                                            type="text"
                                            value={formData.customerName}
                                            onChange={(e) => setFormData(prev => ({ ...prev, customerName: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                            placeholder="اسم العميل بالكامل"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">رقم الهاتف</label>
                                        <input
                                            type="tel"
                                            value={formData.customerPhone}
                                            onChange={(e) => setFormData(prev => ({ ...prev, customerPhone: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                            placeholder="رقم الهاتف"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* بيانات الفندق */}
                            <div className="bg-gray-50 rounded-xl p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                    <Building2 className="w-5 h-5 text-orange-600" />
                                    بيانات الفندق
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">اسم الفندق *</label>
                                        <input
                                            type="text"
                                            value={formData.hotelName}
                                            onChange={(e) => setFormData(prev => ({ ...prev, hotelName: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                            placeholder="اسم الفندق"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">المدينة</label>
                                        <input
                                            type="text"
                                            value={formData.hotelCity}
                                            onChange={(e) => setFormData(prev => ({ ...prev, hotelCity: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                            placeholder="مثال: شرم الشيخ"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">نوع الغرفة</label>
                                        <select
                                            value={formData.roomType}
                                            onChange={(e) => setFormData(prev => ({ ...prev, roomType: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                        >
                                            {roomTypes.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">نوع الإقامة</label>
                                        <select
                                            value={formData.boardType}
                                            onChange={(e) => setFormData(prev => ({ ...prev, boardType: e.target.value }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                        >
                                            {boardTypes.map(type => (
                                                <option key={type.value} value={type.value}>{type.label}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            </div>

                            {/* التواريخ والأفراد */}
                            <div className="bg-gray-50 rounded-xl p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                    <Calendar className="w-5 h-5 text-orange-600" />
                                    التواريخ والأفراد
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الدخول *</label>
                                        <input
                                            type="date"
                                            value={formData.checkInDate}
                                            onChange={(e) => {
                                                setFormData(prev => ({ ...prev, checkInDate: e.target.value }));
                                                setTimeout(calculateNights, 100);
                                            }}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">تاريخ الخروج *</label>
                                        <input
                                            type="date"
                                            value={formData.checkOutDate}
                                            onChange={(e) => {
                                                setFormData(prev => ({ ...prev, checkOutDate: e.target.value }));
                                                setTimeout(calculateNights, 100);
                                            }}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">عدد الليالي</label>
                                        <input
                                            type="number"
                                            value={formData.nightsCount}
                                            readOnly
                                            className="w-full px-4 py-3 border border-gray-200 rounded-lg bg-gray-100"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">عدد الغرف</label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={formData.roomsCount}
                                            onChange={(e) => setFormData(prev => ({ ...prev, roomsCount: parseInt(e.target.value) || 1 }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">عدد البالغين</label>
                                        <input
                                            type="number"
                                            min="1"
                                            value={formData.adultsCount}
                                            onChange={(e) => setFormData(prev => ({ ...prev, adultsCount: parseInt(e.target.value) || 1 }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* الأسعار */}
                            <div className="bg-gray-50 rounded-xl p-6">
                                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                                    <DollarSign className="w-5 h-5 text-orange-600" />
                                    الأسعار
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">سعر البيع (ج.م)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.sellingPrice}
                                            onChange={(e) => setFormData(prev => ({ ...prev, sellingPrice: parseFloat(e.target.value) || 0 }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">سعر التكلفة (ج.م)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.costPrice}
                                            onChange={(e) => setFormData(prev => ({ ...prev, costPrice: parseFloat(e.target.value) || 0 }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">المدفوع (ج.م)</label>
                                        <input
                                            type="number"
                                            min="0"
                                            value={formData.paidAmount}
                                            onChange={(e) => setFormData(prev => ({ ...prev, paidAmount: parseFloat(e.target.value) || 0 }))}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                        />
                                    </div>
                                </div>
                                <div className="mt-4 p-4 bg-orange-100 rounded-lg">
                                    <div className="flex justify-between items-center">
                                        <span className="font-medium text-orange-800">الربح المتوقع:</span>
                                        <span className="text-xl font-bold text-orange-700">
                                            {(formData.sellingPrice - formData.costPrice).toLocaleString()} ج.م
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-center mt-2">
                                        <span className="font-medium text-orange-800">المتبقي:</span>
                                        <span className="text-xl font-bold text-red-600">
                                            {(formData.sellingPrice - formData.paidAmount).toLocaleString()} ج.م
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* ملاحظات */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">ملاحظات</label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                                    rows={3}
                                    placeholder="أي ملاحظات إضافية..."
                                />
                            </div>

                            {/* زر الحفظ */}
                            <div className="flex justify-end gap-4">
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                                >
                                    إعادة تعيين
                                </button>
                                <button
                                    type="submit"
                                    disabled={createBookingMutation.isPending}
                                    className="px-8 py-3 bg-gradient-to-r from-orange-600 to-amber-600 text-white rounded-lg hover:from-orange-700 hover:to-amber-700 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {createBookingMutation.isPending ? (
                                        <>
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                            جاري الحفظ...
                                        </>
                                    ) : (
                                        <>
                                            <Hotel className="w-5 h-5" />
                                            حفظ الحجز
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    )}

                    {/* الحجوزات */}
                    {activeTab === 'bookings' && (
                        <div>
                            {isLoading ? (
                                <div className="text-center py-20">
                                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
                                </div>
                            ) : !bookings || bookings.length === 0 ? (
                                <div className="text-center py-20">
                                    <Hotel className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-500 text-lg">لا توجد حجوزات غرف</p>
                                    <button
                                        onClick={() => setActiveTab('new_booking')}
                                        className="mt-4 px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
                                    >
                                        إضافة حجز جديد
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {bookings.map((booking: any) => (
                                        <div key={booking.id} className="bg-white border border-gray-200 rounded-xl p-6 hover:shadow-md transition-shadow">
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                                                                booking.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                                                    'bg-red-100 text-red-700'
                                                            }`}>
                                                            {booking.status === 'confirmed' ? 'مؤكد' :
                                                                booking.status === 'pending' ? 'قيد الانتظار' : 'ملغي'}
                                                        </span>
                                                        <span className="text-gray-500 text-sm">#{booking.id}</span>
                                                    </div>
                                                    <h3 className="text-lg font-bold text-gray-900">{booking.customerName}</h3>
                                                    <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                                        <div>
                                                            <span className="text-gray-500">الفندق:</span>
                                                            <span className="font-medium mr-2">{booking.hotelName}</span>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-500">المدينة:</span>
                                                            <span className="font-medium mr-2">{booking.hotelCity}</span>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-500">الدخول:</span>
                                                            <span className="font-medium mr-2">{dayjs(booking.checkInDate).format('YYYY-MM-DD')}</span>
                                                        </div>
                                                        <div>
                                                            <span className="text-gray-500">الخروج:</span>
                                                            <span className="font-medium mr-2">{dayjs(booking.checkOutDate).format('YYYY-MM-DD')}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="text-left">
                                                    <div className="text-2xl font-bold text-orange-600">
                                                        {booking.sellingPrice?.toLocaleString()} ج.م
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        المدفوع: {booking.paidAmount?.toLocaleString()} ج.م
                                                    </div>
                                                    {booking.paidAmount > 0 && (
                                                        <button
                                                            onClick={() => handleTransferToAccountant(booking.id, booking.paidAmount, booking.customerName)}
                                                            className="mt-2 px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 flex items-center gap-2"
                                                        >
                                                            <ArrowRightLeft className="w-4 h-4" />
                                                            تحويل للمحاسب
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* التحويلات بين الإدارات */}
                    {activeTab === 'transfers' && (
                        <DepartmentTransfersTabs department="hotels" showOutgoing={true} />
                    )}
                </div>
            </div>
        </div>
    );
}
