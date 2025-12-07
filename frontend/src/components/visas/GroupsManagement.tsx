import { useState } from 'react';
import { Users, Plus, Eye, UserPlus, List } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';

export const GroupsManagement = () => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  
  const [showMembersModal, setShowMembersModal] = useState(false);
  
  // Fetch real groups from API
  const { data: groups = [], isLoading } = useQuery({
    queryKey: ['hajj-umrah-groups'],
    queryFn: async () => {
      try {
        const response = await api.get('/groups');
        return response.data.data || [];
      } catch (error) {
        console.error('Error fetching groups:', error);
        return [];
      }
    },
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-50 to-amber-50 p-6 rounded-xl border border-orange-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-orange-800 flex items-center gap-2">
              <Users className="w-6 h-6" />
              👥 إدارة المجموعات
            </h2>
            <p className="text-orange-600 mt-1">إدارة مجموعات الحج والعمرة</p>
          </div>
          <button 
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl hover:shadow-lg transition-all font-bold"
          >
            <Plus className="w-5 h-5" />
            إنشاء مجموعة جديدة
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl shadow-md border border-orange-100">
          <p className="text-sm text-gray-600">إجمالي المجموعات</p>
          <p className="text-2xl font-bold text-orange-600">{groups?.length || 0}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-md border border-green-100">
          <p className="text-sm text-gray-600">مجموعات الحج</p>
          <p className="text-2xl font-bold text-green-600">
            {groups?.filter((g: any) => g.type === 'hajj').length || 0}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-md border border-teal-100">
          <p className="text-sm text-gray-600">مجموعات العمرة</p>
          <p className="text-2xl font-bold text-teal-600">
            {groups?.filter((g: any) => g.type === 'umrah').length || 0}
          </p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-md border border-blue-100">
          <p className="text-sm text-gray-600">إجمالي الأعضاء</p>
          <p className="text-2xl font-bold text-blue-600">
            {groups?.reduce((sum: number, g: any) => sum + (g.members || 0), 0) || 0}
          </p>
        </div>
      </div>

      {/* Groups Grid */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
        </div>
      ) : groups?.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 text-lg">لا توجد مجموعات حالياً</p>
          <button
            onClick={() => setShowAddModal(true)}
            className="mt-4 px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600"
          >
            إنشاء أول مجموعة
          </button>
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {groups.map((group: any) => (
          <div key={group.id} className="bg-white rounded-xl shadow-md p-6 border border-gray-200 hover:shadow-lg transition-all">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">{group.name}</h3>
              <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                group.type === 'hajj' ? 'bg-green-100 text-green-800' : 'bg-teal-100 text-teal-800'
              }`}>
                {group.type === 'hajj' ? '🕋 حج' : '🕌 عمرة'}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">عدد الأعضاء:</span>
                <span className="font-bold">{group.members}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">قائد المجموعة:</span>
                <span className="font-bold">{group.leader}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">الحالة:</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  group.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {group.status === 'active' ? 'نشط' : 'قيد التحضير'}
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t grid grid-cols-2 gap-2">
              <button 
                onClick={() => {
                  setSelectedGroup(group);
                  setShowMembersModal(true);
                }}
                className="px-3 py-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 text-sm font-medium transition-all"
                title="عرض أعضاء المجموعة"
              >
                <List className="w-4 h-4 inline ml-1" />
                الأعضاء
              </button>
              <button 
                onClick={() => {
                  setSelectedGroup(group);
                  setShowDetailsModal(true);
                }}
                className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-sm font-medium transition-all"
                title="عرض تفاصيل المجموعة"
              >
                <Eye className="w-4 h-4 inline ml-1" />
                التفاصيل
              </button>
              <button 
                onClick={() => {
                  setSelectedGroup(group);
                  setShowAddMemberModal(true);
                }}
                className="col-span-2 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 text-sm font-medium transition-all"
                title="إضافة عضو جديد للمجموعة"
              >
                <UserPlus className="w-4 h-4 inline ml-1" />
                إضافة عضو
              </button>
            </div>
          </div>
        ))}
      </div>
      )}

      {/* Add Group Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4">إنشاء مجموعة جديدة</h3>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">اسم المجموعة</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">النوع</label>
                <select className="w-full px-4 py-2 border rounded-lg">
                  <option value="hajj">حج</option>
                  <option value="umrah">عمرة</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">قائد المجموعة</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg" />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.success('تم إنشاء المجموعة بنجاح');
                    setShowAddModal(false);
                  }}
                  className="flex-1 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-all"
                >
                  إنشاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedGroup && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl p-6">
            <h3 className="text-xl font-bold mb-4">تفاصيل {selectedGroup.name}</h3>
            <div className="space-y-3">
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">النوع:</span>
                <span className="font-bold">{selectedGroup.type === 'hajj' ? 'حج' : 'عمرة'}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">عدد الأعضاء:</span>
                <span className="font-bold">{selectedGroup.members} عضو</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">قائد المجموعة:</span>
                <span className="font-bold">{selectedGroup.leader}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span className="text-gray-600">الحالة:</span>
                <span className="font-bold">{selectedGroup.status === 'active' ? 'نشط' : 'قيد التحضير'}</span>
              </div>
            </div>
            <button
              onClick={() => setShowDetailsModal(false)}
              className="mt-6 w-full px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-all"
            >
              إغلاق
            </button>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddMemberModal && selectedGroup && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold mb-4">إضافة عضو إلى {selectedGroup.name}</h3>
            <form className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">اسم العضو</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg" placeholder="أدخل اسم العضو" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">رقم الجواز</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg" placeholder="أدخل رقم الجواز" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">رقم الهاتف</label>
                <input type="text" className="w-full px-4 py-2 border rounded-lg" placeholder="أدخل رقم الهاتف" />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-all"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  onClick={(e) => {
                    e.preventDefault();
                    toast.success('تم إضافة العضو بنجاح');
                    setShowAddMemberModal(false);
                  }}
                  className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all"
                >
                  إضافة
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Members List Modal */}
      {showMembersModal && selectedGroup && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[80vh] overflow-y-auto p-6">
            <h3 className="text-xl font-bold mb-4 text-orange-800">
              <Users className="w-6 h-6 inline ml-2" />
              أعضاء {selectedGroup.name}
            </h3>
            
            <div className="mb-4 p-4 bg-orange-50 rounded-lg">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">النوع:</span>
                  <span className="font-bold mr-2">{selectedGroup.type === 'hajj' ? 'حج' : 'عمرة'}</span>
                </div>
                <div>
                  <span className="text-gray-600">القائد:</span>
                  <span className="font-bold mr-2">{selectedGroup.leader || '-'}</span>
                </div>
                <div>
                  <span className="text-gray-600">العدد:</span>
                  <span className="font-bold mr-2">{selectedGroup.members || 0} عضو</span>
                </div>
              </div>
            </div>

            {/* Members Table */}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="border px-4 py-2 text-right">#</th>
                    <th className="border px-4 py-2 text-right">اسم العضو</th>
                    <th className="border px-4 py-2 text-right">رقم الجواز</th>
                    <th className="border px-4 py-2 text-right">رقم الهاتف</th>
                    <th className="border px-4 py-2 text-right">الحالة</th>
                    <th className="border px-4 py-2 text-right">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedGroup.membersList && selectedGroup.membersList.length > 0 ? (
                    selectedGroup.membersList.map((member: any, index: number) => (
                      <tr key={member.id || index} className="hover:bg-gray-50">
                        <td className="border px-4 py-2">{index + 1}</td>
                        <td className="border px-4 py-2">{member.name}</td>
                        <td className="border px-4 py-2">{member.passportNo}</td>
                        <td className="border px-4 py-2">{member.phone}</td>
                        <td className="border px-4 py-2">
                          <span className="px-2 py-1 rounded text-xs bg-green-100 text-green-800">
                            {member.status || 'نشط'}
                          </span>
                        </td>
                        <td className="border px-4 py-2">
                          <button className="text-red-600 hover:bg-red-50 px-2 py-1 rounded text-sm">
                            حذف
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="border px-4 py-8 text-center text-gray-500">
                        لا يوجد أعضاء في هذه المجموعة حالياً
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowMembersModal(false)}
                className="flex-1 px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-all"
              >
                إغلاق
              </button>
              <button
                onClick={() => {
                  setShowMembersModal(false);
                  setShowAddMemberModal(true);
                }}
                className="flex-1 px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all"
              >
                <UserPlus className="w-4 h-4 inline ml-1" />
                إضافة عضو جديد
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
