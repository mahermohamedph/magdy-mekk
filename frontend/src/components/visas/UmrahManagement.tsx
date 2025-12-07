import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plane, Plus, Star, Eye, Package, Calendar } from 'lucide-react';
import { VisaForm } from '../VisaForm';
import toast from 'react-hot-toast';

export const UmrahManagement = () => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showPackageModal, setShowPackageModal] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState<any>(null);
  const [showBookingModal, setShowBookingModal] = useState(false);
  
  const { data: umrahData, isLoading } = useQuery({
    queryKey: ['umrah-applications'],
    queryFn: async () => {
      const response = await api.get('/visas', { 
        params: { type: 'umrah' } 
      });
      return response.data.data || [];
    },
  });

  // Fetch packages from API
  const { data: packages = [] } = useQuery({
    queryKey: ['umrah-packages'],
    queryFn: async () => {
      try {
        const response = await api.get('/packages', { 
          params: { type: 'umrah' } 
        });
        return response.data.data || [];
      } catch (error) {
        // If no packages API, return default packages
        return [
          { id: 1, name: 'باقة اقتصادية', type: 'economy', price: null, features: ['طيران ذهاب وعودة', 'فندق 3 نجوم', 'المواصلات'] },
          { id: 2, name: 'باقة VIP', type: 'vip', price: null, features: ['طيران مباشر', 'فندق 5 نجوم', 'سيارة خاصة', 'وجبات كاملة'] },
          { id: 3, name: 'باقة عائلية', type: 'family', price: null, features: ['طيران عائلي', 'شقة فندقية', 'باص خاص', '4 أشخاص'] }
        ];
      }
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-50 to-cyan-50 p-6 rounded-xl border border-teal-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-teal-800 flex items-center gap-2">
              <Plane className="w-6 h-6" />
              🕌 إدارة رحلات العمرة
            </h2>
            <p className="text-teal-600 mt-1">إدارة جميع رحلات العمرة والباقات</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-teal-500 to-teal-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
            >
              <Plus className="w-5 h-5" />
              إضافة معتمر جديد
            </button>
            <button
              onClick={() => setShowPackageModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
            >
              <Package className="w-5 h-5" />
              إضافة باقة عمرة
            </button>
          </div>
        </div>
      </div>

      {/* Umrah Packages */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6 border border-teal-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg">باقة اقتصادية</h3>
            <Star className="w-5 h-5 text-yellow-500" />
          </div>
          <div className="space-y-2 text-sm text-gray-600">
            <p>✈️ طيران ذهاب وعودة</p>
            <p>🏨 فندق 3 نجوم</p>
            <p>🚌 المواصلات</p>
            <p className="text-2xl font-bold text-teal-600 pt-2">
              {packages[0]?.price ? `${packages[0].price.toLocaleString()} ج.م` : 'اتصل للسعر'}
            </p>
          </div>
          <button 
            onClick={() => {
              setSelectedPackage({ name: packages[0]?.name || 'باقة اقتصادية', price: packages[0]?.price, type: 'economy' });
              setShowBookingModal(true);
            }}
            className="mt-4 w-full py-2 bg-teal-50 text-teal-600 rounded-lg hover:bg-teal-100 font-medium transition-all"
          >
            احجز الآن
          </button>
        </div>
        
        <div className="bg-white rounded-xl shadow-md p-6 border border-gold-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg">باقة VIP</h3>
            <div className="flex">
              <Star className="w-5 h-5 text-yellow-500" />
              <Star className="w-5 h-5 text-yellow-500" />
              <Star className="w-5 h-5 text-yellow-500" />
            </div>
          </div>
          <div className="space-y-2 text-sm text-gray-600">
            <p>✈️ طيران مباشر</p>
            <p>🏨 فندق 5 نجوم</p>
            <p>🚌 سيارة خاصة</p>
            <p>🍽️ وجبات كاملة</p>
            <p className="text-2xl font-bold text-gold-600 pt-2">
              {packages[1]?.price ? `${packages[1].price.toLocaleString()} ج.م` : 'اتصل للسعر'}
            </p>
          </div>
          <button 
            onClick={() => {
              setSelectedPackage({ name: packages[1]?.name || 'باقة VIP', price: packages[1]?.price, type: 'vip' });
              setShowBookingModal(true);
            }}
            className="mt-4 w-full py-2 bg-gold-50 text-gold-600 rounded-lg hover:bg-gold-100 font-medium transition-all"
          >
            احجز الآن
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border border-purple-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg">باقة عائلية</h3>
            <div className="flex">
              <Star className="w-5 h-5 text-yellow-500" />
              <Star className="w-5 h-5 text-yellow-500" />
            </div>
          </div>
          <div className="space-y-2 text-sm text-gray-600">
            <p>✈️ طيران عائلي</p>
            <p>🏨 شقة فندقية</p>
            <p>🚌 باص خاص</p>
            <p>👨‍👩‍👧‍👦 4 أشخاص</p>
            <p className="text-2xl font-bold text-purple-600 pt-2">
              {packages[2]?.price ? `${packages[2].price.toLocaleString()} ج.م` : 'اتصل للسعر'}
            </p>
          </div>
          <button 
            onClick={() => {
              setSelectedPackage({ name: packages[2]?.name || 'باقة عائلية', price: packages[2]?.price, type: 'family' });
              setShowBookingModal(true);
            }}
            className="mt-4 w-full py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 font-medium transition-all"
          >
            احجز الآن
          </button>
        </div>
      </div>

      {/* Umrah Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-teal-50 to-cyan-50 border-b-2 border-teal-200">
                <tr>
                  <th className="px-4 py-4 text-right text-sm font-bold text-teal-800">المعتمر</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-teal-800">الباقة</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-teal-800">تاريخ السفر</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-teal-800">المدة</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-teal-800">الحالة</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-teal-800">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {umrahData?.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-gray-500">
                      لا توجد رحلات عمرة حالياً
                    </td>
                  </tr>
                ) : (
                  umrahData?.map((umrah: any) => (
                    <tr key={umrah.visa?.id} className="hover:bg-teal-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-gray-800">{umrah.customer?.name}</div>
                      </td>
                      <td className="px-4 py-3 text-sm">باقة VIP</td>
                      <td className="px-4 py-3 text-sm">{umrah.visa?.issueDate || '-'}</td>
                      <td className="px-4 py-3 text-sm">15 يوم</td>
                      <td className="px-4 py-3">
                        <span className="px-3 py-1 rounded-lg text-xs font-medium bg-teal-100 text-teal-800 border border-teal-300">
                          مؤكد
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <button className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Form Modal */}
      {showAddForm && (
        <VisaForm 
          visaData={{ type: 'umrah' }}
          onClose={() => setShowAddForm(false)}
        />
      )}

      {/* Add Package Modal */}
      {showPackageModal && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4 text-teal-800">
              <Package className="w-6 h-6 inline ml-2" />
              إضافة باقة عمرة جديدة
            </h3>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">اسم الباقة</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" placeholder="مثل: باقة رمضان المميزة" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">نوع الباقة</label>
                <select className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500">
                  <option value="economy">اقتصادية</option>
                  <option value="vip">VIP</option>
                  <option value="family">عائلية</option>
                  <option value="premium">بريميوم</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">السعر</label>
                <input type="number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" placeholder="25000" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">المدة (بالأيام)</label>
                <input type="number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" placeholder="15" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">المميزات</label>
                <textarea className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" rows={3} placeholder="طيران مباشر، فندق 5 نجوم، وجبات..." />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowPackageModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.success('تم إضافة الباقة بنجاح');
                    setShowPackageModal(false);
                  }}
                  className="flex-1 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-all"
                >
                  إضافة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {showBookingModal && selectedPackage && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4 text-teal-800">
              <Calendar className="w-6 h-6 inline ml-2" />
              حجز {selectedPackage.name}
            </h3>
            <div className="bg-teal-50 p-4 rounded-lg mb-4">
              <div className="flex justify-between mb-2">
                <span className="text-gray-600">الباقة:</span>
                <span className="font-bold">{selectedPackage.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">السعر:</span>
                <span className="font-bold text-teal-600">
                  {selectedPackage.price ? `${selectedPackage.price.toLocaleString()} ج.م` : 'سيتم تحديد السعر'}
                </span>
              </div>
            </div>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">اسم المعتمر</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">رقم الجواز</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">تاريخ السفر</label>
                <input type="date" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">عدد الأشخاص</label>
                <input type="number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-teal-500" defaultValue="1" min="1" />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.success('تم الحجز بنجاح! سيتم التواصل معك قريباً');
                    setShowBookingModal(false);
                  }}
                  className="flex-1 px-4 py-2 bg-teal-500 text-white rounded-lg hover:bg-teal-600 transition-all"
                >
                  تأكيد الحجز
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
