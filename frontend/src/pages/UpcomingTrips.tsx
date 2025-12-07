import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Calendar, Phone, Printer, Bus, CheckCircle, XCircle, Users, Hotel, Moon, BedDouble, UtensilsCrossed, Star, Search, Filter, Download, X, FileSpreadsheet } from 'lucide-react';
import dayjs from 'dayjs';
import { PrintBooking } from '@/components/PrintBooking';
import { exportToCSV } from '@/utils/exportUtils';
import toast from 'react-hot-toast';

export const UpcomingTrips = () => {
  const [selectedDate, setSelectedDate] = useState(
    dayjs().format('YYYY-MM-DD')
  );
  const [printBooking, setPrintBooking] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'regular' | 'b2b' | 'external'>('all');
  const [filterTransport, setFilterTransport] = useState<'all' | 'internal' | 'external' | 'none'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['upcoming-trips', selectedDate],
    queryFn: async () => {
      const response = await api.get('/bookings/upcoming', {
        params: { date: selectedDate },
      });
      // البيانات تأتي مع معلومات النقل مباشرة من الـ Backend
      return response.data.data || [];
    },
  });

  // Helper to format room type
  const getRoomTypeName = (type: string) => {
    const types: Record<string, string> = {
      single: 'سنجل',
      double: 'دبل',
      triple: 'تربل',
      suite: 'جناح',
    };
    return types[type] || '-';
  };

  // Helper to format board type
  const getBoardTypeName = (type: string) => {
    const types: Record<string, string> = {
      full_board: 'فول بورد',
      half_board: 'هاف بورد',
      soft_all_inclusive: 'سوفت أول انكلوسف',
      all_inclusive: 'أول انكلوسف',
    };
    return types[type] || '-';
  };

  // Helper to get status badge
  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string }> = {
      pending: { label: 'معلق', className: 'bg-yellow-100 text-yellow-800' },
      confirmed: { label: 'مؤكد', className: 'bg-blue-100 text-blue-800' },
      partially_paid: { label: 'مدفوع جزئياً', className: 'bg-orange-100 text-orange-800' },
      paid: { label: 'مدفوع', className: 'bg-green-100 text-green-800' },
      cancelled: { label: 'ملغي', className: 'bg-red-100 text-red-800' },
    };
    const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800' };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold ${config.className}`}>
        {config.label}
      </span>
    );
  };

  // Helper to get transport status with color - محسّن لعرض حالة النقل بوضوح
  const getTransportStatus = (item: any) => {
    // ✅ تحقق من وجود نقل عبر transportSeats أو transportSeat أو busTrip
    const hasSeats = (item.transportSeats && item.transportSeats.length > 0) || item.transportSeat;
    
    if (hasSeats && item.busTrip && item.busTrip.routeFrom) {
      const routeFrom = item.busTrip.routeFrom || '—';
      const routeTo = item.busTrip.routeTo || '—';
      const seatCount = item.transportSeats?.length || (item.transportSeat ? 1 : 0);
      return {
        icon: <Bus className="w-4 h-4" />,
        text: `نقل داخلي: ${routeFrom} → ${routeTo}${seatCount > 1 ? ` (${seatCount} مقاعد)` : ''}`,
        className: 'bg-green-50 text-green-700 border-green-200',
      };
    } else if (item.booking?.busTripId && item.busTrip) {
      const routeFrom = item.busTrip.routeFrom || '—';
      const routeTo = item.busTrip.routeTo || '—';
      return {
        icon: <Bus className="w-4 h-4" />,
        text: `نقل داخلي: ${routeFrom} → ${routeTo}`,
        className: 'bg-green-50 text-green-700 border-green-200',
      };
    } else if (item.partner && item.booking?.partnerId && !item.isB2B) {
      // شركة خارجية للنقل (partners) - فقط للحجوزات العادية وليس B2B
      // قد يكون لها مقاعد أو لا
      if (hasSeats) {
        return {
          icon: <Bus className="w-4 h-4" />,
          text: `شركة خارجية + نقل داخلي: ${item.partner.name}`,
          className: 'bg-purple-50 text-purple-700 border-purple-200',
        };
      }
      return {
        icon: <Bus className="w-4 h-4" />,
        text: `شركة خارجية: ${item.partner.name}`,
        className: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    } else if (item.isB2B && item.busTrip) {
      // حجز B2B - مع توضيح الشركة (من company وليس partner)
      const routeFrom = item.busTrip.routeFrom || '—';
      const routeTo = item.busTrip.routeTo || '—';
      const companyName = item.company?.name || item.partner?.name || 'شركة B2B'; // استخدام company أولاً
      return {
        icon: <Bus className="w-4 h-4" />,
        text: `B2B (${companyName}): ${routeFrom} → ${routeTo}`,
        className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      };
    } else if (item.isB2B) {
      // حجز B2B بدون رحلة باص
      const companyName = item.company?.name || item.partner?.name || 'شركة B2B'; // استخدام company أولاً
      return {
        icon: <Bus className="w-4 h-4" />,
        text: `B2B (${companyName}) - بدون رحلة باص`,
        className: 'bg-yellow-50 text-yellow-700 border-yellow-200',
      };
    }
    return {
      icon: <XCircle className="w-4 h-4" />,
      text: 'لم يتم حجز النقل',
      className: 'bg-red-50 text-red-700 border-red-200',
    };
  };

  // فلترة البيانات حسب البحث والفلاتر
  const filteredData = useMemo(() => {
    if (!data) return [];
    
    let filtered = data;
    
    // فلترة حسب البحث
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((item: any) => {
        const customerName = item.customer?.name?.toLowerCase() || '';
        const customerPhone = item.customer?.phone1 || item.customer?.phone || '';
        const bookingCode = item.booking?.bookingCode?.toLowerCase() || '';
        const location = item.booking?.location?.toLowerCase() || '';
        const hotelName = item.hotel?.name?.toLowerCase() || item.customHotelName?.toLowerCase() || '';
        
        return customerName.includes(query) ||
               customerPhone.includes(query) ||
               bookingCode.includes(query) ||
               location.includes(query) ||
               hotelName.includes(query);
      });
    }
    
    // فلترة حسب نوع الحجز
    if (filterType === 'regular') {
      filtered = filtered.filter((item: any) => !item.isB2B);
    } else if (filterType === 'b2b') {
      filtered = filtered.filter((item: any) => item.isB2B);
    } else if (filterType === 'external') {
      filtered = filtered.filter((item: any) => item.partner && item.booking?.partnerId && !item.isB2B);
    }
    
    // فلترة حسب حالة النقل
    if (filterTransport === 'internal') {
      filtered = filtered.filter((item: any) => {
        const hasSeats = (item.transportSeats && item.transportSeats.length > 0) || item.transportSeat;
        return hasSeats && item.busTrip && !item.partner;
      });
    } else if (filterTransport === 'external') {
      filtered = filtered.filter((item: any) => item.partner && item.booking?.partnerId && !item.isB2B);
    } else if (filterTransport === 'none') {
      filtered = filtered.filter((item: any) => {
        const hasSeats = (item.transportSeats && item.transportSeats.length > 0) || item.transportSeat;
        return !hasSeats && !item.busTrip && !item.partner;
      });
    }
    
    return filtered;
  }, [data, searchQuery, filterType, filterTransport]);

  // تصدير البيانات إلى Excel/CSV
  const handleExport = () => {
    if (!filteredData || filteredData.length === 0) {
      toast.error('لا توجد بيانات للتصدير');
      return;
    }

    const exportData = filteredData.map((item: any, index: number) => {
      const seats = item.transportSeats?.map((s: any) => s.seatNumber).join(', ') || item.transportSeat || '-';
      const transportStatus = getTransportStatus(item);
      
      return {
        '#': index + 1,
        'كود الحجز': item.booking.bookingCode,
        'نوع الحجز': item.isB2B ? 'B2B' : 'عادي',
        'حالة النقل': transportStatus.text,
        'رقم المقعد': seats,
        'نظام الحجز': item.isB2B ? 'B2B' : (item.bookingSystem === 'new' ? 'نظام جديد' : item.bookingSystem === 'old' ? 'نظام قديم' : '-'),
        'اسم العميل': item.customer?.name || '-',
        'الهاتف': item.customer?.phone1 || item.customer?.phone || '-',
        'الوجهة': item.booking.location,
        'الفندق': item.customHotelName || item.hotel?.name || '-',
        'نوع الغرفة': item.booking.roomType ? getRoomTypeName(item.booking.roomType) : '-',
        'نوع الإقامة': item.booking.boardType ? getBoardTypeName(item.booking.boardType) : '-',
        'الأفراد': item.booking.adultsCount,
        'الأطفال': item.booking.childrenCount || 0,
        'الليالي': item.booking.nights,
        'الغرف': item.booking.roomsCount,
        'المبلغ الكلي': item.booking.totalPrice,
        'المدفوع': item.booking.paidAmount,
        'المتبقي': item.booking.remainingAmount,
        'الحالة': getStatusBadge(item.booking.status).props.children,
        'الموظف': item.employee?.name || '-',
        'الشركة': item.isB2B ? (item.company?.name || '-') : (item.partner?.name || '-'),
      };
    });

    exportToCSV(exportData, `رحلات_${selectedDate}`);
    toast.success('تم تصدير البيانات بنجاح');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <h1 className="text-3xl font-bold">الرحلات القادمة</h1>
        <div className="flex items-center gap-2 flex-wrap">
          {/* بحث */}
          <div className="relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، الهاتف، الكود..."
              className="pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent w-64"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          
          {/* فلتر */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              showFilters || filterType !== 'all' || filterTransport !== 'all'
                ? 'bg-primary-100 text-primary-700 border-2 border-primary-300'
                : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
            }`}
          >
            <Filter className="w-5 h-5" />
            فلترة
            {(filterType !== 'all' || filterTransport !== 'all') && (
              <span className="bg-primary-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">
                {(filterType !== 'all' ? 1 : 0) + (filterTransport !== 'all' ? 1 : 0)}
              </span>
            )}
          </button>
          
          {/* تصدير */}
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
            title="تصدير إلى Excel"
          >
            <FileSpreadsheet className="w-5 h-5" />
            تصدير
          </button>
          
          {/* التاريخ */}
          <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg shadow-md border border-gray-200">
            <Calendar className="w-5 h-5 text-primary-600" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="border-none focus:ring-0 bg-transparent"
            />
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">نوع الحجز</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'الكل' },
                  { value: 'regular', label: 'حجوزات عادية' },
                  { value: 'b2b', label: 'حجوزات B2B' },
                  { value: 'external', label: 'شركات خارجية' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setFilterType(option.value as any)}
                    className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                      filterType === option.value
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">حالة النقل</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: 'all', label: 'الكل' },
                  { value: 'internal', label: 'نقل داخلي' },
                  { value: 'external', label: 'شركة خارجية' },
                  { value: 'none', label: 'بدون نقل' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setFilterTransport(option.value as any)}
                    className={`px-3 py-1 rounded-lg text-sm transition-colors ${
                      filterTransport === option.value
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => {
                setFilterType('all');
                setFilterTransport('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              إعادة تعيين
            </button>
          </div>
        </div>
      )}

      {/* Statistics Banner */}
      {(() => {
        // Calculate statistics - استخدام filteredData بدلاً من data
        const totalTrips = filteredData?.length || 0;
        const totalGuests = filteredData?.reduce((acc: number, item: any) => {
          const adults = item.booking?.adultsCount || 0;
          const children = item.booking?.childrenCount || 0;
          return acc + adults + children;
        }, 0) || 0;
        
        // Count reserved seats (from transportSeats array or transportSeat)
        const reservedSeats = filteredData?.reduce((acc: number, item: any) => {
          if (item.transportSeats && item.transportSeats.length > 0) {
            return acc + item.transportSeats.length;
          } else if (item.transportSeat) {
            return acc + 1;
          }
          return acc;
        }, 0) || 0;
        
        // Count unique clients (including B2B bookings)
        const uniqueClients = new Set(
          filteredData?.map((item: any) => {
            // For regular bookings
            if (item.customer?.id) return `customer-${item.customer.id}`;
            // For B2B bookings, use customer name + phone as unique identifier
            if (item.isB2B && item.customer?.name) {
              return `b2b-${item.customer.name}-${item.customer.phone || ''}`;
            }
            return null;
          }).filter(Boolean)
        ).size || 0;
        
        // Count destinations and their types
        const destinations = new Map<string, { count: number; type: string }>();
        filteredData?.forEach((item: any) => {
          const location = item.booking?.location || '-';
          const hotelType = item.hotel?.category || item.customHotelName ? 'فندق مخصص' : 'غير محدد';
          if (destinations.has(location)) {
            const existing = destinations.get(location)!;
            destinations.set(location, { ...existing, count: existing.count + 1 });
          } else {
            destinations.set(location, { count: 1, type: hotelType });
          }
        });
        const destinationsCount = destinations.size;
        const destinationsList = Array.from(destinations.entries()).map(([name, info]) => ({
          name,
          count: info.count,
          type: info.type
        }));

        return (
          <div className="bg-gradient-to-l from-primary-500 to-primary-600 text-white p-6 rounded-lg shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold">
                  رحلات يوم {dayjs(selectedDate).format('DD/MM/YYYY')}
                </h2>
                <p className="text-primary-100 mt-1 flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  إجمالي الرحلات: {totalTrips}
                </p>
              </div>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors"
              >
                <Printer className="w-5 h-5" />
                طباعة الكل
              </button>
            </div>
            
            {/* Main Statistics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 text-center border border-white/20">
                <div className="text-3xl font-bold mb-1">{reservedSeats}</div>
                <div className="text-sm text-primary-100">كراسي محجوزة</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 text-center border border-white/20">
                <div className="text-3xl font-bold mb-1">{uniqueClients}</div>
                <div className="text-sm text-primary-100">عدد العملاء</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 text-center border border-white/20">
                <div className="text-3xl font-bold mb-1">{destinationsCount}</div>
                <div className="text-sm text-primary-100">عدد الوجهات</div>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 text-center border border-white/20">
                <div className="text-3xl font-bold mb-1">{totalGuests}</div>
                <div className="text-sm text-primary-100">إجمالي الأفراد</div>
              </div>
            </div>

            {/* Destinations Breakdown */}
            {destinationsList.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/20">
                <h3 className="text-lg font-bold mb-3">تفاصيل الوجهات:</h3>
                <div className="flex flex-wrap gap-2">
                  {destinationsList.map((dest, idx) => (
                    <div key={idx} className="bg-white/15 backdrop-blur-sm px-3 py-2 rounded-lg border border-white/20">
                      <span className="font-bold">{dest.name}</span>
                      <span className="text-primary-100 text-sm mr-2">({dest.count} رحلة)</span>
                      <span className="text-xs text-primary-200">{dest.type}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Loading / Empty States */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">جاري تحميل الرحلات...</p>
        </div>
      ) : data?.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا توجد رحلات في هذا التاريخ</p>
        </div>
      ) : (
        /* Excel-style Table */
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              {/* Table Header - نضيف عمودين جديدين */}
              <thead>
                <tr className="bg-gradient-to-l from-gray-700 to-gray-800 text-white">
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">#</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">كود الحجز</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">حالة النقل</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">رقم المقعد</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">نظام الحجز</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">العميل</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الهاتف</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الوجهة</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الفندق</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">نوع الغرفة</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">نوع الإقامة</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الأفراد</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الأطفال</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الليالي</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الغرف</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">المبلغ الكلي</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">المدفوع</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">المتبقي</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الحالة</th>
                  <th className="px-4 py-3 text-right text-sm font-bold border-l border-gray-600">الموظف</th>
                  <th className="px-4 py-3 text-right text-sm font-bold">إجراءات</th>
                </tr>
              </thead>

              {/* Table Body - استخدام filteredData */}
              <tbody className="divide-y divide-gray-200">
                {filteredData?.length === 0 ? (
                  <tr>
                    <td colSpan={20} className="px-6 py-12 text-center text-gray-500">
                      <div className="flex flex-col items-center gap-2">
                        <Search className="w-12 h-12 text-gray-300" />
                        <p className="text-lg font-medium">لا توجد نتائج</p>
                        <p className="text-sm">جرب تغيير الفلاتر أو البحث</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredData?.map((item: any, index: number) => {
                  const transportStatus = getTransportStatus(item);
                  return (
                    <tr key={`${item.isB2B ? 'b2b' : 'booking'}-${item.booking.id || item.b2bBookingId || index}`} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 border-l border-gray-200 text-sm font-bold text-gray-600">{index + 1}</td>
                      <td className="px-4 py-3 border-l border-gray-200">
                        <div className="flex flex-col gap-1">
                          <span className={`font-bold ${item.isB2B ? 'text-purple-600' : 'text-primary-600'}`}>
                            {item.booking.bookingCode}
                          </span>
                          {item.isB2B && (
                            <span className="text-xs text-purple-500 font-medium" title="حجز B2B من الشركات">
                              B2B
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200">
                        <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${transportStatus.className}`}>
                          {transportStatus.icon}
                          <span className="text-xs font-bold whitespace-nowrap">{transportStatus.text}</span>
                        </div>
                      </td>
                      
                      {/* العمود: رقم المقعد - عرض جميع المقاعد مع أسماء المسافرين */}
                      <td className="px-4 py-3 border-l border-gray-200">
                        {item.transportSeats && item.transportSeats.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 justify-center">
                            {item.transportSeats.map((seat: any, idx: number) => {
                              const hasDifferentPassenger = seat.passengerName && 
                                seat.passengerName !== item.customer?.name && 
                                seat.passengerName.trim() !== '';
                              
                              return (
                                <div 
                                  key={idx} 
                                  className="flex flex-col items-center gap-0.5 group relative"
                                  title={hasDifferentPassenger ? `المسافر: ${seat.passengerName}\nالمقعد: ${seat.seatNumber}` : `المقعد: ${seat.seatNumber}`}
                                >
                                  <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded font-bold text-xs border border-blue-200 hover:bg-blue-200 transition-colors cursor-help">
                                    {seat.seatNumber}
                                  </span>
                                  {hasDifferentPassenger && (
                                    <span 
                                      className="text-[10px] text-gray-600 truncate max-w-[70px] font-medium bg-gray-50 px-1 rounded" 
                                      title={`اسم المسافر: ${seat.passengerName}`}
                                    >
                                      {seat.passengerName.length > 8 ? `${seat.passengerName.substring(0, 7)}...` : seat.passengerName}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                            {item.transportSeats.length > 1 && (
                              <div className="text-[10px] text-gray-500 mt-1 w-full text-center">
                                ({item.transportSeats.length} مقاعد)
                              </div>
                            )}
                          </div>
                        ) : item.transportSeat ? (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded font-bold text-sm border border-blue-200">
                            {item.transportSeat}
                          </span>
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-gray-400 text-xs">—</span>
                            <span 
                              className="text-gray-400 text-[10px] leading-tight text-center max-w-[80px] cursor-help" 
                              title={
                                item.partner && !item.isB2B ? 'نقل عبر شركة خارجية (لا يوجد مقاعد في باصاتنا)' : 
                                item.isB2B ? 'حجز B2B بدون مقاعد محجوزة' : 
                                'لم يتم حجز النقل لهذا الحجز'
                              }
                            >
                              {item.partner && !item.isB2B ? 'شركة خارجية' : item.isB2B ? 'B2B' : 'لا يوجد'}
                            </span>
                          </div>
                        )}
                      </td>
                      
                      {/* العمود: نظام الحجز - محسّن لعرض B2B */}
                      <td className="px-4 py-3 border-l border-gray-200 text-center">
                        {item.isB2B ? (
                          <div className="flex flex-col items-center gap-1">
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs font-bold">
                              <Star className="w-3 h-3" />
                              B2B
                            </span>
                            <span className="text-[10px] text-indigo-600" title="حجز من الشركات (B2B)">
                              حجز شركات
                            </span>
                          </div>
                        ) : item.bookingSystem === 'new' || (item.transportSeats && item.transportSeats.length > 0 && item.transportSeats[0].bookingSystem === 'new') ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-bold">
                            <Star className="w-3 h-3" />
                            نظام جديد
                          </span>
                        ) : item.bookingSystem === 'old' || (item.transportSeats && item.transportSeats.length > 0 && item.transportSeats[0].bookingSystem === 'old') ? (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                            نظام قديم
                          </span>
                        ) : item.booking?.busTripId || item.busTrip ? (
                          <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs">
                            نظام قديم
                          </span>
                        ) : (
                          <div className="flex flex-col items-center gap-1">
                            <span className="text-gray-400 text-xs">—</span>
                            <span className="text-gray-400 text-[10px] leading-tight text-center max-w-[80px]" title={
                              item.partner ? 'نقل عبر شركة خارجية (لا يوجد نظام حجز داخلي)' : 
                              'لم يتم حجز النقل'
                            }>
                              {item.partner ? 'خارجي' : 'لا يوجد'}
                            </span>
                          </div>
                        )}
                      </td>
                      
                      <td className="px-4 py-3 border-l border-gray-200">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{item.customer?.name || '-'}</span>
                          {item.isB2B && item.company && (
                            <span className="text-[10px] text-purple-600 font-medium" title={`شركة B2B: ${item.company.name}`}>
                              {item.company.name}
                            </span>
                          )}
                          {item.partner && !item.isB2B && (
                            <span className="text-[10px] text-blue-600 font-medium" title={`شركة نقل خارجية: ${item.partner.name}`}>
                              {item.partner.name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200 text-sm text-gray-600" dir="ltr">
                        {item.customer?.phone1 || item.customer?.phone ? (
                          <a 
                            href={`tel:${item.customer.phone1 || item.customer.phone}`}
                            className="hover:text-primary-600 hover:underline transition-colors"
                            title="اضغط للاتصال"
                          >
                            {item.customer.phone1 || item.customer.phone}
                          </a>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">{item.booking.location}</span>
                          {item.busTrip && (
                            <span className="text-[10px] text-gray-500" title={`المسار: ${item.busTrip.routeFrom} → ${item.busTrip.routeTo}`}>
                              {item.busTrip.routeFrom} → {item.busTrip.routeTo}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200 text-sm">
                        {item.customHotelName || item.hotel?.name ? (
                          <span>{item.customHotelName || item.hotel?.name}</span>
                        ) : (
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="text-gray-400 text-xs">—</span>
                            <span className="text-gray-400 text-[10px]" title={
                              item.isB2B ? 'حجز B2B للنقل فقط (لا يحتوي على فندق)' : 
                              'لم يتم تحديد فندق لهذا الحجز'
                            }>
                              {item.isB2B ? 'نقل فقط' : 'غير محدد'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200 text-sm">
                        {item.booking.roomType ? (
                          <div className="flex items-center gap-1">
                            <BedDouble className="w-3 h-3 text-gray-500" />
                            {getRoomTypeName(item.booking.roomType)}
                          </div>
                        ) : (
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="text-gray-400 text-xs">—</span>
                            <span className="text-gray-400 text-[10px]" title={
                              item.isB2B ? 'حجز B2B للنقل فقط (لا يحتوي على غرف)' : 
                              item.booking.nights === 0 ? 'رحلة بدون إقامة' : 
                              'لم يتم تحديد نوع الغرفة'
                            }>
                              {item.isB2B ? 'نقل فقط' : item.booking.nights === 0 ? 'بدون إقامة' : 'غير محدد'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200 text-sm">
                        {item.booking.boardType ? (
                          <div className="flex items-center gap-1">
                            <UtensilsCrossed className="w-3 h-3 text-gray-500" />
                            {getBoardTypeName(item.booking.boardType)}
                          </div>
                        ) : (
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="text-gray-400 text-xs">—</span>
                            <span className="text-gray-400 text-[10px]" title={
                              item.isB2B ? 'حجز B2B للنقل فقط (لا يحتوي على إقامة)' : 
                              item.booking.nights === 0 ? 'رحلة بدون إقامة' : 
                              'لم يتم تحديد نوع الإقامة'
                            }>
                              {item.isB2B ? 'نقل فقط' : item.booking.nights === 0 ? 'بدون إقامة' : 'غير محدد'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200 text-center font-bold">{item.booking.adultsCount}</td>
                      <td className="px-4 py-3 border-l border-gray-200 text-center font-bold text-blue-600">{item.booking.childrenCount || 0}</td>
                      <td className="px-4 py-3 border-l border-gray-200 text-center font-bold">
                        {item.booking.nights > 0 ? (
                          <div className="flex items-center justify-center gap-1">
                            <Moon className="w-3 h-3 text-gray-500" />
                            {item.booking.nights}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="text-gray-400 text-xs">0</span>
                            <span className="text-gray-400 text-[10px]" title="رحلة بدون إقامة (نقل فقط)">
                              {item.isB2B ? 'نقل فقط' : 'بدون إقامة'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200 text-center font-bold">
                        {item.booking.roomsCount > 0 ? (
                          item.booking.roomsCount
                        ) : (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="text-gray-400 text-xs">0</span>
                            <span className="text-gray-400 text-[10px]" title={
                              item.isB2B ? 'حجز B2B للنقل فقط (لا يحتوي على غرف)' : 
                              'رحلة بدون إقامة'
                            }>
                              {item.isB2B ? 'نقل فقط' : 'بدون إقامة'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-bold text-gray-800">{item.booking.totalPrice?.toLocaleString()} ج</span>
                          {item.isB2B && (
                            <span className="text-[10px] text-purple-600" title="حجز B2B">
                              B2B
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="font-bold text-green-600">{item.booking.paidAmount?.toLocaleString()} ج</span>
                          {item.booking.totalPrice > 0 && (
                            <span className="text-[10px] text-gray-500">
                              ({Math.round((item.booking.paidAmount / item.booking.totalPrice) * 100)}%)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200">
                        <div className="flex flex-col items-end gap-0.5">
                          <span className={`font-bold ${item.booking.remainingAmount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {item.booking.remainingAmount?.toLocaleString()} ج
                          </span>
                          {item.booking.remainingAmount > 0 && (
                            <span className="text-[10px] text-orange-600 font-medium" title="يحتاج متابعة">
                              متبقي
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 border-l border-gray-200">{getStatusBadge(item.booking.status)}</td>
                      <td className="px-4 py-3 border-l border-gray-200 text-sm">
                        {item.employee?.name ? (
                          <div className="flex items-center gap-1">
                            <Users className="w-3 h-3 text-gray-500" />
                            {item.employee.name}
                          </div>
                        ) : (
                          <div className="flex flex-col items-start gap-0.5">
                            <span className="text-gray-400 text-xs">—</span>
                            <span className="text-gray-400 text-[10px]" title={
                              item.isB2B ? 'حجز B2B (لا يوجد موظف مسؤول)' : 
                              'لم يتم تحديد موظف مسؤول'
                            }>
                              {item.isB2B ? 'B2B' : 'غير محدد'}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => window.open(`tel:${item.customer?.phone}`)}
                            className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                            title="اتصال"
                          >
                            <Phone className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setPrintBooking(item)}
                            className="p-2 bg-primary-100 text-primary-700 rounded-lg hover:bg-primary-200 transition-colors"
                            title="طباعة"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer - Summary - استخدام filteredData */}
          <div className="bg-gray-50 px-6 py-4 border-t-2 border-gray-300">
            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <p className="text-sm text-gray-600">إجمالي الرحلات</p>
                <p className="text-2xl font-bold text-primary-600">
                  {filteredData?.length || 0}
                  {filteredData?.length !== data?.length && (
                    <span className="text-sm text-gray-500"> / {data?.length || 0}</span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">إجمالي الأفراد</p>
                <p className="text-2xl font-bold text-blue-600">
                  {filteredData?.reduce((sum: number, item: any) => sum + (item.booking.adultsCount || 0), 0) || 0}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">إجمالي المبالغ</p>
                <p className="text-2xl font-bold text-green-600">
                  {filteredData?.reduce((sum: number, item: any) => sum + (item.booking.totalPrice || 0), 0).toLocaleString() || 0} ج
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">إجمالي المتبقي</p>
                <p className="text-2xl font-bold text-red-600">
                  {filteredData?.reduce((sum: number, item: any) => sum + (item.booking.remainingAmount || 0), 0).toLocaleString() || 0} ج
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Modal */}
      {printBooking && (
        <PrintBooking
          booking={printBooking}
          onClose={() => setPrintBooking(null)}
        />
      )}
    </div>
  );
};



