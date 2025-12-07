import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { Search, Plus, Edit, Trash, MessageCircle, Users } from 'lucide-react';
import { CustomerForm } from '@/components/CustomerForm';

export const Customers = () => {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['customers', search],
    queryFn: async () => {
      const response = await api.get('/customers', {
        params: { search, page: 1, pageSize: 50 },
      });
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/customers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('تم حذف العميل بنجاح');
    },
    onError: () => {
      toast.error('فشل حذف العميل');
    },
  });

  const handleEdit = (customer: any) => {
    setSelectedCustomer(customer);
    setShowForm(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('هل أنت متأكد من حذف هذا العميل؟')) {
      deleteMutation.mutate(id);
    }
  };

  const handleSendWhatsApp = (customer: any) => {
    const message = `مرحباً ${customer.name}! 👋\n\nنحن هنا لخدمتك!\n\nللتواصل والاستفسار عن عروضنا السياحية 🌍✈️`;
    const phone = customer.phone.replace(/\D/g, '');
    const formattedPhone = phone.startsWith('0') ? '20' + phone.substring(1) : phone;
    const link = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`;
    window.open(link, '_blank');
    toast.success('📱 تم فتح WhatsApp');
  };

  return (
    <div className="space-y-6">
      {/* Professional Header */}
      <div className="bg-gradient-to-r from-primary-950 via-primary-900 to-primary-950 p-6 rounded-2xl shadow-2xl text-white relative overflow-hidden border border-gold-500/20">
        <div className="absolute inset-0">
          <div className="absolute top-10 right-10 w-32 h-32 bg-gold-500/10 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-10 left-10 w-40 h-40 bg-gold-400/10 rounded-full blur-3xl animate-pulse-soft"></div>
        </div>
        <div className="relative z-10 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-gold-400 to-gold-600 flex items-center justify-center shadow-glow">
                <Users className="w-7 h-7 text-white" />
              </div>
              العملاء
            </h1>
            <p className="text-gold-400 font-medium">إدارة قاعدة بيانات العملاء</p>
          </div>
          <button
            onClick={() => {
              setSelectedCustomer(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 bg-gradient-to-r from-gold-500 to-gold-600 text-white px-6 py-3 rounded-xl hover:from-gold-400 hover:to-gold-500 shadow-glow hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-300 font-bold"
          >
            <Plus className="w-5 h-5" />
            عميل جديد
          </button>
        </div>
      </div>

      <div className="bg-white p-5 rounded-xl shadow-soft border border-slate-200">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="بحث بالاسم أو الكود أو رقم الهاتف..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pr-10 px-4 py-3 border-2 border-slate-200 rounded-xl focus:ring-4 focus:ring-gold-400/20 focus:border-gold-500 transition-all duration-300 bg-white/90 backdrop-blur-sm"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-gold-500 mb-4"></div>
          <p className="text-primary-700 font-semibold">جاري التحميل...</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-soft overflow-hidden border border-slate-200">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-primary-50 to-slate-50 border-b-2 border-primary-100">
                <tr>
                  <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                    كود العميل
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                    الاسم
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                    التليفون 1
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                    التليفون 2
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                    البريد الإلكتروني
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                    تاريخ التسجيل
                  </th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-primary-800">
                    إجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.data?.map((customer: any) => (
                  <tr key={customer.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-primary-600">
                      {customer.customerCode}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold">
                      {customer.name}
                    </td>
                    <td className="px-6 py-4 text-sm">{customer.phone1}</td>
                    <td className="px-6 py-4 text-sm">{customer.phone2 || '-'}</td>
                    <td className="px-6 py-4 text-sm">{customer.email || '-'}</td>
                    <td className="px-6 py-4 text-sm">
                      {new Date(customer.createdAt).toLocaleDateString('ar-EG')}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSendWhatsApp(customer)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="إرسال عبر WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleEdit(customer)}
                          className="p-1 text-yellow-600 hover:bg-yellow-50 rounded"
                          title="تعديل"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(customer.id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="حذف"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showForm && (
        <CustomerForm
          customer={selectedCustomer}
          onClose={() => {
            setShowForm(false);
            setSelectedCustomer(null);
          }}
        />
      )}
    </div>
  );
};

