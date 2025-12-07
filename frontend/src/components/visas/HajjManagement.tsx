import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Home, Plus, Users, Clock, CheckCircle, Eye, Trash2 } from 'lucide-react';
import { VisaForm } from '../VisaForm';

export const HajjManagement = () => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedHajj, setSelectedHajj] = useState<any>(null);
  const queryClient = useQueryClient();
  
  const { data: hajjData, isLoading } = useQuery({
    queryKey: ['hajj-applications'],
    queryFn: async () => {
      const response = await api.get('/visas', { 
        params: { type: 'hajj' } 
      });
      return response.data.data || [];
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/visas/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hajj-applications'] });
      toast.success('تم حذف طلب الحج بنجاح');
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-6 rounded-xl border border-green-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-green-800 flex items-center gap-2">
              <Home className="w-6 h-6" />
              🕋 إدارة طلبات الحج
            </h2>
            <p className="text-green-600 mt-1">إدارة جميع طلبات الحج والمجموعات</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
            >
              <Plus className="w-5 h-5" />
              إضافة حاج جديد
            </button>
            <button
              onClick={() => setShowGroupModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-emerald-500 to-emerald-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
            >
              <Users className="w-5 h-5" />
              إنشاء مجموعة حج
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-md border border-green-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">إجمالي الحجاج</p>
              <p className="text-2xl font-bold text-green-600">{hajjData?.length || 0}</p>
            </div>
            <Users className="w-8 h-8 text-green-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-md border border-yellow-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">قيد المعالجة</p>
              <p className="text-2xl font-bold text-yellow-600">
                {hajjData?.filter((h: any) => h.visa?.status === 'processing').length || 0}
              </p>
            </div>
            <Clock className="w-8 h-8 text-yellow-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-md border border-blue-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">تمت الموافقة</p>
              <p className="text-2xl font-bold text-blue-600">
                {hajjData?.filter((h: any) => h.visa?.status === 'approved').length || 0}
              </p>
            </div>
            <CheckCircle className="w-8 h-8 text-blue-400" />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-md border border-purple-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">المجموعات</p>
              <p className="text-2xl font-bold text-purple-600">5</p>
            </div>
            <Users className="w-8 h-8 text-purple-400" />
          </div>
        </div>
      </div>

      {/* Hajj Table */}
      <div className="bg-white rounded-xl shadow-md overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
          </div>
        ) : hajjData?.length === 0 ? (
          <div className="p-12 text-center">
            <Home className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 text-lg">لا توجد طلبات حج حالياً</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-green-50 to-emerald-50 border-b-2 border-green-200">
                <tr>
                  <th className="px-4 py-4 text-right text-sm font-bold text-green-800">الحاج</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-green-800">رقم الجواز</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-green-800">المجموعة</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-green-800">تاريخ السفر</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-green-800">الحالة</th>
                  <th className="px-4 py-4 text-right text-sm font-bold text-green-800">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {hajjData?.map((hajj: any) => (
                  <tr key={hajj.visa?.id} className="hover:bg-green-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-gray-800">{hajj.customer?.name}</div>
                      <div className="text-xs text-gray-500">{hajj.customer?.phone1}</div>
                    </td>
                    <td className="px-4 py-3 text-sm font-mono">{hajj.visa?.passportNo}</td>
                    <td className="px-4 py-3 text-sm">مجموعة A</td>
                    <td className="px-4 py-3 text-sm">{hajj.visa?.issueDate || '-'}</td>
                    <td className="px-4 py-3">
                      <span className="px-3 py-1 rounded-lg text-xs font-medium bg-green-100 text-green-800 border border-green-300">
                        {hajj.visa?.status === 'approved' ? 'موافق عليه' : 'قيد المعالجة'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setSelectedHajj(hajj);
                            setShowDetailsModal(true);
                          }}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-all"
                          title="عرض التفاصيل"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (window.confirm('هل أنت متأكد من حذف هذا الطلب؟')) {
                              deleteMutation.mutate(hajj.visa?.id);
                            }
                          }}
                          className="p-1 text-red-600 hover:bg-red-50 rounded transition-all"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Form Modal */}
      {showAddForm && (
        <VisaForm 
          visaData={{ type: 'hajj' }}
          onClose={() => setShowAddForm(false)}
        />
      )}

      {/* Group Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4 text-green-800">
              <Users className="w-6 h-6 inline ml-2" />
              إنشاء مجموعة حج جديدة
            </h3>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">اسم المجموعة</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="مثل: مجموعة حج 1445" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">قائد المجموعة</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">عدد الحجاج</label>
                <input type="number" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" placeholder="50" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">تاريخ السفر</label>
                <input type="date" className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">ملاحظات</label>
                <textarea className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500" rows={3} />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowGroupModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.success('تم إنشاء المجموعة بنجاح');
                    setShowGroupModal(false);
                  }}
                  className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all"
                >
                  إنشاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedHajj && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6">
            <h3 className="text-xl font-bold mb-4 text-green-800">
              <Home className="w-6 h-6 inline ml-2" />
              تفاصيل طلب الحج
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="border-b pb-2">
                  <span className="text-gray-600 text-sm">اسم الحاج:</span>
                  <p className="font-bold">{selectedHajj?.customer?.name}</p>
                </div>
                <div className="border-b pb-2">
                  <span className="text-gray-600 text-sm">رقم الجواز:</span>
                  <p className="font-bold">{selectedHajj?.visa?.passportNo || '-'}</p>
                </div>
                <div className="border-b pb-2">
                  <span className="text-gray-600 text-sm">رقم الهاتف:</span>
                  <p className="font-bold">{selectedHajj?.customer?.phone1}</p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="border-b pb-2">
                  <span className="text-gray-600 text-sm">المجموعة:</span>
                  <p className="font-bold">مجموعة A</p>
                </div>
                <div className="border-b pb-2">
                  <span className="text-gray-600 text-sm">تاريخ السفر:</span>
                  <p className="font-bold">{selectedHajj?.visa?.issueDate || '-'}</p>
                </div>
                <div className="border-b pb-2">
                  <span className="text-gray-600 text-sm">الحالة:</span>
                  <p className="font-bold">
                    <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                      {selectedHajj?.visa?.status === 'approved' ? 'موافق عليه' : 'قيد المعالجة'}
                    </span>
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-all"
              >
                إغلاق
              </button>
              <button
                onClick={() => {
                  setShowDetailsModal(false);
                  setShowAddForm(true);
                }}
                className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all"
              >
                تعديل البيانات
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
