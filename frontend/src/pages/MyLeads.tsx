import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { CallOutcomeModal } from '@/components/CallOutcomeModal';
import toast from 'react-hot-toast';
import {
  Users,
  Phone,
  Mail,
  Calendar,
  Briefcase,
  Filter,
  Search,
  PhoneCall,
  CheckCircle,
  XCircle,
  Building2,
  AlertCircle,
  Clock,
} from 'lucide-react';
import dayjs from 'dayjs';

export const MyLeads = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('active');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [showCallModal, setShowCallModal] = useState(false);

  const { data: myLeadsData, isLoading } = useQuery({
    queryKey: ['my-leads', statusFilter, outcomeFilter],
    queryFn: async () => {
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (outcomeFilter !== 'all') params.callOutcome = outcomeFilter;
      
      const response = await api.get('/sales/my-leads', { params });
      return response.data.data || [];
    },
    refetchInterval: 30000,
  });

  const updateCallMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await api.put(`/sales/my-leads/${data.assignmentId}/call`, data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-leads'] });
      queryClient.invalidateQueries({ queryKey: ['my-stats'] });
      toast.success('✅ تم تسجيل المكالمة بنجاح!');
      setShowCallModal(false);
      setSelectedLead(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'فشل تسجيل المكالمة');
    },
  });

  const filteredLeads = myLeadsData?.filter((item: any) => {
    if (!searchTerm) return true;
    const search = searchTerm.toLowerCase();
    return (
      item.lead?.name?.toLowerCase().includes(search) ||
      item.lead?.phone1?.includes(search)
    );
  }) || [];

  const groupedLeads = {
    pending: filteredLeads.filter((item: any) => item.assignment.callStatus === 'pending'),
    booked: filteredLeads.filter((item: any) => item.assignment.callOutcome === 'booked'),
    willVisit: filteredLeads.filter((item: any) => item.assignment.callOutcome === 'will_visit_office'),
    callLater: filteredLeads.filter((item: any) => item.assignment.callOutcome === 'call_later'),
    noAnswer: filteredLeads.filter((item: any) => item.assignment.callOutcome === 'no_answer'),
    notInterested: filteredLeads.filter((item: any) => item.assignment.callOutcome === 'not_interested'),
  };

  const getOutcomeBadge = (outcome: string) => {
    const config: Record<string, { label: string; className: string; icon: any }> = {
      booked: { label: 'تم الحجز ✅', className: 'bg-green-100 text-green-800', icon: CheckCircle },
      will_visit_office: { label: 'سيزور المكتب 🏢', className: 'bg-blue-100 text-blue-800', icon: Building2 },
      call_later: { label: 'مكالمة لاحقة 📞', className: 'bg-yellow-100 text-yellow-800', icon: PhoneCall },
      no_answer: { label: 'لم يرد ❌', className: 'bg-orange-100 text-orange-800', icon: XCircle },
      not_interested: { label: 'غير مهتم 🚫', className: 'bg-red-100 text-red-800', icon: AlertCircle },
    };
    
    if (!outcome) {
      return <span className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-bold">لم يتم الاتصال</span>;
    }
    
    const { label, className, icon: Icon } = config[outcome] || config.no_answer;
    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${className}`}>
        <Icon className="w-3 h-3" />
        {label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-8 rounded-2xl shadow-lg text-white">
        <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
          <Briefcase className="w-10 h-10" />
          💼 عملائي المسحوبين
        </h1>
        <p className="text-xl text-indigo-100">إدارة ومتابعة العملاء الذين قمت بسحبهم</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'لم يتم الاتصال', count: groupedLeads.pending.length, color: 'purple' },
          { label: 'تم الحجز', count: groupedLeads.booked.length, color: 'green' },
          { label: 'سيزور المكتب', count: groupedLeads.willVisit.length, color: 'blue' },
          { label: 'مكالمة لاحقة', count: groupedLeads.callLater.length, color: 'yellow' },
          { label: 'لم يرد', count: groupedLeads.noAnswer.length, color: 'orange' },
          { label: 'غير مهتم', count: groupedLeads.notInterested.length, color: 'red' },
        ].map((stat, idx) => (
          <div key={idx} className={`bg-white p-4 rounded-xl shadow-md border-r-4 border-${stat.color}-500`}>
            <p className="text-xs text-gray-600 mb-1">{stat.label}</p>
            <p className={`text-2xl font-bold text-${stat.color}-600`}>{stat.count}</p>
          </div>
        ))}
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-bold mb-2"><Search className="w-4 h-4 inline mr-1" />بحث</label>
            <input
              type="text"
              placeholder="ابحث..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-3 border-2 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-sm font-bold mb-2"><Filter className="w-4 h-4 inline mr-1" />الحالة</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full px-4 py-3 border-2 rounded-xl">
              <option value="all">الكل</option>
              <option value="active">نشط</option>
              <option value="completed">مكتمل</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">نتيجة المكالمة</label>
            <select value={outcomeFilter} onChange={(e) => setOutcomeFilter(e.target.value)} className="w-full px-4 py-3 border-2 rounded-xl">
              <option value="all">الكل</option>
              <option value="booked">تم الحجز</option>
              <option value="will_visit_office">سيزور المكتب</option>
              <option value="call_later">مكالمة لاحقة</option>
              <option value="no_answer">لم يرد</option>
              <option value="not_interested">غير مهتم</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-4 border-indigo-600"></div>
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="bg-white p-12 rounded-xl shadow-md text-center">
          <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-700">لا توجد عملاء</h3>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredLeads.map((item: any) => {
            const needsAction = item.assignment.callStatus === 'pending' || 
                               (item.assignment.callOutcome === 'call_later' && 
                                item.assignment.nextActionDate && 
                                dayjs(item.assignment.nextActionDate).diff(dayjs(), 'day') <= 0);
            
            return (
              <div key={item.assignment.id} className={`bg-white rounded-xl shadow-md p-6 border-r-4 ${needsAction ? 'border-orange-500 bg-orange-50' : item.assignment.callOutcome === 'booked' ? 'border-green-500' : 'border-indigo-500'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-start gap-4 mb-4">
                      <div className="bg-indigo-100 p-3 rounded-full">
                        <Users className="w-6 h-6 text-indigo-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-xl font-bold mb-1">{item.lead?.name}</h3>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                          <a href={`tel:${item.lead?.phone1}`} className="flex items-center gap-1 hover:text-indigo-600">
                            <Phone className="w-4 h-4" />{item.lead?.phone1}
                          </a>
                          {item.lead?.email && (
                            <a href={`mailto:${item.lead?.email}`} className="flex items-center gap-1 hover:text-indigo-600">
                              <Mail className="w-4 h-4" />{item.lead?.email}
                            </a>
                          )}
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            سُحب: {dayjs(item.assignment.assignedAt).format('DD/MM/YYYY HH:mm')}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mb-3">
                      {getOutcomeBadge(item.assignment.callOutcome)}
                      {needsAction && <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-xs font-bold animate-pulse">⚡ يحتاج إجراء</span>}
                    </div>

                    {item.assignment.callNotes && (
                      <div className="bg-gray-50 p-3 rounded-lg mb-3">
                        <p className="text-sm"><span className="font-bold">ملاحظات:</span> {item.assignment.callNotes}</p>
                      </div>
                    )}

                    {item.assignment.nextActionDate && (
                      <div className="bg-yellow-50 border-r-4 border-yellow-500 p-3 rounded-lg">
                        <p className="text-sm font-bold text-yellow-800">الإجراء التالي:</p>
                        <div className="flex items-center gap-3 text-sm text-yellow-700">
                          <Calendar className="w-4 h-4" />
                          {dayjs(item.assignment.nextActionDate).format('DD/MM/YYYY')}
                          {item.assignment.nextActionTime && <><Clock className="w-4 h-4" />{item.assignment.nextActionTime}</>}
                        </div>
                      </div>
                    )}

                    {item.booking && (
                      <div className="bg-green-50 border-r-4 border-green-500 p-3 rounded-lg mt-3">
                        <p className="text-sm font-bold text-green-800">✅ تم إنشاء حجز: {item.booking.bookingCode}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    {(item.assignment.callStatus === 'pending' || item.assignment.callOutcome === 'call_later' || item.assignment.callOutcome === 'no_answer') && (
                      <button
                        onClick={() => {
                          setSelectedLead(item);
                          setShowCallModal(true);
                        }}
                        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 font-bold"
                      >
                        <PhoneCall className="w-4 h-4" />
                        {item.assignment.callStatus === 'pending' ? 'اتصل الآن' : 'إعادة الاتصال'}
                      </button>
                    )}
                    <a href={`tel:${item.lead?.phone1}`} className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 font-bold justify-center">
                      <Phone className="w-4 h-4" />
                      اتصال مباشر
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCallModal && selectedLead && (
        <CallOutcomeModal
          lead={selectedLead}
          onClose={() => {
            setShowCallModal(false);
            setSelectedLead(null);
          }}
          onSubmit={(data) => {
            if (!selectedLead?.assignment?.id) {
              toast.error('حدث خطأ: رقم العملية غير موجود');
              return;
            }
            updateCallMutation.mutate({
              assignmentId: selectedLead.assignment.id,
              ...data,
            });
          }}
          isPending={updateCallMutation.isPending}
        />
      )}
    </div>
  );
};
