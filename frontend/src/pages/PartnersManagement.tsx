import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  Building2,
  Bus,
  Users,
  Search,
  Plus,
  Edit,
  Trash,
  Phone,
  Mail,
  MapPin,
  X,
  FileText,
  DollarSign,
  Calendar,
  Filter,
  ChevronRight,
  Eye,
  ArrowRightLeft,
} from 'lucide-react';
import dayjs from 'dayjs';

export const PartnersManagement = () => {
  const [activeTab, setActiveTab] = useState<'transport' | 'general' | 'b2b'>('transport');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const queryClient = useQueryClient();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Building2 className="w-8 h-8 text-primary-600" />
            إدارة الشريكات
          </h1>
          <p className="text-gray-500 mt-1">إدارة جميع الشركاء والموردين والوكلاء</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('transport')}
              className={`flex-1 px-6 py-4 text-center font-bold transition-colors ${
                activeTab === 'transport'
                  ? 'bg-primary-600 text-white border-b-2 border-primary-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <Bus className="w-5 h-5" />
                شركاء النقل
              </div>
              <p className="text-xs mt-1 opacity-80">شركات النقل الخارجية مع كشوفات مالية</p>
            </button>
            <button
              onClick={() => setActiveTab('general')}
              className={`flex-1 px-6 py-4 text-center font-bold transition-colors ${
                activeTab === 'general'
                  ? 'bg-primary-600 text-white border-b-2 border-primary-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <Building2 className="w-5 h-5" />
                شركاء عامين
              </div>
              <p className="text-xs mt-1 opacity-80">موردين ووكلاء بدون كشوفات مالية</p>
            </button>
            <button
              onClick={() => setActiveTab('b2b')}
              className={`flex-1 px-6 py-4 text-center font-bold transition-colors ${
                activeTab === 'b2b'
                  ? 'bg-primary-600 text-white border-b-2 border-primary-600'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center justify-center gap-2">
                <Users className="w-5 h-5" />
                شركات B2B
              </div>
              <p className="text-xs mt-1 opacity-80">عملاء B2B (يشترون منا)</p>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'transport' && <TransportPartnersTab search={search} setSearch={setSearch} />}
          {activeTab === 'general' && <GeneralPartnersTab search={search} setSearch={setSearch} typeFilter={typeFilter} setTypeFilter={setTypeFilter} />}
          {activeTab === 'b2b' && <B2BCompaniesTab search={search} setSearch={setSearch} />}
        </div>
      </div>
    </div>
  );
};

// ==========================================
// TRANSPORT PARTNERS TAB (bus_partners)
// ==========================================
function TransportPartnersTab({ search, setSearch }: { search: string; setSearch: (s: string) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const [showStatement, setShowStatement] = useState(false);
  const [selectedPartnerId, setSelectedPartnerId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { data: partners, isLoading } = useQuery({
    queryKey: ['bus-partners'],
    queryFn: async () => {
      const res = await api.get('/bus-financials/partners');
      return res.data.data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/bus-financials/partners/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bus-partners'] });
      toast.success('تم حذف الشريك بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف الشريك');
    },
  });

  const filteredPartners = partners?.filter((partner: any) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      partner.name?.toLowerCase().includes(searchLower) ||
      partner.phone?.includes(search) ||
      partner.email?.toLowerCase().includes(searchLower) ||
      partner.contactPerson?.toLowerCase().includes(searchLower)
    );
  }) || [];

  const handleEdit = (partner: any) => {
    setSelectedPartner(partner);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الشريك؟')) {
      deleteMutation.mutate(id);
    }
  };

  const handleViewStatement = (partnerId: number) => {
    setSelectedPartnerId(partnerId);
    setShowStatement(true);
  };

  return (
    <div className="space-y-6">
      {/* Search and Add */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-2.5 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="بحث عن شريك نقل..."
            className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => {
            setSelectedPartner(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          إضافة شريك نقل
        </button>
      </div>

      {/* Partners Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري التحميل...</p>
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <Bus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا يوجد شركاء نقل</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((partner: any) => (
            <div
              key={partner.id}
              className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-gray-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-primary-600 mb-1">{partner.name}</h3>
                  <p className="text-sm text-gray-500">{partner.contactPerson || 'لا يوجد مسؤول'}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  partner.type === 'external' ? 'bg-purple-100 text-purple-800' :
                  partner.type === 'agent' ? 'bg-blue-100 text-blue-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {partner.type === 'external' ? 'خارجي' : partner.type === 'agent' ? 'وكيل' : 'مختلط'}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                {partner.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-700">{partner.phone}</span>
                  </div>
                )}
                {partner.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-700">{partner.email}</span>
                  </div>
                )}
                {partner.address && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-gray-400" />
                    <span className="text-gray-700">{partner.address}</span>
                  </div>
                )}
                
                {/* Financial Summary */}
                <div className="p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-600">الرصيد الحالي:</span>
                    <span className={`text-lg font-bold ${
                      partner.currentBalance > 0 ? 'text-green-600' :
                      partner.currentBalance < 0 ? 'text-red-600' :
                      'text-gray-600'
                    }`}>
                      {partner.currentBalance?.toLocaleString() || 0} ج.م
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-gray-600">
                    <span>دائن: {partner.totalCredit?.toLocaleString() || 0}</span>
                    <span>مدين: {partner.totalDebit?.toLocaleString() || 0}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t">
                <button
                  onClick={() => handleViewStatement(partner.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                  title="عرض كشف الحساب"
                >
                  <FileText className="w-4 h-4" />
                  كشف الحساب
                </button>
                <button
                  onClick={() => handleEdit(partner)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                  تعديل
                </button>
                <button
                  onClick={() => handleDelete(partner.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  <Trash className="w-4 h-4" />
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Transport Partner Form Modal */}
      {showForm && (
        <TransportPartnerFormModal
          partner={selectedPartner}
          onClose={() => {
            setShowForm(false);
            setSelectedPartner(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['bus-partners'] });
            setShowForm(false);
            setSelectedPartner(null);
          }}
        />
      )}

      {/* Statement Modal */}
      {showStatement && selectedPartnerId && (
        <PartnerStatementModal
          partnerId={selectedPartnerId}
          onClose={() => {
            setShowStatement(false);
            setSelectedPartnerId(null);
          }}
        />
      )}
    </div>
  );
}

// ==========================================
// GENERAL PARTNERS TAB (partners)
// ==========================================
function GeneralPartnersTab({ search, setSearch, typeFilter, setTypeFilter }: { search: string; setSearch: (s: string) => void; typeFilter: string; setTypeFilter: (s: string) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [selectedPartner, setSelectedPartner] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: partners, isLoading } = useQuery({
    queryKey: ['partners', typeFilter],
    queryFn: async () => {
      const params = typeFilter ? { type: typeFilter } : {};
      const response = await api.get('/partners', { params });
      return response.data.data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/partners/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['partners'] });
      toast.success('تم حذف الشريك بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف الشريك');
    },
  });

  const filteredPartners = partners?.filter((partner: any) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      partner.name?.toLowerCase().includes(searchLower) ||
      partner.partnerCode?.toLowerCase().includes(searchLower) ||
      partner.phones?.toLowerCase().includes(searchLower)
    );
  }) || [];

  const partnerTypes = [
    { value: 'Supplier', label: 'مورد', color: 'blue' },
    { value: 'Channel', label: 'قناة تسويق', color: 'green' },
    { value: 'Transport', label: 'نقل', color: 'purple' },
    { value: 'Hotel', label: 'فندق', color: 'orange' },
    { value: 'Airline', label: 'طيران', color: 'cyan' },
    { value: 'Agency', label: 'وكالة', color: 'pink' },
  ];

  const getTypeLabel = (type: string) => {
    return partnerTypes.find(t => t.value === type)?.label || type;
  };

  const getTypeColor = (type: string) => {
    const colors: any = {
      Supplier: 'bg-blue-100 text-blue-800',
      Channel: 'bg-green-100 text-green-800',
      Transport: 'bg-purple-100 text-purple-800',
      Hotel: 'bg-orange-100 text-orange-800',
      Airline: 'bg-cyan-100 text-cyan-800',
      Agency: 'bg-pink-100 text-pink-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const handleEdit = (partner: any) => {
    setSelectedPartner(partner);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الشريك؟')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-2.5 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="بحث بالاسم أو الكود..."
            className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-5 h-5 text-gray-500" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
          >
            <option value="">كل الأنواع</option>
            {partnerTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => {
            setSelectedPartner(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          شريك جديد
        </button>
      </div>

      {/* Partners Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">جاري التحميل...</p>
        </div>
      ) : filteredPartners.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا يوجد شركاء</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPartners.map((partner: any) => (
            <div
              key={partner.id}
              className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-gray-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-primary-600 mb-1">{partner.name}</h3>
                  <p className="text-sm text-gray-500">{partner.partnerCode}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeColor(partner.type)}`}>
                  {getTypeLabel(partner.type)}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                {partner.phones && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">الهاتف:</span>
                    <span className="font-medium">{partner.phones}</span>
                  </div>
                )}
                <div className="p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg">
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600 font-medium">نوع العمولة:</span>
                    <span className="font-bold">
                      {partner.commissionType === 'percent' ? 'نسبة مئوية' : 'قيمة ثابتة'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 text-sm">قيمة العمولة:</span>
                    <span className="text-lg font-bold text-green-600">
                      {partner.commissionValue}
                      {partner.commissionType === 'percent' ? '%' : ' جنيه'}
                    </span>
                  </div>
                </div>
                {partner.notes && (
                  <div className="text-sm pt-2 border-t">
                    <p className="text-gray-600 mb-1">ملاحظات:</p>
                    <p className="text-gray-700">{partner.notes}</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t">
                <button
                  onClick={() => handleEdit(partner)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                  تعديل
                </button>
                <button
                  onClick={() => handleDelete(partner.id)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  <Trash className="w-4 h-4" />
                  حذف
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* General Partner Form Modal */}
      {showForm && (
        <GeneralPartnerFormModal
          partner={selectedPartner}
          onClose={() => {
            setShowForm(false);
            setSelectedPartner(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['partners'] });
            setShowForm(false);
            setSelectedPartner(null);
          }}
        />
      )}
    </div>
  );
}

// ==========================================
// B2B COMPANIES TAB (companies)
// ==========================================
function B2BCompaniesTab({ search, setSearch }: { search: string; setSearch: (s: string) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies', search],
    queryFn: async () => {
      const response = await api.get('/companies');
      return response.data.data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/companies/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      toast.success('تم حذف الشركة بنجاح');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل حذف الشركة');
    },
  });

  const filteredCompanies = companies?.filter((company: any) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      company.name?.toLowerCase().includes(searchLower) ||
      company.phone?.includes(search) ||
      company.email?.toLowerCase().includes(searchLower) ||
      company.ownerName?.toLowerCase().includes(searchLower)
    );
  }) || [];

  const handleEdit = (company: any) => {
    setSelectedCompany(company);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذه الشركة؟')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Add */}
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-2.5 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="بحث عن شركة B2B..."
            className="w-full pr-10 pl-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button
          onClick={() => {
            setSelectedCompany(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          إضافة شركة B2B
        </button>
      </div>

      {/* Companies Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">اسم الشركة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">صاحب الشركة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">المندوب</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الهاتف</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">البريد</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الموقع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">إجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
                  </td>
                </tr>
              ) : filteredCompanies.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    {search ? 'لا توجد شركات مطابقة للبحث' : 'لا توجد شركات'}
                  </td>
                </tr>
              ) : (
                filteredCompanies.map((company: any) => (
                  <tr key={company.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-5 h-5 text-primary-600" />
                        <span className="font-medium text-gray-900">{company.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full font-bold ${
                        company.type === 'agent' ? 'bg-blue-100 text-blue-800' :
                        company.type === 'supplier' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {company.type === 'agent' ? 'وكيل' :
                         company.type === 'supplier' ? 'مورد' :
                         company.type || 'أخرى'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {company.ownerName || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {company.salesRepName || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {company.phone ? (
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <Phone className="w-4 h-4 text-gray-400" />
                          {company.phone}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {company.email ? (
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <Mail className="w-4 h-4 text-gray-400" />
                          {company.email}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {company.location ? (
                        <div className="flex items-center gap-1 text-sm text-gray-700">
                          <MapPin className="w-4 h-4 text-gray-400" />
                          {company.location}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEdit(company)}
                          className="text-blue-600 hover:text-blue-800 p-1"
                          title="تعديل"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(company.id)}
                          className="text-red-600 hover:text-red-800 p-1"
                          title="حذف"
                        >
                          <Trash className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* B2B Company Form Modal */}
      {showForm && (
        <B2BCompanyFormModal
          company={selectedCompany}
          onClose={() => {
            setShowForm(false);
            setSelectedCompany(null);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['companies'] });
            setShowForm(false);
            setSelectedCompany(null);
          }}
        />
      )}
    </div>
  );
}

