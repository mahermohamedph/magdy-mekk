/**
 * Transport Management Page - إدارة النقل الكاملة
 * صفحة متكاملة لإدارة نقل الحجوزات مع شركات النقل
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  Bus,
  Users,
  MapPin,
  Calendar,
  Edit2,
  Check,
  X,
  DollarSign,
  User,
  Building2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import dayjs from 'dayjs';

export const TransportManagement = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [editingPrice, setEditingPrice] = useState<number | null>(null);
  const [newPrice, setNewPrice] = useState('');
  const queryClient = useQueryClient();

  // جلب الرحلات القادمة
  const { data: trips, isLoading, error: tripsError } = useQuery({
    queryKey: ['transport-trips', selectedDate, selectedLocation],
    queryFn: async () => {
      try {
        const response = await api.get('/buses/trips', {
          params: { 
            upcoming: 'true',
            date: selectedDate || undefined,
            location: selectedLocation || undefined,
          },
        });
        return response.data.data;
      } catch (error: any) {
        console.error('Error fetching trips:', error);
        toast.error(error.response?.data?.message || 'فشل تحميل الرحلات');
        throw error;
      }
    },
    retry: 2,
    retryDelay: 1000,
  });

  // جلب الحجوزات لكل رحلة
  const { data: bookingsData, error: bookingsError } = useQuery({
    queryKey: ['transport-bookings'],
    queryFn: async () => {
      try {
        const response = await api.get('/bookings', {
          params: { pageSize: 1000 },
        });
        return response.data.data;
      } catch (error: any) {
        console.error('Error fetching bookings:', error);
        toast.error(error.response?.data?.message || 'فشل تحميل الحجوزات');
        throw error;
      }
    },
    retry: 2,
    retryDelay: 1000,
  });

  // جلب شركات النقل
  const { data: partners, error: partnersError } = useQuery({
    queryKey: ['partners'],
    queryFn: async () => {
      try {
        const response = await api.get('/partners');
        return response.data.data;
      } catch (error: any) {
        console.error('Error fetching partners:', error);
        // لا نظهر toast هنا لأن الشركاء optional
        return [];
      }
    },
    retry: 1,
  });

  // تحديث سعر الكرسي
  const updatePriceMutation = useMutation({
    mutationFn: async ({ bookingId, newPrice }: { bookingId: number; newPrice: number }) => {
      try {
        return await api.put(`/bookings/${bookingId}`, {
          baseBusSeatPrice: newPrice,
        });
      } catch (error: any) {
        console.error('Error updating seat price:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transport-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('تم تحديث سعر الكرسي بنجاح');
      setEditingPrice(null);
      setNewPrice('');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || error.response?.data?.error || 'فشل تحديث السعر';
      toast.error(message);
      console.error('Update price error:', error.response?.data);
    },
  });

  // تحويل حجز لشركة نقل
  const assignPartnerMutation = useMutation({
    mutationFn: async ({ bookingId, partnerId }: { bookingId: number; partnerId: number }) => {
      try {
        return await api.put(`/bookings/${bookingId}`, {
          partnerId,
        });
      } catch (error: any) {
        console.error('Error assigning partner:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transport-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      toast.success('تم تحويل الحجز لشركة النقل بنجاح');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || error.response?.data?.error || 'فشل تحويل الحجز';
      toast.error(message);
      console.error('Assign partner error:', error.response?.data);
    },
  });

  // ربط حجز برحلة باص
  const assignBusTripMutation = useMutation({
    mutationFn: async ({ bookingId, busTripId }: { bookingId: number; busTripId: number | null }) => {
      try {
        return await api.put(`/bookings/${bookingId}`, {
          busTripId,
        });
      } catch (error: any) {
        console.error('Error assigning bus trip:', error);
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transport-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['upcoming-trips'] });
      toast.success('🚌 تم ربط الحجز برحلة الباص بنجاح');
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || error.response?.data?.error || 'فشل ربط الحجز برحلة الباص';
      toast.error(message);
      console.error('Assign bus trip error:', error.response?.data);
    },
  });

  const handleSavePrice = (bookingId: number) => {
    if (!newPrice || parseFloat(newPrice) < 0) {
      toast.error('يرجى إدخال سعر صحيح');
      return;
    }
    updatePriceMutation.mutate({ bookingId, newPrice: parseFloat(newPrice) });
  };

  // تجميع الحجوزات حسب الموقع والتاريخ
  const groupedBookings = bookingsData?.reduce((acc: any, item: any) => {
    const booking = item.booking;
    const customer = item.customer;
    const employee = item.employee;
    
    // تخطي الحجوزات الملغاة
    if (booking.status === 'cancelled') {
      return acc;
    }
    
    // تأكد من وجود تاريخ وموقع
    if (!booking.tripDate || !booking.location) {
      console.warn('Booking missing tripDate or location:', booking.id);
      return acc;
    }
    
    const key = `${booking.tripDate}_${booking.location}`;
    
    if (!acc[key]) {
      acc[key] = {
        tripDate: booking.tripDate,
        location: booking.location,
        bookings: [],
      };
    }
    
    acc[key].bookings.push({
      ...booking,
      customerName: customer?.name || 'غير محدد',
      employeeName: employee?.name || 'غير محدد',
    });
    
    return acc;
  }, {});

  const groupedArray = Object.values(groupedBookings || {}).sort((a: any, b: any) => {
    return new Date(a.tripDate).getTime() - new Date(b.tripDate).getTime();
  });

  // فلترة الحسابات
  const filteredGroups = groupedArray.filter((group: any) => {
    if (selectedDate && group.tripDate !== selectedDate) return false;
    if (selectedLocation && !group.location.includes(selectedLocation)) return false;
    return true;
  });

  const getPartnerName = (partnerId: number | undefined) => {
    if (!partnerId) return 'لم يتم التحويل';
    const partner = partners?.find((p: any) => p.id === partnerId);
    return partner?.name || `شركة ${partnerId}`;
  };

  const getBookingStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-700 border-green-300';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700 border-yellow-300';
      case 'partially_paid':
        return 'bg-orange-100 text-orange-700 border-orange-300';
      case 'paid':
        return 'bg-blue-100 text-blue-700 border-blue-300';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-300';
    }
  };

  const getBookingStatusText = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'مؤكد';
      case 'pending':
        return 'معلق';
      case 'partially_paid':
        return 'دفع جزئي';
      case 'paid':
        return 'مدفوع';
      default:
        return status;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-blue-50 to-white p-6 rounded-2xl shadow-md border-r-4 border-blue-500">
        <div className="flex items-center gap-3 mb-3">
          <Bus className="w-10 h-10 text-blue-600" />
          <div>
            <h1 className="text-4xl font-bold text-gray-800">إدارة النقل</h1>
            <p className="text-gray-600">متابعة شاملة لجميع الحجوزات والنقل للرحلات القادمة</p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">تاريخ الرحلة</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">الموقع</label>
            <input
              type="text"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="بحث بالموقع..."
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={() => {
                setSelectedDate('');
                setSelectedLocation('');
              }}
              className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              إعادة تعيين
            </button>
          </div>
        </div>
      </div>

      {/* Error States */}
      {(tripsError || bookingsError) && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0" />
            <div>
              <h3 className="font-bold text-red-900 mb-1">خطأ في تحميل البيانات</h3>
              <p className="text-red-700 text-sm">
                {tripsError && 'فشل تحميل الرحلات. '}
                {bookingsError && 'فشل تحميل الحجوزات. '}
                يرجى المحاولة لاحقاً أو تحديث الصفحة.
              </p>
              <button
                onClick={() => {
                  queryClient.invalidateQueries({ queryKey: ['transport-trips'] });
                  queryClient.invalidateQueries({ queryKey: ['transport-bookings'] });
                }}
                className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
              >
                إعادة المحاولة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grouped Bookings */}
      {isLoading ? (
        <div className="bg-white p-12 rounded-lg shadow-md">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mb-4"></div>
            <p className="text-xl text-gray-600">جاري تحميل بيانات النقل...</p>
            <p className="text-sm text-gray-500 mt-2">قد يستغرق هذا بضع ثوانٍ</p>
          </div>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <Bus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600 mb-2">لا توجد رحلات قادمة</p>
          <p className="text-sm text-gray-500">
            {selectedDate || selectedLocation ? 'جرب تغيير الفلاتر' : 'لم يتم إنشاء أي رحلات بعد'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredGroups.map((group: any, groupIndex: number) => (
            <div key={groupIndex} className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* Group Header */}
              <div className="bg-gradient-to-l from-blue-500 to-blue-600 text-white p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Calendar className="w-8 h-8" />
                    <div>
                      <h3 className="text-2xl font-bold">
                        {dayjs(group.tripDate).format('DD/MM/YYYY')}
                      </h3>
                      <p className="text-blue-100">
                        {dayjs(group.tripDate).format('dddd')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <MapPin className="w-8 h-8" />
                    <div className="text-right">
                      <h3 className="text-2xl font-bold">{group.location}</h3>
                      <p className="text-blue-100">{group.bookings.length} حجز</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bookings Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">كود الحجز</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">اسم العميل</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">المشرف</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">مقاعد الباص</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">سعر الكرسي</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">رحلة الباص</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">شركة النقل</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">الحالة</th>
                      <th className="px-4 py-3 text-right text-sm font-medium text-gray-700">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {group.bookings.map((booking: any) => (
                      <tr key={booking.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4 text-sm font-medium text-blue-600">
                          {booking.bookingCode}
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-gray-400" />
                            <span className="font-medium">{booking.customerName}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <span className="text-gray-600">{booking.employeeName || 'غير محدد'}</span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Bus className="w-4 h-4 text-gray-400" />
                            <span className="font-bold text-gray-800">
                              {booking.baseBusSeats + booking.extraBusSeats} مقعد
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm">
                          {editingPrice === booking.id ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                step="0.01"
                                value={newPrice}
                                onChange={(e) => setNewPrice(e.target.value)}
                                className="w-24 px-2 py-1 border rounded focus:ring-2 focus:ring-blue-500"
                                placeholder={booking.baseBusSeatPrice}
                                autoFocus
                              />
                              <button
                                onClick={() => handleSavePrice(booking.id)}
                                className="p-1 text-green-600 hover:bg-green-50 rounded"
                                title="حفظ"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  setEditingPrice(null);
                                  setNewPrice('');
                                }}
                                className="p-1 text-red-600 hover:bg-red-50 rounded"
                                title="إلغاء"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-green-600" />
                              <span className="font-bold text-green-600">
                                {booking.baseBusSeatPrice} ج
                              </span>
                              <button
                                onClick={() => {
                                  setEditingPrice(booking.id);
                                  setNewPrice(booking.baseBusSeatPrice.toString());
                                }}
                                className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                                title="تعديل السعر"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <select
                            value={booking.busTripId || ''}
                            onChange={(e) => {
                              const value = e.target.value;
                              assignBusTripMutation.mutate({
                                bookingId: booking.id,
                                busTripId: value ? parseInt(value) : null,
                              });
                            }}
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                          >
                            <option value="">اختر رحلة الباص</option>
                            {trips
                              ?.filter((trip: any) => trip.tripDate === booking.tripDate)
                              ?.map((trip: any) => (
                                <option key={trip.id} value={trip.id}>
                                  {trip.routeFrom} → {trip.routeTo} ({trip.busName})
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <select
                            value={booking.partnerId || ''}
                            onChange={(e) => {
                              if (e.target.value) {
                                assignPartnerMutation.mutate({
                                  bookingId: booking.id,
                                  partnerId: parseInt(e.target.value),
                                });
                              }
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-medium border-2 ${
                              booking.partnerId
                                ? 'bg-green-50 border-green-500 text-green-700'
                                : 'bg-yellow-50 border-yellow-500 text-yellow-700'
                            }`}
                          >
                            <option value="">-- اختر شركة النقل --</option>
                            {partners?.map((partner: any) => (
                              <option key={partner.id} value={partner.id}>
                                {partner.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <div className="flex flex-col gap-2">
                            <span className={`px-3 py-1 rounded-lg text-xs font-medium border-2 inline-flex items-center gap-2 w-fit ${getBookingStatusColor(booking.status)}`}>
                              {getBookingStatusText(booking.status)}
                            </span>
                            {booking.partnerId ? (
                              <span className="flex items-center gap-1 text-xs text-green-600">
                                <Check className="w-3 h-3" />
                                <span>نقل محول</span>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-xs text-yellow-600">
                                <AlertCircle className="w-3 h-3" />
                                <span>بانتظار</span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm">
                          <div className="flex items-center gap-2">
                            {booking.partnerId && (
                              <div className="flex items-center gap-1 text-xs text-gray-500">
                                <ArrowRight className="w-3 h-3" />
                                <Building2 className="w-3 h-3" />
                                <span className="font-medium">{getPartnerName(booking.partnerId)}</span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Group Summary */}
              <div className="bg-gray-50 p-4 border-t">
                <div className="grid grid-cols-4 gap-4 text-sm">
                  <div className="text-center">
                    <p className="text-gray-600 mb-1">إجمالي المقاعد</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {group.bookings.reduce((sum: number, b: any) => sum + b.baseBusSeats + b.extraBusSeats, 0)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-gray-600 mb-1">محول للنقل</p>
                    <p className="text-2xl font-bold text-green-600">
                      {group.bookings.filter((b: any) => b.partnerId).length}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-gray-600 mb-1">بانتظار التحويل</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {group.bookings.filter((b: any) => !b.partnerId).length}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-gray-600 mb-1">إجمالي الحجوزات</p>
                    <p className="text-2xl font-bold text-gray-800">
                      {group.bookings.length}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

