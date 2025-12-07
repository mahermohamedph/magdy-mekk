import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Plus, Search, Edit, Trash, Building2, Star, Hotel, ChevronDown, ChevronRight, MapPin, Phone, Mail, Globe, ArrowRightLeft } from 'lucide-react';
import { DepartmentTransfersTabs } from '@/components/DepartmentTransfersTabs';

/**
 * صفحة إدارة الفنادق الجديدة
 * نظام إدارة فنادق (شاري، مجار، إلخ) - اختياري
 */
export const HotelManagement = () => {
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [showHotelForm, setShowHotelForm] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const [selectedHotel, setSelectedHotel] = useState<any>(null);
  const [expandedCompanies, setExpandedCompanies] = useState<Set<number>>(new Set());
  const [activeTab, setActiveTab] = useState<'hotels' | 'transfers'>('hotels');
  const queryClient = useQueryClient();

  // Fetch management companies
  const { data: companiesData, isLoading: companiesLoading } = useQuery({
    queryKey: ['hotel-management-companies'],
    queryFn: async () => {
      const response = await api.get('/hotel-management/companies');
      return response.data.data || [];
    },
  });

  // Fetch hotels for a specific company
  const fetchHotelsForCompany = async (companyId: number) => {
    const response = await api.get(`/hotel-management/companies/${companyId}/hotels`);
    return response.data.data || [];
  };

  // Toggle company expansion
  const toggleCompany = (companyId: number) => {
    const newExpanded = new Set(expandedCompanies);
    if (newExpanded.has(companyId)) {
      newExpanded.delete(companyId);
    } else {
      newExpanded.add(companyId);
    }
    setExpandedCompanies(newExpanded);
  };

  // Delete company mutation
  const deleteCompanyMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/hotel-management/companies/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hotel-management-companies'] });
      toast.success('تم حذف شركة الإدارة بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف شركة الإدارة');
    },
  });

  // Delete hotel mutation
  const deleteHotelMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/hotel-management/hotels/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hotel-management-companies'] });
      toast.success('تم حذف الفندق بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف الفندق');
    },
  });

  const handleDeleteCompany = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف شركة الإدارة هذه؟ سيتم حذف جميع الفنادق المرتبطة بها.')) {
      deleteCompanyMutation.mutate(id);
    }
  };

  const handleDeleteHotel = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الفندق؟')) {
      deleteHotelMutation.mutate(id);
    }
  };

  // Filter companies
  const filteredCompanies = companiesData?.filter((company: any) => {
    if (search && !company.name.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (companyFilter && company.id !== parseInt(companyFilter)) {
      return false;
    }
    return true;
  }) || [];

  // Get unique cities from all hotels
  const allCities = new Set<string>();
  companiesData?.forEach((company: any) => {
    company.hotels?.forEach((hotel: any) => {
      if (hotel.city) allCities.add(hotel.city);
    });
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Building2 className="w-8 h-8 text-blue-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">إدارة الفنادق</h1>
            <p className="text-sm text-gray-500 mt-1">نظام إدارة فنادق (شاري، مجار، إلخ) - اختياري</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab(activeTab === 'hotels' ? 'transfers' : 'hotels')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'transfers'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {activeTab === 'hotels' ? 'التحويلات' : 'الفنادق'}
          </button>
          <button
            onClick={() => {
              setSelectedCompany(null);
              setShowCompanyForm(true);
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            شركة إدارة جديدة
          </button>
        </div>
      </div>

      {/* Main Content */}
      {activeTab === 'hotels' && (
        <>
      {/* Filters */}
      <div className="bg-white p-4 rounded-xl shadow-sm border">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث باسم الشركة أو الفندق..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">كل الشركات</option>
            {companiesData?.map((company: any) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="">كل المدن</option>
            {Array.from(allCities).map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Companies List */}
      {companiesLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : filteredCompanies.length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-sm border text-center">
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">لا توجد شركات إدارة فنادق</p>
          <p className="text-gray-400 text-sm mt-2">ابدأ بإضافة شركة إدارة جديدة</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCompanies.map((company: any) => {
            const isExpanded = expandedCompanies.has(company.id);
            // Get hotels from API response
            const hotels = company.hotels || [];
            const filteredHotels = cityFilter
              ? hotels.filter((h: any) => h.city === cityFilter)
              : hotels;

            return (
              <div key={company.id} className="bg-white rounded-xl shadow-sm border overflow-hidden">
                {/* Company Header */}
                <div
                  className="p-6 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => toggleCompany(company.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1">
                      {isExpanded ? (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronRight className="w-5 h-5 text-gray-400" />
                      )}
                      <Building2 className="w-8 h-8 text-blue-600" />
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900">{company.name}</h3>
                        <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                          {company.contactPerson && (
                            <span>📞 {company.contactPerson}</span>
                          )}
                          {company.phone && (
                            <span>☎️ {company.phone}</span>
                          )}
                          {company.email && (
                            <span>✉️ {company.email}</span>
                          )}
                          <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-bold">
                            {filteredHotels.length} فندق
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCompany(company);
                          setShowHotelForm(true);
                        }}
                        className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-bold flex items-center gap-1"
                      >
                        <Plus className="w-4 h-4" />
                        إضافة فندق
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCompany(company);
                          setShowCompanyForm(true);
                        }}
                        className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-bold"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCompany(company.id);
                        }}
                        className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-bold"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Hotels List (Expanded) */}
                {isExpanded && (
                  <div className="border-t bg-gray-50">
                    {filteredHotels.length === 0 ? (
                      <div className="p-8 text-center text-gray-500">
                        <Hotel className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                        <p>لا توجد فنادق</p>
                      </div>
                    ) : (
                      <div className="p-4 space-y-3">
                        {filteredHotels.map((hotel: any) => (
                          <div
                            key={hotel.id}
                            className="bg-white p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow"
                          >
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                  <Hotel className="w-5 h-5 text-orange-600" />
                                  <h4 className="text-lg font-bold text-gray-900">{hotel.name}</h4>
                                  {hotel.stars && (
                                    <div className="flex items-center gap-1">
                                      {Array.from({ length: hotel.stars }).map((_, i) => (
                                        <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                                  {hotel.city && (
                                    <div className="flex items-center gap-2">
                                      <MapPin className="w-4 h-4" />
                                      <span>{hotel.city}, {hotel.country || 'مصر'}</span>
                                    </div>
                                  )}
                                  {hotel.phone && (
                                    <div className="flex items-center gap-2">
                                      <Phone className="w-4 h-4" />
                                      <span>{hotel.phone}</span>
                                    </div>
                                  )}
                                  {hotel.email && (
                                    <div className="flex items-center gap-2">
                                      <Mail className="w-4 h-4" />
                                      <span>{hotel.email}</span>
                                    </div>
                                  )}
                                  {hotel.roomCount && (
                                    <div className="flex items-center gap-2">
                                      <Building2 className="w-4 h-4" />
                                      <span>{hotel.roomCount} غرفة</span>
                                    </div>
                                  )}
                                </div>
                                {hotel.address && (
                                  <p className="text-xs text-gray-500 mt-2">{hotel.address}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    setSelectedHotel(hotel);
                                    setSelectedCompany(company);
                                    setShowHotelForm(true);
                                  }}
                                  className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteHotel(hotel.id)}
                                  className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
                                >
                                  <Trash className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Company Form Modal */}
      {showCompanyForm && (
        <HotelManagementCompanyForm
          company={selectedCompany}
          onClose={() => {
            setShowCompanyForm(false);
            setSelectedCompany(null);
          }}
        />
      )}

      {/* Hotel Form Modal */}
      {showHotelForm && selectedCompany && (
        <ManagedHotelForm
          hotel={selectedHotel}
          companyId={selectedCompany.id}
          onClose={() => {
            setShowHotelForm(false);
            setSelectedHotel(null);
          }}
        />
      )}
        </>
      )}

      {/* Transfers Tab */}
      {activeTab === 'transfers' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <DepartmentTransfersTabs department="hotels" showOutgoing={false} />
        </div>
      )}
    </div>
  );
};

// Company Form Component
function HotelManagementCompanyForm({ company, onClose }: { company?: any; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: company?.name || '',
    type: company?.type || 'management',
    contactPerson: company?.contactPerson || '',
    phone: company?.phone || '',
    email: company?.email || '',
    address: company?.address || '',
    notes: company?.notes || '',
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (company) {
        return await api.put(`/hotel-management/companies/${company.id}`, data);
      } else {
        return await api.post('/hotel-management/companies', data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hotel-management-companies'] });
      toast.success(company ? 'تم تحديث الشركة بنجاح' : 'تم إضافة الشركة بنجاح');
      onClose();
    },
    onError: () => {
      toast.error('فشل الحفظ');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">
            {company ? 'تعديل شركة الإدارة' : 'إضافة شركة إدارة جديدة'}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">اسم الشركة *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
              placeholder="مثال: شاري، مجار"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">اسم المسؤول</label>
              <input
                type="text"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">العنوان</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={2}
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-bold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:opacity-50"
            >
              {mutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Hotel Form Component
function ManagedHotelForm({ hotel, companyId, onClose }: { hotel?: any; companyId: number; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: hotel?.name || '',
    city: hotel?.city || '',
    country: hotel?.country || 'مصر',
    stars: hotel?.stars || 3,
    address: hotel?.address || '',
    phone: hotel?.phone || '',
    email: hotel?.email || '',
    website: hotel?.website || '',
    roomCount: hotel?.roomCount || '',
    seaViewRooms: hotel?.seaViewRooms || 0,
    gardenViewRooms: hotel?.gardenViewRooms || 0,
    buyPricePerNight: hotel?.buyPricePerNight || '',
    sellPricePerNight: hotel?.sellPricePerNight || '',
    notes: hotel?.notes || '',
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (hotel) {
        return await api.put(`/hotel-management/hotels/${hotel.id}`, data);
      } else {
        return await api.post(`/hotel-management/companies/${companyId}/hotels`, data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hotel-management-companies'] });
      toast.success(hotel ? 'تم تحديث الفندق بنجاح' : 'تم إضافة الفندق بنجاح');
      onClose();
    },
    onError: () => {
      toast.error('فشل الحفظ');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">
            {hotel ? 'تعديل الفندق' : 'إضافة فندق جديد'}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">اسم الفندق *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">المدينة *</label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">الدولة</label>
              <input
                type="text"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">عدد النجوم</label>
              <select
                value={formData.stars}
                onChange={(e) => setFormData({ ...formData, stars: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value={1}>1 نجمة</option>
                <option value={2}>2 نجمتين</option>
                <option value={3}>3 نجوم</option>
                <option value={4}>4 نجوم</option>
                <option value={5}>5 نجوم</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">الموقع الإلكتروني</label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">العنوان</label>
            <textarea
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={2}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">إجمالي عدد الغرف *</label>
              <input
                type="number"
                value={formData.roomCount}
                onChange={(e) => setFormData({ ...formData, roomCount: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                min="1"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">عدد غرف Sea View</label>
              <input
                type="number"
                value={formData.seaViewRooms}
                onChange={(e) => setFormData({ ...formData, seaViewRooms: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">عدد غرف Garden View</label>
              <input
                type="number"
                value={formData.gardenViewRooms}
                onChange={(e) => setFormData({ ...formData, gardenViewRooms: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                min="0"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">سعر الشراء للغرفة/الليلة (ج.م)</label>
              <input
                type="number"
                value={formData.buyPricePerNight}
                onChange={(e) => setFormData({ ...formData, buyPricePerNight: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                min="0"
                placeholder="سعر الشراء من المورد"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">سعر البيع للغرفة/الليلة (ج.م)</label>
              <input
                type="number"
                value={formData.sellPricePerNight}
                onChange={(e) => setFormData({ ...formData, sellPricePerNight: e.target.value })}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                min="0"
                placeholder="سعر البيع للعميل"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-4 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-bold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-bold disabled:opacity-50"
            >
              {mutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

