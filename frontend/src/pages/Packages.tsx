import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Plus, Search, Edit, Trash, Eye, Package as PackageIcon } from 'lucide-react';
import { PackageForm } from '@/components/PackageForm';

export const Packages = () => {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<any>(null);
  const [filterActive, setFilterActive] = useState('all');
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['packages', search, filterActive],
    queryFn: async () => {
      const params: any = {};
      if (filterActive !== 'all') {
        params.active = filterActive === 'active' ? 'true' : 'false';
      }
      const response = await api.get('/packages', { params });
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/packages/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['packages'] });
      toast.success('تم حذف الباكيدج بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف الباكيدج');
    },
  });

  const handleEdit = (pkg: any) => {
    setSelectedPackage(pkg);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا الباكيدج؟')) {
      deleteMutation.mutate(id);
    }
  };

  const filteredPackages = data?.data?.filter((item: any) => {
    if (!search) return true;
    const pkg = item.package;
    return (
      pkg.title.toLowerCase().includes(search.toLowerCase()) ||
      pkg.city.toLowerCase().includes(search.toLowerCase()) ||
      pkg.packageCode.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <PackageIcon className="w-8 h-8 text-primary-600" />
          <h1 className="text-3xl font-bold">الباكيدجات السياحية</h1>
        </div>
        <button
          onClick={() => {
            setSelectedPackage(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          باكيدج جديد
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث بالعنوان أو المدينة أو الكود..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterActive('all')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filterActive === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setFilterActive('active')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filterActive === 'active'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              نشط
            </button>
            <button
              onClick={() => setFilterActive('inactive')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filterActive === 'inactive'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              غير نشط
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          <p className="mt-4 text-gray-600">جاري التحميل...</p>
        </div>
      ) : filteredPackages?.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <PackageIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا توجد باكيدجات</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPackages?.map((item: any) => {
            const pkg = item.package;
            const hotel = item.hotel;

            return (
              <div
                key={pkg.id}
                className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border border-gray-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-primary-600 mb-1">
                      {pkg.title}
                    </h3>
                    <p className="text-sm text-gray-500">{pkg.packageCode}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      pkg.isActive
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {pkg.isActive ? 'نشط' : 'غير نشط'}
                  </span>
                </div>

                <div className="space-y-3 mb-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">المدينة:</span>
                    <span className="font-bold">{pkg.city}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">الفندق:</span>
                    <span className="font-medium">{hotel?.name || '-'}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">عدد الليالي:</span>
                    <span className="font-bold">{pkg.nights} ليلة</span>
                  </div>
                  <div className="flex items-center justify-between text-lg border-t pt-2">
                    <span className="text-gray-600">السعر:</span>
                    <span className="font-bold text-primary-600">
                      {pkg.basePricePerPerson} جنيه/فرد
                    </span>
                  </div>
                </div>

                {(pkg.includes || pkg.excludes) && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg text-sm space-y-2">
                    {pkg.includes && (
                      <div>
                        <p className="font-bold text-green-700 mb-1">يشمل:</p>
                        <p className="text-gray-700">{pkg.includes}</p>
                      </div>
                    )}
                    {pkg.excludes && (
                      <div>
                        <p className="font-bold text-red-700 mb-1">لا يشمل:</p>
                        <p className="text-gray-700">{pkg.excludes}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-3 border-t">
                  <button
                    onClick={() => handleEdit(item)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                  >
                    <Edit className="w-4 h-4" />
                    تعديل
                  </button>
                  <button
                    onClick={() => handleDelete(pkg.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                  >
                    <Trash className="w-4 h-4" />
                    حذف
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <PackageForm
          packageData={selectedPackage}
          onClose={() => {
            setShowForm(false);
            setSelectedPackage(null);
          }}
        />
      )}
    </div>
  );
};



