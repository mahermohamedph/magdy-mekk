import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { CheckSquare, Plus, Search, Trash, Calendar, User } from 'lucide-react';
import { TaskForm } from '@/components/TaskForm';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import 'dayjs/locale/ar';

dayjs.extend(relativeTime);
dayjs.locale('ar');

export const Tasks = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['tasks', statusFilter],
    queryFn: async () => {
      const params = statusFilter ? { status: statusFilter } : {};
      const response = await api.get('/tasks', { params });
      return response.data.data;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      await api.put(`/tasks/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('تم تحديث حالة المهمة');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/tasks/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('تم حذف المهمة بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف المهمة');
    },
  });

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذه المهمة؟')) {
      deleteMutation.mutate(id);
    }
  };

  const filteredTasks = tasks?.filter((task: any) => {
    if (!search) return true;
    return task.title.toLowerCase().includes(search.toLowerCase());
  });

  const getStatusColor = (status: string) => {
    const colors: any = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      in_progress: 'bg-blue-100 text-blue-800 border-blue-300',
      completed: 'bg-green-100 text-green-800 border-green-300',
      cancelled: 'bg-gray-100 text-gray-800 border-gray-300',
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-300';
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      pending: 'معلقة',
      in_progress: 'جاري العمل',
      completed: 'مكتملة',
      cancelled: 'ملغاة',
    };
    return labels[status] || status;
  };

  const isPastDue = (dueDate: string) => {
    return dayjs(dueDate).isBefore(dayjs(), 'day');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CheckSquare className="w-8 h-8 text-primary-600" />
          <h1 className="text-3xl font-bold">المهام</h1>
        </div>
        <button
          onClick={() => {
            setSelectedTask(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5" />
          مهمة جديدة
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="بحث في المهام..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-10 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
          >
            <option value="">كل الحالات</option>
            <option value="pending">معلقة</option>
            <option value="in_progress">جاري العمل</option>
            <option value="completed">مكتملة</option>
            <option value="cancelled">ملغاة</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          <p className="mt-4 text-gray-600">جاري التحميل...</p>
        </div>
      ) : filteredTasks?.length === 0 ? (
        <div className="bg-white p-12 rounded-lg shadow-md text-center">
          <CheckSquare className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-xl text-gray-600">لا توجد مهام</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTasks?.map((task: any) => {
            const isOverdue = task.status !== 'completed' && task.dueDate && isPastDue(task.dueDate);
            
            return (
              <div
                key={task.id}
                className={`bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition-shadow border-2 ${
                  isOverdue ? 'border-red-400 bg-red-50' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-xl font-bold text-primary-600 flex-1">
                    {task.title}
                  </h3>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(task.status)}`}>
                    {getStatusLabel(task.status)}
                  </span>
                </div>

                {task.description && (
                  <p className="text-gray-700 mb-4 text-sm">{task.description}</p>
                )}

                <div className="space-y-2 mb-4">
                  {task.dueDate && (
                    <div className={`flex items-center gap-2 text-sm ${isOverdue ? 'text-red-600 font-bold' : 'text-gray-600'}`}>
                      <Calendar className="w-4 h-4" />
                      <span>
                        {dayjs(task.dueDate).format('YYYY-MM-DD')}
                        {isOverdue && ' (متأخرة!)'}
                      </span>
                    </div>
                  )}
                  {task.assignedTo && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <User className="w-4 h-4" />
                      <span>المسؤول: {task.assignedUser?.name || 'غير محدد'}</span>
                    </div>
                  )}
                  {task.relatedBookingId && (
                    <div className="text-sm text-gray-600">
                      مرتبطة بحجز #{task.relatedBookingId}
                    </div>
                  )}
                </div>

                {task.status !== 'completed' && task.status !== 'cancelled' && (
                  <div className="flex items-center gap-2 mb-3">
                    <button
                      onClick={() => updateStatusMutation.mutate({ id: task.id, status: 'in_progress' })}
                      className="flex-1 px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                      disabled={task.status === 'in_progress'}
                    >
                      {task.status === 'in_progress' ? '⏳ جاري...' : '▶ ابدأ'}
                    </button>
                    <button
                      onClick={() => updateStatusMutation.mutate({ id: task.id, status: 'completed' })}
                      className="flex-1 px-3 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                    >
                      ✓ أكمل
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2 pt-3 border-t">
                  <button
                    onClick={() => {
                      setSelectedTask(task);
                      setShowForm(true);
                    }}
                    className="flex-1 px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200"
                  >
                    تعديل
                  </button>
                  <button
                    onClick={() => handleDelete(task.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <TaskForm
          taskData={selectedTask}
          onClose={() => {
            setShowForm(false);
            setSelectedTask(null);
          }}
        />
      )}
    </div>
  );
};