// ==========================================
// MODALS
// ==========================================

// Transport Partner Form Modal
function TransportPartnerFormModal({ partner, onClose, onSuccess }: { partner?: any; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    name: partner?.name || '',
    contactPerson: partner?.contactPerson || '',
    phone: partner?.phone || '',
    email: partner?.email || '',
    address: partner?.address || '',
    type: partner?.type || 'external',
    notes: partner?.notes || '',
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (partner?.id) {
        return await api.put(`/bus-financials/partners/${partner.id}`, data);
      }
      return await api.post('/bus-financials/partners', data);
    },
    onSuccess: () => {
      toast.success(partner?.id ? 'تم تحديث الشريك بنجاح' : 'تم إضافة الشريك بنجاح');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الحفظ');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl flex justify-between items-center">
          <h3 className="text-xl font-bold">{partner?.id ? 'تعديل شريك نقل' : 'إضافة شريك نقل جديد'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">اسم الشركة *</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">نوع الشركة *</label>
              <select
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="external">خارجي (يمتلك باصات)</option>
                <option value="agent">وكيل (يحجز معنا)</option>
                <option value="both">مختلط</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الشخص المسؤول</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.contactPerson}
                onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الهاتف</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">العنوان</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">ملاحظات</label>
            <textarea
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'جاري الحفظ...' : partner?.id ? 'تحديث' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// General Partner Form Modal
function GeneralPartnerFormModal({ partner, onClose, onSuccess }: { partner?: any; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    type: partner?.type || 'Supplier',
    name: partner?.name || '',
    phones: partner?.phones || '',
    commissionType: (partner?.commissionType || 'percent') as 'percent' | 'fixed',
    commissionValue: partner?.commissionValue || 0,
    notes: partner?.notes || '',
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (partner?.id) {
        return await api.put(`/partners/${partner.id}`, data);
      }
      return await api.post('/partners', data);
    },
    onSuccess: () => {
      toast.success(partner?.id ? 'تم تحديث الشريك بنجاح' : 'تم إضافة الشريك بنجاح');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الحفظ');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl flex justify-between items-center">
          <h3 className="text-xl font-bold">{partner?.id ? 'تعديل شريك' : 'إضافة شريك جديد'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">نوع الشريك *</label>
              <select
                required
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="Supplier">مورد</option>
                <option value="Channel">قناة تسويق</option>
                <option value="Transport">نقل</option>
                <option value="Hotel">فندق</option>
                <option value="Airline">طيران</option>
                <option value="Agency">وكالة</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">اسم الشريك *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">أرقام الهاتف</label>
              <input
                type="text"
                value={formData.phones}
                onChange={(e) => setFormData({ ...formData, phones: e.target.value })}
                placeholder="0123456789, 0198765432"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">نوع العمولة *</label>
              <select
                required
                value={formData.commissionType}
                onChange={(e) => setFormData({ ...formData, commissionType: e.target.value as any })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              >
                <option value="percent">نسبة مئوية (%)</option>
                <option value="fixed">قيمة ثابتة (جنيه)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">قيمة العمولة *</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.commissionValue}
                onChange={(e) => setFormData({ ...formData, commissionValue: Number(e.target.value) })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.commissionType === 'percent' ? 'النسبة المئوية (%)' : 'المبلغ بالجنيه'}
              </p>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">ملاحظات</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// B2B Company Form Modal
function B2BCompanyFormModal({ company, onClose, onSuccess }: { company?: any; onClose: () => void; onSuccess: () => void }) {
  const [formData, setFormData] = useState({
    name: company?.name || '',
    type: company?.type || 'agent',
    ownerName: company?.ownerName || '',
    salesRepName: company?.salesRepName || '',
    phone: company?.phone || '',
    email: company?.email || '',
    address: company?.address || '',
    location: company?.location || '',
    notes: company?.notes || '',
  });

  const mutation = useMutation({
    mutationFn: async (data: any) => {
      if (company?.id) {
        return await api.put(`/companies/${company.id}`, data);
      }
      return await api.post('/companies', data);
    },
    onSuccess: () => {
      toast.success(company?.id ? 'تم تحديث الشركة بنجاح' : 'تم إضافة الشركة بنجاح');
      onSuccess();
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.error || 'فشل الحفظ');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl flex justify-between items-center">
          <h3 className="text-xl font-bold">{company?.id ? 'تعديل شركة B2B' : 'إضافة شركة B2B جديدة'}</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">اسم الشركة *</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">نوع الشركة *</label>
              <select
                required
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              >
                <option value="agent">وكيل</option>
                <option value="supplier">مورد</option>
                <option value="partner">شريك</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">صاحب الشركة</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">المندوب</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.salesRepName}
                onChange={(e) => setFormData({ ...formData, salesRepName: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الهاتف</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">العنوان</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">الموقع</label>
              <input
                type="text"
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">ملاحظات</label>
            <textarea
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              {mutation.isPending ? 'جاري الحفظ...' : company?.id ? 'تحديث' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Partner Statement Modal
function PartnerStatementModal({ partnerId, onClose }: { partnerId: number; onClose: () => void }) {
  const [dateRange, setDateRange] = useState({
    startDate: dayjs().startOf('month').format('YYYY-MM-DD'),
    endDate: dayjs().endOf('month').format('YYYY-MM-DD'),
  });

  const { data: statement, isLoading } = useQuery({
    queryKey: ['bus-partner-statement', partnerId, dateRange.startDate, dateRange.endDate],
    queryFn: async () => {
      const res = await api.get(`/bus-financials/partners/${partnerId}/statement`, {
        params: {
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        },
      });
      return res.data.data;
    },
  });

  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: async (txId: number) => {
      return api.delete(`/bus-financials/partners/${partnerId}/transactions/${txId}`);
    },
    onSuccess: () => {
      toast.success('تم حذف المعاملة بنجاح');
      queryClient.invalidateQueries({ queryKey: ['bus-partner-statement'] });
      queryClient.invalidateQueries({ queryKey: ['bus-partners'] });
    },
    onError: () => toast.error('فشل حذف المعاملة'),
  });

  const handleDelete = (txId: number) => {
    const password = window.prompt('أدخل كلمة المرور لحذف المعاملة:');
    if (password === '100200') {
      if (window.confirm('هل أنت متأكد من حذف هذه المعاملة؟ سيتم إعادة حساب الرصيد.')) {
        deleteMutation.mutate(txId);
      }
    } else if (password !== null) {
      toast.error('كلمة المرور غير صحيحة');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-y-auto">
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 text-white p-6 rounded-t-2xl flex justify-between items-center sticky top-0 z-10">
          <div>
            <h3 className="text-xl font-bold">كشف حساب: {statement?.partner?.name || 'جاري التحميل...'}</h3>
            <p className="text-sm opacity-90 mt-1">
              الرصيد الحالي:{' '}
              <span dir="ltr" className="font-bold">
                {statement?.partner?.currentBalance?.toLocaleString() || 0} ج.م
              </span>
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">من تاريخ</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">إلى تاريخ</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>
          </div>

          {/* Transactions Table */}
          {isLoading ? (
            <div className="text-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-2 text-gray-500">جاري تحميل البيانات...</p>
            </div>
          ) : statement?.transactions?.length === 0 ? (
            <div className="text-center p-8 text-gray-500">
              <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p>لا توجد معاملات في هذا التاريخ</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">التاريخ</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">البيان</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">تفاصيل الحجز</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">بواسطة</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">مدين (لنا)</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">دائن (علينا)</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">النوع</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {statement?.transactions?.map((tx: any) => (
                    <tr key={tx.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {dayjs(tx.transactionDate).format('DD/MM/YYYY HH:mm')}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">{tx.description || '-'}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {tx.customerName ? (
                          <div className="flex flex-col">
                            <span className="font-bold">{tx.customerName}</span>
                            <span className="text-xs text-gray-500">{tx.tripInfo}</span>
                            {tx.seatNumber && <span className="text-xs text-blue-600">مقعد: {tx.seatNumber}</span>}
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{tx.employeeName || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-600">
                        {tx.debit > 0 ? tx.debit.toLocaleString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-green-600">
                        {tx.credit > 0 ? tx.credit.toLocaleString() : '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            tx.transactionType.includes('payment')
                              ? 'bg-blue-100 text-blue-800'
                              : tx.transactionType.includes('booking')
                              ? 'bg-purple-100 text-purple-800'
                              : 'bg-gray-100 text-gray-800'
                          }`}
                        >
                          {tx.transactionType === 'payment_out'
                            ? 'دفع لهم'
                            : tx.transactionType === 'payment_in'
                            ? 'قبض منهم'
                            : tx.transactionType === 'booking_out'
                            ? 'حجز لديهم'
                            : tx.transactionType === 'booking_in'
                            ? 'حجز لدينا'
                            : 'تسوية'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="text-red-500 hover:text-red-700 p-1 rounded-full hover:bg-red-50 transition-colors"
                          title="حذف المعاملة"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

