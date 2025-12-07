import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { 
  Plus, Search, Edit, Trash, Bus as BusIcon, Calendar, Truck, Ticket, Users, Eye, 
  DollarSign, Building2, TrendingUp, BarChart3, Filter, X, Clock, MapPin, 
  Activity, Calendar as CalendarIcon, ArrowRightLeft
} from 'lucide-react';
import { BusForm } from '@/components/BusForm';
import { BusTripForm } from '@/components/BusTripForm';
import { TransportManagement } from './TransportManagement';
import { BusBookingModal } from '@/components/buses/BusBookingModal';
import { QuickBusBookingModal } from '@/components/buses/QuickBusBookingModal';
import { TripPassengersList } from '@/components/buses/TripPassengersList';
import { TripDetails } from '@/components/buses/TripDetails';
import { BusFinancials } from '@/components/buses/BusFinancials';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';
import dayjs from 'dayjs';

type TabType = 'dashboard' | 'buses' | 'trips' | 'trips-internal' | 'trips-external' | 'transport' | 'financials' | 'customer-bookings' | 'transfers';

export const Buses = () => {
  const [search, setSearch] = useState('');
  const [showBusForm, setShowBusForm] = useState(false);
  const [showTripForm, setShowTripForm] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showQuickBookingModal, setShowQuickBookingModal] = useState(false);
  const [showPassengersList, setShowPassengersList] = useState(false);
  const [showTripDetails, setShowTripDetails] = useState(false);
  const [selectedBus, setSelectedBus] = useState<any>(null);
  const [selectedTripId, setSelectedTripId] = useState<number | undefined>(undefined);
  const [selectedTripForDetails, setSelectedTripForDetails] = useState<number | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const queryClient = useQueryClient();

  // Filters for trips
  const [tripFilters, setTripFilters] = useState({
    dateFrom: '',
    dateTo: '',
    routeFrom: '',
    routeTo: '',
    busId: '',
    showFilters: false,
    showAllTrips: false, // إظهار جميع الرحلات (حتى القديمة)
  });

  // Fetch buses
  const { data: busesData, isLoading: busesLoading } = useQuery({
    queryKey: ['buses'],
    queryFn: async () => {
      const response = await api.get('/buses');
      return response.data.data;
    },
  });

  // Fetch ALL trips for statistics (without filters) - جلب جميع الرحلات للإحصائيات
  const { data: allTripsData } = useQuery({
    queryKey: ['bus-trips-all'],
    queryFn: async () => {
      const response = await api.get('/buses/trips', { params: {} });
      return response.data.data;
    },
  });

  // Fetch trips with filters
  const { data: tripsData, isLoading: tripsLoading } = useQuery({
    queryKey: ['bus-trips', tripFilters.dateFrom, tripFilters.dateTo, tripFilters.busId, tripFilters.showAllTrips],
    queryFn: async () => {
      const params: any = {};
      // فقط إذا لم يكن showAllTrips مفعلاً، نعرض الرحلات القادمة فقط
      if (!tripFilters.showAllTrips) {
        params.upcoming = 'true';
      }
      if (tripFilters.dateFrom) params.dateFrom = tripFilters.dateFrom;
      if (tripFilters.dateTo) params.dateTo = tripFilters.dateTo;
      if (tripFilters.busId) params.busId = tripFilters.busId;
      
      const response = await api.get('/buses/trips', { params });
      return response.data.data;
    },
  });

  // Separate ALL trips by type for statistics (internal vs external) - بناء كامل ومتكامل
  // رحلة داخلية = الباص تبعنا (لا يوجد ownerPartnerId) + جميع الحجوزات عليها داخلية
  // رحلة خارجية = الباص تبع شركة أخرى (يوجد ownerPartnerId) + جميع الحجوزات عليها خارجية
  const allInternalTrips = useMemo(() => {
    if (!allTripsData) return [];
    return allTripsData.filter((item: any) => {
      // الباص يجب أن يكون تبعنا (لا يوجد ownerPartnerId)
      const isOurBus = !item.bus?.ownerPartnerId;
      return isOurBus;
    });
  }, [allTripsData]);

  const allExternalTrips = useMemo(() => {
    if (!allTripsData) return [];
    return allTripsData.filter((item: any) => {
      // الباص يجب أن يكون تبع شركة أخرى (يوجد ownerPartnerId)
      const isExternalBus = !!item.bus?.ownerPartnerId;
      return isExternalBus;
    });
  }, [allTripsData]);

  // Separate FILTERED trips by type (internal vs external) - للعرض المفلتر
  // استخدام allTripsData للإحصائيات والعرض الصحيح
  const internalTrips = useMemo(() => {
    if (!allTripsData) return [];
    return allTripsData.filter((item: any) => {
      // الباص يجب أن يكون تبعنا (لا يوجد ownerPartnerId)
      const isOurBus = !item.bus?.ownerPartnerId;
      return isOurBus;
    });
  }, [allTripsData]);

  const externalTrips = useMemo(() => {
    if (!allTripsData) return [];
    return allTripsData.filter((item: any) => {
      // الباص يجب أن يكون تبع شركة أخرى (يوجد ownerPartnerId)
      const isExternalBus = !!item.bus?.ownerPartnerId;
      return isExternalBus;
    });
  }, [allTripsData]);

  // Fetch statistics
  const { data: stats } = useQuery({
    queryKey: ['bus-stats'],
    queryFn: async () => {
      try {
        const response = await api.get('/buses/stats');
        return response.data.data;
      } catch (error) {
        console.error('Error fetching bus stats:', error);
        return {
          totalBuses: busesData?.length || 0,
          totalTrips: 0,
          totalSeats: 0,
          bookedSeats: 0,
          availableSeats: 0,
          occupancyRate: 0,
          todayTrips: 0,
          upcomingTrips: 0,
        };
      }
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const deleteBusMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/buses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buses'] });
      queryClient.invalidateQueries({ queryKey: ['bus-stats'] });
      toast.success('تم حذف الحافلة بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف الحافلة');
    },
  });

  const handleEdit = (bus: any) => {
    setSelectedBus(bus);
    setShowBusForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الحافلة؟')) {
      deleteBusMutation.mutate(id);
    }
  };

  const filteredBuses = useMemo(() => {
    if (!busesData) return [];
    if (!search) return busesData;
    
    const searchLower = search.toLowerCase();
    return busesData.filter((bus: any) =>
      bus.name.toLowerCase().includes(searchLower) ||
      bus.busCode.toLowerCase().includes(searchLower) ||
      bus.plateNo?.toLowerCase().includes(searchLower)
    );
  }, [busesData, search]);

  // فلترة الرحلات - استخدام allTripsData عندما showAllTrips مفعّل
  const filteredTrips = useMemo(() => {
    // إذا كان showAllTrips مفعّل، استخدم allTripsData (جميع الرحلات)
    // وإلا استخدم tripsData (الرحلات القادمة فقط)
    const sourceData = tripFilters.showAllTrips ? allTripsData : tripsData;
    if (!sourceData) return [];
    
    let filtered = sourceData;
    
    // فلترة حسب التاريخ (فقط إذا لم يكن showAllTrips مفعّل)
    if (!tripFilters.showAllTrips) {
      // tripsData بالفعل مفلتر بـ upcoming، لا حاجة لفلترة إضافية
    } else {
      // إذا showAllTrips مفعّل، نطبق فلترة التاريخ إذا كانت موجودة
      if (tripFilters.dateFrom) {
        filtered = filtered.filter((item: any) =>
          item.trip?.tripDate >= tripFilters.dateFrom
        );
      }
      if (tripFilters.dateTo) {
        filtered = filtered.filter((item: any) =>
          item.trip?.tripDate <= tripFilters.dateTo
        );
      }
    }
    
    // فلترة حسب المسار
    if (tripFilters.routeFrom) {
      filtered = filtered.filter((item: any) =>
        item.trip?.routeFrom?.toLowerCase().includes(tripFilters.routeFrom.toLowerCase())
      );
    }
    
    if (tripFilters.routeTo) {
      filtered = filtered.filter((item: any) =>
        item.trip?.routeTo?.toLowerCase().includes(tripFilters.routeTo.toLowerCase())
      );
    }
    
    // فلترة حسب الحافلة
    if (tripFilters.busId) {
      filtered = filtered.filter((item: any) =>
        item.bus?.id === parseInt(tripFilters.busId)
      );
    }
    
    return filtered;
  }, [tripsData, allTripsData, tripFilters]);

  // فلترة الرحلات الداخلية - يجب أن يكون useMemo دائماً (قواعد React Hooks)
  const filteredInternalTrips = useMemo(() => {
    if (!internalTrips) return [];
    let filtered = internalTrips;
    
    // فلترة حسب التاريخ
    if (tripFilters.dateFrom) {
      filtered = filtered.filter((item: any) =>
        item.trip?.tripDate >= tripFilters.dateFrom
      );
    }
    if (tripFilters.dateTo) {
      filtered = filtered.filter((item: any) =>
        item.trip?.tripDate <= tripFilters.dateTo
      );
    }
    
    // فلترة حسب المسار
    if (tripFilters.routeFrom) {
      filtered = filtered.filter((item: any) =>
        item.trip?.routeFrom?.toLowerCase().includes(tripFilters.routeFrom.toLowerCase())
      );
    }
    if (tripFilters.routeTo) {
      filtered = filtered.filter((item: any) =>
        item.trip?.routeTo?.toLowerCase().includes(tripFilters.routeTo.toLowerCase())
      );
    }
    
    // فلترة حسب الحافلة
    if (tripFilters.busId) {
      filtered = filtered.filter((item: any) =>
        item.bus?.id === parseInt(tripFilters.busId)
      );
    }
    
    // إذا لم يكن showAllTrips مفعّل، نعرض فقط الرحلات القادمة
    if (!tripFilters.showAllTrips) {
      const today = new Date().toISOString().split('T')[0];
      filtered = filtered.filter((item: any) =>
        item.trip?.tripDate >= today
      );
    }
    
    return filtered;
  }, [internalTrips, tripFilters]);

  // فلترة الرحلات الخارجية - يجب أن يكون useMemo دائماً (قواعد React Hooks)
  const filteredExternalTrips = useMemo(() => {
    if (!externalTrips) return [];
    let filtered = externalTrips;
    
    // فلترة حسب التاريخ
    if (tripFilters.dateFrom) {
      filtered = filtered.filter((item: any) =>
        item.trip?.tripDate >= tripFilters.dateFrom
      );
    }
    if (tripFilters.dateTo) {
      filtered = filtered.filter((item: any) =>
        item.trip?.tripDate <= tripFilters.dateTo
      );
    }
    
    // فلترة حسب المسار
    if (tripFilters.routeFrom) {
      filtered = filtered.filter((item: any) =>
        item.trip?.routeFrom?.toLowerCase().includes(tripFilters.routeFrom.toLowerCase())
      );
    }
    if (tripFilters.routeTo) {
      filtered = filtered.filter((item: any) =>
        item.trip?.routeTo?.toLowerCase().includes(tripFilters.routeTo.toLowerCase())
      );
    }
    
    // فلترة حسب الحافلة
    if (tripFilters.busId) {
      filtered = filtered.filter((item: any) =>
        item.bus?.id === parseInt(tripFilters.busId)
      );
    }
    
    // إذا لم يكن showAllTrips مفعّل، نعرض فقط الرحلات القادمة
    if (!tripFilters.showAllTrips) {
      const today = new Date().toISOString().split('T')[0];
      filtered = filtered.filter((item: any) =>
        item.trip?.tripDate >= today
      );
    }
    
    return filtered;
  }, [externalTrips, tripFilters]);

  const clearFilters = () => {
    setTripFilters({
      dateFrom: '',
      dateTo: '',
      routeFrom: '',
      routeTo: '',
      busId: '',
      showFilters: false,
      showAllTrips: false,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl shadow-lg">
            <BusIcon className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">إدارة الحافلات والرحلات</h1>
            <p className="text-sm text-gray-500 mt-1">نظام متكامل لإدارة الحافلات والرحلات والحجوزات</p>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setShowPassengersList(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-green-600 to-teal-600 text-white px-4 py-2 rounded-lg hover:from-green-700 hover:to-teal-700 transition-all shadow-lg"
          >
            <Users className="w-5 h-5" />
            قائمة المسافرين
          </button>
          <button
            onClick={() => setShowQuickBookingModal(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-4 py-2 rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all shadow-lg"
          >
            <Ticket className="w-5 h-5" />
            حجز سريع
          </button>
          <button
            onClick={() => {
              setSelectedTripId(undefined);
              setShowBookingModal(true);
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-md"
          >
            <Ticket className="w-5 h-5" />
            حجز مع رحلة
          </button>
          {activeTab === 'buses' && (
            <button
              onClick={() => {
                setSelectedBus(null);
                setShowBusForm(true);
              }}
              className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors shadow-md"
            >
              <Plus className="w-5 h-5" />
              حافلة جديدة
            </button>
          )}
          {activeTab === 'trips' && (
            <button
              onClick={() => setShowTripForm(true)}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors shadow-md"
            >
              <Plus className="w-5 h-5" />
              رحلة جديدة
            </button>
          )}
        </div>
      </div>

      {/* Statistics Dashboard - Always visible */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <BusIcon className="w-8 h-8 opacity-80" />
              <span className="text-3xl font-bold">{stats.totalBuses}</span>
            </div>
            <p className="text-blue-100 text-sm font-medium">إجمالي الحافلات</p>
          </div>
          
          <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <Calendar className="w-8 h-8 opacity-80" />
              <span className="text-3xl font-bold">{stats.totalTrips}</span>
            </div>
            <p className="text-green-100 text-sm font-medium">إجمالي الرحلات</p>
            <p className="text-green-200 text-xs mt-1">{stats.todayTrips} رحلة اليوم</p>
          </div>
          
          <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <Users className="w-8 h-8 opacity-80" />
              <span className="text-3xl font-bold">{stats.bookedSeats}</span>
            </div>
            <p className="text-purple-100 text-sm font-medium">مقاعد محجوزة</p>
            <p className="text-purple-200 text-xs mt-1">{stats.availableSeats} متاح</p>
          </div>
          
          <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-6 rounded-xl shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <Activity className="w-8 h-8 opacity-80" />
              <span className="text-3xl font-bold">{stats.occupancyRate}%</span>
            </div>
            <p className="text-orange-100 text-sm font-medium">معدل الإشغال</p>
            <div className="mt-2 w-full bg-orange-400/30 rounded-full h-2">
              <div 
                className="bg-white h-2 rounded-full transition-all"
                style={{ width: `${stats.occupancyRate}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Tabs */}
        <div className="flex border-b bg-gray-50 overflow-x-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'dashboard'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            لوحة التحكم
          </button>
          <button
            onClick={() => setActiveTab('buses')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'buses'
                ? 'text-primary-600 border-b-2 border-primary-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <BusIcon className="w-5 h-5" />
            الحافلات ({busesData?.length || 0})
          </button>
          <button
            onClick={() => {
              setActiveTab('trips');
              // عند فتح تبويب جميع الرحلات، نعرض كل الرحلات بدون فلترة التاريخ
              setTripFilters({ ...tripFilters, showAllTrips: true });
            }}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'trips'
                ? 'text-green-600 border-b-2 border-green-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Calendar className="w-5 h-5" />
            جميع الرحلات ({allTripsData?.length || 0})
          </button>
          <button
            onClick={() => setActiveTab('trips-internal')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'trips-internal'
                ? 'text-green-600 border-b-2 border-green-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <BusIcon className="w-5 h-5" />
            رحلات داخلية ({allInternalTrips.length})
          </button>
          <button
            onClick={() => setActiveTab('trips-external')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'trips-external'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Building2 className="w-5 h-5" />
            رحلات خارجية ({allExternalTrips.length})
          </button>
          <button
            onClick={() => setActiveTab('customer-bookings')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'customer-bookings'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Users className="w-5 h-5" />
            حجوزات العملاء
          </button>
          <button
            onClick={() => setActiveTab('transport')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'transport'
                ? 'text-blue-600 border-b-2 border-blue-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Truck className="w-5 h-5" />
            إدارة النقل
          </button>
          <button
            onClick={() => setActiveTab('financials')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'financials'
                ? 'text-purple-600 border-b-2 border-purple-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <DollarSign className="w-5 h-5" />
            الإدارة المالية
          </button>
          <button
            onClick={() => setActiveTab('transfers')}
            className={`px-6 py-4 font-medium transition-colors whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'transfers'
                ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <ArrowRightLeft className="w-5 h-5" />
            التحويلات بين الإدارات
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'dashboard' && <DashboardTab stats={stats} tripsData={tripsData} />}
          {activeTab === 'transport' && <TransportManagement />}
          {activeTab === 'financials' && <BusFinancials />}
          {activeTab === 'buses' && (
            <BusesTab
              buses={filteredBuses}
              isLoading={busesLoading}
              search={search}
              setSearch={setSearch}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          )}
          {activeTab === 'trips' && (
            <TripsTab
              trips={filteredTrips}
              isLoading={tripsLoading}
              buses={busesData}
              filters={tripFilters}
              setFilters={setTripFilters}
              clearFilters={clearFilters}
              onViewDetails={(tripId: number) => {
                setSelectedTripForDetails(tripId);
                setShowTripDetails(true);
              }}
              onBookSeat={(tripId: number) => {
                setSelectedTripId(tripId);
                setShowBookingModal(true);
              }}
              title="جميع الرحلات"
              description={tripFilters.showAllTrips ? "جميع الرحلات (حتى الماضية) - استخدم الفلتر لتحديد ما تريد" : "الرحلات القادمة فقط - فعّل 'عرض كل الرحلات' لعرض الماضية أيضاً"}
            />
          )}
          {activeTab === 'trips-internal' && (
            <TripsTab
              trips={filteredInternalTrips}
              isLoading={tripsLoading}
              buses={busesData}
              filters={tripFilters}
              setFilters={setTripFilters}
              clearFilters={clearFilters}
              onViewDetails={(tripId: number) => {
                setSelectedTripForDetails(tripId);
                setShowTripDetails(true);
              }}
              onBookSeat={(tripId: number) => {
                setSelectedTripId(tripId);
                setShowBookingModal(true);
              }}
              title="الرحلات الداخلية - حافلاتنا وكراسينا وعملاؤنا"
              description="جميع الرحلات التي تستخدم حافلاتنا الخاصة، وجميع الحجوزات والكراسي تتبعنا"
            />
          )}
          {activeTab === 'trips-external' && (
            <TripsTab
              trips={filteredExternalTrips}
              isLoading={tripsLoading}
              buses={busesData}
              filters={tripFilters}
              setFilters={setTripFilters}
              clearFilters={clearFilters}
              onViewDetails={(tripId: number) => {
                setSelectedTripForDetails(tripId);
                setShowTripDetails(true);
              }}
              onBookSeat={(tripId: number) => {
                setSelectedTripId(tripId);
                setShowBookingModal(true);
              }}
              title="الرحلات الخارجية - حافلات شركات أخرى"
              description="جميع الرحلات التي تستخدم حافلات شركات خارجية، والحجوزات والكراسي تتبع الشركات الخارجية"
            />
          )}
          {activeTab === 'customer-bookings' && (
            <div className="text-center py-12">
              <p className="text-gray-600 mb-4">سيتم توجيهك إلى صفحة حجوزات العملاء</p>
              <a
                href="/customer-bus-bookings"
                className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Users className="w-5 h-5" />
                عرض حجوزات العملاء
              </a>
            </div>
          )}
          {activeTab === 'transfers' && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <DepartmentTransfersTabs department="buses" showOutgoing={true} />
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {showBusForm && (
        <BusForm
          busData={selectedBus}
          onClose={() => {
            setShowBusForm(false);
            setSelectedBus(null);
            queryClient.invalidateQueries({ queryKey: ['buses'] });
            queryClient.invalidateQueries({ queryKey: ['bus-stats'] });
          }}
        />
      )}

      {showTripForm && (
        <BusTripForm
          onClose={() => {
            setShowTripForm(false);
            queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
            queryClient.invalidateQueries({ queryKey: ['bus-stats'] });
          }}
        />
      )}

      {showBookingModal && (
        <BusBookingModal
          tripId={selectedTripId}
          onClose={() => {
            setShowBookingModal(false);
            setSelectedTripId(undefined);
            queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
            queryClient.invalidateQueries({ queryKey: ['bus-stats'] });
          }}
        />
      )}

      {showQuickBookingModal && (
        <QuickBusBookingModal
          onClose={() => {
            setShowQuickBookingModal(false);
            queryClient.invalidateQueries({ queryKey: ['bus-trips'] });
            queryClient.invalidateQueries({ queryKey: ['bus-stats'] });
          }}
        />
      )}

      {showPassengersList && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[90vh] overflow-auto">
            <TripPassengersList
              onClose={() => setShowPassengersList(false)}
            />
          </div>
        </div>
      )}

      {showTripDetails && selectedTripForDetails && (
        <TripDetails
          tripId={selectedTripForDetails}
          onClose={() => {
            setShowTripDetails(false);
            setSelectedTripForDetails(undefined);
          }}
        />
      )}
    </div>
  );
};

// Dashboard Tab Component
function DashboardTab({ stats, tripsData }: any) {
  const today = dayjs().format('YYYY-MM-DD');
  const next7Days = dayjs().add(7, 'days').format('YYYY-MM-DD');
  
  const upcomingTrips = tripsData?.filter((item: any) => {
    const tripDate = item.trip?.tripDate;
    return tripDate && dayjs(tripDate).isAfter(today) && dayjs(tripDate).isBefore(next7Days);
  }) || [];

  return (
    <div className="space-y-6">
      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-6 rounded-xl border border-blue-200">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-blue-500 rounded-lg">
              <Calendar className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-blue-700">{stats?.todayTrips || 0}</span>
          </div>
          <p className="text-blue-800 font-medium">رحلات اليوم</p>
          <p className="text-blue-600 text-sm mt-1">رحلات مجدولة لهذا اليوم</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 p-6 rounded-xl border border-green-200">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-green-500 rounded-lg">
              <Clock className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-green-700">{stats?.upcomingTrips || 0}</span>
          </div>
          <p className="text-green-800 font-medium">رحلات قادمة</p>
          <p className="text-green-600 text-sm mt-1">خلال الأيام السبعة القادمة</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-xl border border-purple-200">
          <div className="flex items-center justify-between mb-3">
            <div className="p-3 bg-purple-500 rounded-lg">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-purple-700">{stats?.occupancyRate || 0}%</span>
          </div>
          <p className="text-purple-800 font-medium">معدل الإشغال</p>
          <p className="text-purple-600 text-sm mt-1">نسبة المقاعد المحجوزة</p>
        </div>
      </div>

      {/* Upcoming Trips */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-blue-600" />
            الرحلات القادمة (7 أيام)
          </h3>
        </div>
        
        {upcomingTrips.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">لا توجد رحلات قادمة خلال الأيام السبعة القادمة</p>
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingTrips.slice(0, 5).map((item: any) => {
              const trip = item.trip;
              const bus = item.bus;
              
              return (
                <div
                  key={trip.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="p-2 bg-blue-100 rounded-lg">
                      <BusIcon className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-1">
                        <h4 className="font-bold text-gray-800">{bus?.name}</h4>
                        <span className="text-sm text-gray-500">({bus?.busCode})</span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {trip.routeFrom} → {trip.routeTo}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {trip.tripDate}
                        </span>
                        {trip.departureTime && (
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {trip.departureTime}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-center px-4 py-2 bg-white rounded-lg border border-gray-200">
                      <p className="text-xs text-gray-500">السعة</p>
                      <p className="font-bold text-blue-600">{bus?.capacity || 0}</p>
                    </div>
                  </div>
                </div>
              );
            })}
            {upcomingTrips.length > 5 && (
              <p className="text-center text-sm text-gray-500 mt-4">
                + {upcomingTrips.length - 5} رحلة إضافية
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// Buses Tab Component
function BusesTab({ buses, isLoading, search, setSearch, onEdit, onDelete }: any) {
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="بحث بالاسم أو الكود أو رقم اللوحة..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pr-10 px-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : buses?.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <BusIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600 font-medium">لا توجد حافلات</p>
          <p className="text-sm text-gray-500 mt-2">ابدأ بإضافة حافلة جديدة</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {buses?.map((bus: any) => (
            <div
              key={bus.id}
              className="bg-gradient-to-br from-white to-gray-50 p-6 rounded-xl shadow-md hover:shadow-lg transition-all border border-gray-200 hover:border-primary-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-primary-600 mb-1">
                    {bus.name}
                  </h3>
                  <p className="text-sm text-gray-500">{bus.busCode}</p>
                </div>
                <div className="bg-primary-100 p-2 rounded-lg">
                  <BusIcon className="w-6 h-6 text-primary-600" />
                </div>
              </div>

              <div className="space-y-2 mb-4">
                {bus.plateNo && (
                  <div className="flex items-center justify-between text-sm bg-gray-50 p-2 rounded">
                    <span className="text-gray-600">رقم اللوحة:</span>
                    <span className="font-bold">{bus.plateNo}</span>
                  </div>
                )}
                {bus.partnerName && (
                  <div className="flex items-center justify-between text-sm bg-blue-50 p-2 rounded">
                    <span className="text-blue-600 flex items-center gap-1">
                      <Building2 className="w-4 h-4" />
                      المالك:
                    </span>
                    <span className="font-bold text-blue-700">{bus.partnerName}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm bg-green-50 p-2 rounded">
                  <span className="text-gray-600">السعة:</span>
                  <span className="font-bold text-green-600">{bus.capacity} مقعد</span>
                </div>
                <div className="flex items-center justify-between text-sm bg-purple-50 p-2 rounded">
                  <span className="text-gray-600">سعر المقعد:</span>
                  <span className="font-bold text-primary-600">
                    {bus.defaultPricePerSeat} جنيه
                  </span>
                </div>
                {bus.notes && (
                  <div className="text-sm pt-2 border-t">
                    <p className="text-gray-600 mb-1">ملاحظات:</p>
                    <p className="text-gray-700 text-xs">{bus.notes}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t">
                <button
                  onClick={() => onEdit(bus)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors font-medium"
                >
                  <Edit className="w-4 h-4" />
                  تعديل
                </button>
                <button
                  onClick={() => onDelete(bus.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium"
                >
                  <Trash className="w-4 h-4" />
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Trip Card Component with Occupancy - بناء كامل ومتكامل
function TripCard({ trip, bus, partnerName, onViewDetails, onBookSeat }: any) {
  const { data: occupancyInfo } = useQuery({
    queryKey: ['trip-occupancy', trip.id],
    queryFn: async () => {
      try {
        const res = await api.get(`/buses/trips/${trip.id}/details`);
        return res.data.data;
      } catch {
        return null;
      }
    },
  });

  const occupancyRate = occupancyInfo?.occupancyRate || 0;
  const occupiedSeats = occupancyInfo?.occupiedSeats || 0;
  const today = dayjs().format('YYYY-MM-DD');
  const isPastTrip = trip.tripDate < today;
  const isInternalTrip = !bus?.ownerPartnerId;

  return (
    <div className={`bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border-r-4 ${
      isPastTrip
        ? 'border-yellow-500 bg-yellow-50/30'
        : isInternalTrip
        ? 'border-green-500 bg-green-50/20'
        : 'border-purple-500 bg-purple-50/20'
    }`}>
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div className="flex-1 min-w-[300px]">
          <div className="flex items-center gap-3 mb-3 flex-wrap">
            <div className={`p-2 rounded-lg ${
              isInternalTrip ? 'bg-green-100' : 'bg-purple-100'
            }`}>
              {isInternalTrip ? (
                <BusIcon className="w-6 h-6 text-green-600" />
              ) : (
                <Building2 className="w-6 h-6 text-purple-600" />
              )}
            </div>
            <div className="flex-1">
              <h3 className="text-xl font-bold text-gray-800">{bus?.name}</h3>
              <p className="text-sm text-gray-500">{bus?.busCode}</p>
            </div>
            {isInternalTrip ? (
              <span className="bg-green-100 text-green-700 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1">
                <BusIcon className="w-3 h-3" />
                رحلة داخلية - حافلاتنا
              </span>
            ) : partnerName ? (
              <span className="bg-purple-100 text-purple-700 text-xs px-3 py-1 rounded-full font-bold flex items-center gap-1">
                <Building2 className="w-3 h-3" />
                رحلة خارجية - {partnerName}
              </span>
            ) : null}
            {isPastTrip && (
              <span className="bg-yellow-100 text-yellow-700 text-xs px-3 py-1 rounded-full flex items-center gap-1">
                <Clock className="w-3 h-3" />
                رحلة قديمة
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 mb-3">
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-xs text-gray-500 mb-1">من</p>
              <p className="font-bold text-lg flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                {trip.routeFrom}
              </p>
            </div>
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-xs text-gray-500 mb-1">إلى</p>
              <p className="font-bold text-lg flex items-center gap-2">
                <MapPin className="w-4 h-4 text-green-600" />
                {trip.routeTo}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-sm flex-wrap">
            <div className="flex items-center gap-2 bg-blue-50 px-3 py-1 rounded-lg">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span className="font-medium">{trip.tripDate}</span>
            </div>
            {trip.departureTime && (
              <div className="flex items-center gap-2 bg-purple-50 px-3 py-1 rounded-lg">
                <Clock className="w-4 h-4 text-purple-600" />
                <span className="text-gray-600">الانطلاق:</span>
                <span className="font-bold">{trip.departureTime}</span>
              </div>
            )}
            {trip.arrivalTime && (
              <div className="flex items-center gap-2 bg-orange-50 px-3 py-1 rounded-lg">
                <Clock className="w-4 h-4 text-orange-600" />
                <span className="text-gray-600">الوصول:</span>
                <span className="font-bold">{trip.arrivalTime}</span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-center bg-gradient-to-br from-green-50 to-green-100 px-6 py-4 rounded-xl border border-green-200">
            <p className="text-xs text-gray-600 mb-1">الإشغال</p>
            <p className="text-2xl font-bold text-green-600">
              {occupiedSeats} / {bus?.capacity || 0}
            </p>
            <div className="mt-2 w-full bg-green-200 rounded-full h-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{ width: `${occupancyRate}%` }}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">{occupancyRate}%</p>
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => onViewDetails(trip.id)}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 shadow-md"
              title="عرض التفاصيل"
            >
              <Eye className="w-4 h-4" />
              التفاصيل
            </button>
            <button
              onClick={() => onBookSeat(trip.id)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-md"
            >
              <Ticket className="w-4 h-4" />
              حجز مقعد
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Trips Tab Component - بناء كامل ومتكامل ومتوسع
function TripsTab({ trips, isLoading, buses, filters, setFilters, clearFilters, onViewDetails, onBookSeat, title, description }: any) {
  const hasActiveFilters = filters.dateFrom || filters.dateTo || filters.routeFrom || filters.routeTo || filters.busId || filters.showAllTrips;
  const isInternalTab = title?.includes('داخلية');
  const isExternalTab = title?.includes('خارجية');

  return (
    <div className="space-y-4">
      {title && (
        <div className={`bg-gradient-to-r rounded-xl p-6 border-2 shadow-lg ${
          isInternalTab
            ? 'from-green-50 to-green-100 border-green-300'
            : isExternalTab
            ? 'from-purple-50 to-purple-100 border-purple-300'
            : 'from-blue-50 to-purple-50 border-blue-200'
        }`}>
          <h2 className={`text-2xl font-bold flex items-center gap-3 mb-2 ${
            isInternalTab ? 'text-green-800' : isExternalTab ? 'text-purple-800' : 'text-gray-800'
          }`}>
            {isInternalTab ? (
              <BusIcon className="w-7 h-7 text-green-600" />
            ) : isExternalTab ? (
              <Building2 className="w-7 h-7 text-purple-600" />
            ) : (
              <Calendar className="w-7 h-7 text-blue-600" />
            )}
            {title}
          </h2>
          {description && (
            <p className={`text-sm mt-2 font-medium ${
              isInternalTab ? 'text-green-700' : isExternalTab ? 'text-purple-700' : 'text-gray-600'
            }`}>
              {description}
            </p>
          )}
          <div className={`mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg font-bold ${
            isInternalTab
              ? 'bg-green-200 text-green-800'
              : isExternalTab
              ? 'bg-purple-200 text-purple-800'
              : 'bg-blue-200 text-blue-800'
          }`}>
            <span>عدد الرحلات:</span>
            <span className="text-lg">{trips?.length || 0}</span>
          </div>
        </div>
      )}
      {/* Search and Filters */}
      <div className="bg-gray-50 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilters({ ...filters, showFilters: !filters.showFilters })}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Filter className="w-4 h-4" />
              {filters.showFilters ? 'إخفاء' : 'إظهار'} الفلاتر
            </button>
            <label className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer">
              <input
                type="checkbox"
                checked={filters.showAllTrips || false}
                onChange={(e) => setFilters({ ...filters, showAllTrips: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-sm">إظهار جميع الرحلات</span>
            </label>
          </div>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-2 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
            >
              <X className="w-4 h-4" />
              مسح الفلاتر
            </button>
          )}
        </div>

        {filters.showFilters && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 bg-white p-4 rounded-lg border border-gray-200">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">من تاريخ</label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">إلى تاريخ</label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">من</label>
              <input
                type="text"
                placeholder="نقطة الانطلاق"
                value={filters.routeFrom}
                onChange={(e) => setFilters({ ...filters, routeFrom: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">إلى</label>
              <input
                type="text"
                placeholder="الوجهة"
                value={filters.routeTo}
                onChange={(e) => setFilters({ ...filters, routeTo: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">الحافلة</label>
              <select
                value={filters.busId}
                onChange={(e) => setFilters({ ...filters, busId: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="">جميع الحافلات</option>
                {buses?.map((bus: any) => (
                  <option key={bus.id} value={bus.id}>
                    {bus.name} ({bus.busCode})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Trips List */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
        </div>
      ) : trips?.length === 0 ? (
        <div className={`text-center py-12 rounded-xl border-2 border-dashed ${
          isInternalTab
            ? 'bg-green-50 border-green-300'
            : isExternalTab
            ? 'bg-purple-50 border-purple-300'
            : 'bg-gray-50 border-gray-300'
        }`}>
          <Calendar className={`w-16 h-16 mx-auto mb-4 ${
            isInternalTab ? 'text-green-300' : isExternalTab ? 'text-purple-300' : 'text-gray-300'
          }`} />
          <p className={`text-xl font-medium mb-2 ${
            isInternalTab ? 'text-green-700' : isExternalTab ? 'text-purple-700' : 'text-gray-600'
          }`}>
            لا توجد رحلات
          </p>
          <p className={`text-sm ${
            isInternalTab ? 'text-green-600' : isExternalTab ? 'text-purple-600' : 'text-gray-500'
          }`}>
            {isInternalTab
              ? 'لا توجد رحلات داخلية (حافلاتنا) - ابدأ بإضافة رحلة جديدة'
              : isExternalTab
              ? 'لا توجد رحلات خارجية (حافلات شركات أخرى)'
              : 'ابدأ بإضافة رحلة جديدة'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {trips?.map((item: any) => (
            <TripCard
              key={item.trip.id}
              trip={item.trip}
              bus={item.bus}
              partnerName={item.partnerName}
              onViewDetails={onViewDetails}
              onBookSeat={onBookSeat}
            />
          ))}
        </div>
      )}
    </div>
  );
}
