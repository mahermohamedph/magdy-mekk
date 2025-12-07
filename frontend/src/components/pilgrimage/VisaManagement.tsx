import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import { Plus, FileText, Search, Eye, CheckCircle, XCircle, Clock, Send, ArrowRightLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { createAccountantTransfer } from '@/lib/accountantTransfer';
import { usePendingTransfers } from '@/hooks/usePendingTransfers';
import { DepartmentTransferButton } from '@/components/DepartmentTransferButton';
import { extractPilgrimageTransferData } from '@/utils/departmentTransferHelpers';

export default function VisaManagement() {
    const queryClient = useQueryClient();
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedApplication, setSelectedApplication] = useState<any>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    // ✅ Fetch pending transfers
    const { data: pendingTransfers } = usePendingTransfers('visa');
    
    const pendingMap = useMemo(() => {
        const map = new Map<number, any>();
        pendingTransfers?.forEach((row: any) => map.set(row.transfer.sourceId, row.transfer));
        return map;
    }, [pendingTransfers]);

    // ✅ Transfer mutation
    const transferMutation = useMutation({
        mutationFn: createAccountantTransfer,
        onSuccess: () => {
            toast.success('تم إرسال التحويل للمحاسب');
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers', 'visa'] });
            queryClient.invalidateQueries({ queryKey: ['accountant-transfers'] });
        },
        onError: (error: any) => {
            const message = error?.response?.data?.error || 'فشل إرسال التحويل';
            toast.error(message);
        }
    });

    const handleTransfer = (application: any) => {
        const amount = Number(application.paidAmount || 0);
        if (amount <= 0) {
            toast.error('لا يوجد مبلغ مدفوع ليتم تحويله');
            return;
        }

        transferMutation.mutate({
            sourceType: 'visa',
            sourceId: application.id,
            sourceCode: application.applicationNumber,
            customerName: application.applicantName,
            amount,
            notes: `دفعة طلب تأشيرة - ${application.applicationNumber}${application.notes ? ' - ' + application.notes : ''}`,
            meta: {
                visaTypeId: application.visaTypeId,
                supplierId: application.supplierId,
            },
        });
    };

    // Fetch applications
    const { data: applications, isLoading } = useQuery({
        queryKey: ['visa-applications'],
        queryFn: async () => {
            const res = await api.get('/visas/applications');
            return res.data.data;
        }
    });

    // Fetch visa types
    const { data: visaTypes } = useQuery({
        queryKey: ['visa-types'],
        queryFn: async () => {
            const res = await api.get('/visas/types');
            return res.data.data;
        }
    });

    // Fetch suppliers
    const { data: suppliers } = useQuery({
        queryKey: ['visa-suppliers'],
        queryFn: async () => {
            const res = await api.get('/suppliers?type=visa');
            return res.data.data;
        }
    });

    // Fetch stats
    const { data: stats } = useQuery({
        queryKey: ['visa-stats'],
        queryFn: async () => {
            const res = await api.get('/visas/stats');
            return res.data.data;
        }
    });

    const filteredApplications = applications?.filter((app: any) => {
        const matchesSearch = app.applicantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.passportNumber.includes(searchTerm);
        const matchesStatus = !statusFilter || app.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const viewDetails = async (id: number) => {
        const res = await api.get(`/visas/applications/${id}`);
        setSelectedApplication(res.data.data);
        setShowDetailsModal(true);
    };

    return (
        <div className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-blue-500">
                    <p className="text-sm text-gray-600">الإجمالي</p>
                    <p className="text-2xl font-bold text-blue-600">{stats?.total || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-yellow-500">
                    <p className="text-sm text-gray-600">قيد المراجعة</p>
                    <p className="text-2xl font-bold text-yellow-600">{stats?.pending || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-green-500">
                    <p className="text-sm text-gray-600">مصدّرة</p>
                    <p className="text-2xl font-bold text-green-600">{stats?.issued || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-red-500">
                    <p className="text-sm text-gray-600">مرفوضة</p>
                    <p className="text-2xl font-bold text-red-600">{stats?.rejected || 0}</p>
                </div>
                <div className="bg-white rounded-xl shadow-sm p-4 border-l-4 border-purple-500">
                    <p className="text-sm text-gray-600">الأرباح</p>
                    <p className="text-2xl font-bold text-purple-600">{stats?.totalProfit?.toLocaleString() || 0} ج.م</p>
                </div>
            </div>

            {/* Header */}
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                            <FileText className="w-7 h-7 text-blue-600" />
                            طلبات التأشيرات
                        </h2>
                        <p className="text-gray-500 mt-1">إدارة متكاملة لطلبات التأشيرات</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold flex items-center gap-2"
                    >
                        <Plus className="w-5 h-5" />
                        طلب جديد
                    </button>
                </div>

                {/* Filters */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                        <Search className="absolute right-3 top-3 w-5 h-5 text-gray-400" />
                        <input
                            type="text"
                            placeholder="بحث بالاسم أو رقم الجواز..."
                            className="w-full pr-10 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <select
                        className="px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">كل الحالات</option>
                        <option value="pending">قيد المراجعة</option>
                        <option value="approved">مقبولة</option>
                        <option value="rejected">مرفوضة</option>
                        <option value="issued">مصدّرة</option>
                        <option value="delivered">مُسلّمة</option>
                    </select>
                </div>
            </div>

            {/* Applications List */}
            {isLoading ? (
                <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                </div>
            ) : filteredApplications?.length === 0 ? (
                <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                    <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 text-lg">لا توجد طلبات</p>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">رقم الطلب</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">المتقدم</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">نوع التأشيرة</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الدولة</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">السعر</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">المدفوع</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">الحالة</th>
                                    <th className="px-6 py-3 text-right text-xs font-bold text-gray-500 uppercase">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredApplications?.map((app: any) => (
                                    <tr key={app.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="font-mono text-sm font-bold text-blue-600">{app.applicationNumber}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="font-bold text-gray-900">{app.applicantName}</p>
                                                <p className="text-sm text-gray-500">{app.phone}</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-gray-600">تأشيرة {app.visaTypeId}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className="text-sm text-gray-600">{app.nationality || '-'}</span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="text-sm font-bold text-green-600">{app.sellingPrice?.toLocaleString()} ج.م</p>
                                                <p className="text-xs text-gray-500">ربح: {app.profit?.toLocaleString()} ج.م</p>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div>
                                                <p className="text-sm font-bold text-blue-600">{app.paidAmount?.toLocaleString() || 0} ج.م</p>
                                                {app.paidAmount > 0 && (
                                                    <p className={`text-xs ${pendingMap.has(app.id) ? 'text-yellow-600' : 'text-gray-500'}`}>
                                                        {pendingMap.has(app.id) ? 'بانتظار المحاسب' : 'غير محول'}
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <StatusBadge status={app.status} />
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => viewDetails(app.id)}
                                                    className="text-blue-600 hover:text-blue-800 font-bold text-sm flex items-center gap-1"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                    عرض
                                                </button>
                                                {app.paidAmount > 0 && (
                                                    <>
                                                        <DepartmentTransferButton
                                                            {...extractPilgrimageTransferData(app, 'visa')}
                                                            size="sm"
                                                            disabled={pendingMap.has(app.id)}
                                                        />
                                                        {!pendingMap.has(app.id) && (
                                                            <button
                                                                onClick={() => handleTransfer(app)}
                                                                disabled={transferMutation.isPending}
                                                                className="px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 bg-yellow-600 text-white hover:bg-yellow-500 disabled:opacity-50"
                                                                title="إرسال للمحاسب"
                                                            >
                                                                <ArrowRightLeft className="w-3.5 h-3.5" />
                                                                تحويل للمحاسب
                                                            </button>
                                                        )}
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modals */}
            {showCreateModal && (
                <CreateApplicationModal
                    visaTypes={visaTypes || []}
                    suppliers={suppliers || []}
                    onClose={() => setShowCreateModal(false)}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['visa-applications'] });
                        queryClient.invalidateQueries({ queryKey: ['visa-stats'] });
                        setShowCreateModal(false);
                    }}
                />
            )}

            {showDetailsModal && selectedApplication && (
                <ApplicationDetailsModal
                    application={selectedApplication}
                    onClose={() => {
                        setShowDetailsModal(false);
                        setSelectedApplication(null);
                    }}
                    onSuccess={() => {
                        queryClient.invalidateQueries({ queryKey: ['visa-applications'] });
                        queryClient.invalidateQueries({ queryKey: ['visa-stats'] });
                    }}
                />
            )}
        </div>
    );
}

// ============= STATUS BADGE =============
function StatusBadge({ status }: { status: string }) {
    const configs = {
        pending: { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: Clock, label: 'قيد المراجعة' },
        approved: { bg: 'bg-blue-100', text: 'text-blue-700', icon: CheckCircle, label: 'مقبولة' },
        rejected: { bg: 'bg-red-100', text: 'text-red-700', icon: XCircle, label: 'مرفوضة' },
        issued: { bg: 'bg-green-100', text: 'text-green-700', icon: CheckCircle, label: 'مصدّرة' },
        delivered: { bg: 'bg-purple-100', text: 'text-purple-700', icon: Send, label: 'مُسلّمة' },
    };

    const config = configs[status as keyof typeof configs] || configs.pending;
    const Icon = config.icon;

    return (
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${config.bg} ${config.text} flex items-center gap-1 w-fit`}>
            <Icon className="w-3 h-3" />
            {config.label}
        </span>
    );
}

// ============= CREATE APPLICATION MODAL =============
function CreateApplicationModal({ visaTypes, suppliers, onClose, onSuccess }: any) {
    const [formData, setFormData] = useState({
        visaTypeId: '',
        applicantName: '',
        gender: 'male',
        dateOfBirth: '',
        nationality: 'مصري',
        passportNumber: '',
        passportExpiry: '',
        phone: '',
        email: '',
        address: '',
        travelPurpose: '',
        intendedArrival: '',
        intendedDeparture: '',
        sellingPrice: 0,
        supplierCost: 0,
        paidAmount: 0,
        paymentMethodId: '',
        supplierId: '',
        notes: '',
    });

    const { data: paymentMethods } = useQuery({
        queryKey: ['payment-methods-visa'],
        queryFn: async () => {
            const res = await api.get('/treasury/summary');
            return res.data.data.byMethod;
        }
    });

    const createMutation = useMutation({
        mutationFn: async (data: any) => api.post('/visas/applications', data),
        onSuccess: async (res) => {
            const applicationId = res.data.data?.id || res.data.id;
            const applicationData = res.data.data || res.data;
            
            // ✅ إرسال تلقائي للمحاسب إذا كان هناك مبلغ مدفوع
            if (formData.paidAmount > 0 && applicationId) {
                try {
                    await createAccountantTransfer({
                        sourceType: 'visa',
                        sourceId: applicationId,
                        sourceCode: applicationData.applicationNumber || `VISA-${applicationId}`,
                        customerName: formData.applicantName,
                        amount: formData.paidAmount,
                        suggestedPaymentMethodId: formData.paymentMethodId ? parseInt(formData.paymentMethodId) : undefined,
                        notes: `دفعة طلب تأشيرة - ${applicationData.applicationNumber || applicationId}${formData.notes ? ' - ' + formData.notes : ''}`,
                        meta: {
                            visaTypeId: formData.visaTypeId ? parseInt(formData.visaTypeId) : null,
                            supplierId: formData.supplierId ? parseInt(formData.supplierId) : null,
                            sellingPrice: formData.sellingPrice,
                            supplierCost: formData.supplierCost,
                        },
                    });
                    toast.success('✅ تم إرسال المبلغ المدفوع للمحاسب للمراجعة');
                } catch (error: any) {
                    console.error('فشل إرسال التحويل للمحاسب:', error);
                    toast.error('تم حفظ الطلب لكن فشل إرسال المبلغ للمحاسب. يرجى إرساله يدوياً');
                }
            }
            
            onSuccess();
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.error || 'فشل حفظ الطلب');
        },
    });

    const handleVisaTypeChange = (typeId: string) => {
        setFormData({ ...formData, visaTypeId: typeId });
        if (typeId) {
            const type = visaTypes.find((t: any) => t.id === parseInt(typeId));
            if (type) {
                setFormData(prev => ({
                    ...prev,
                    sellingPrice: type.sellingPrice || 0,
                    supplierCost: type.supplierCost || 0,
                }));
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createMutation.mutate({
            ...formData,
            visaTypeId: parseInt(formData.visaTypeId),
            supplierId: formData.supplierId ? parseInt(formData.supplierId) : null,
            paymentMethodId: formData.paymentMethodId ? parseInt(formData.paymentMethodId) : null,
        });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white">📄 طلب تأشيرة جديد</h2>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Visa Type */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">نوع التأشيرة *</label>
                        <select
                            required
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            value={formData.visaTypeId}
                            onChange={(e) => handleVisaTypeChange(e.target.value)}
                        >
                            <option value="">اختر نوع التأشيرة...</option>
                            {visaTypes.map((type: any) => (
                                <option key={type.id} value={type.id}>
                                    {type.name} - {type.country} ({type.sellingPrice?.toLocaleString()} ج.م)
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Personal Info */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                            <label className="block text-sm font-bold text-gray-700 mb-2">الاسم الكامل *</label>
                            <input
                                type="text"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.applicantName}
                                onChange={(e) => setFormData({ ...formData, applicantName: e.target.value })}
                                placeholder="كما هو في الجواز"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">النوع</label>
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.gender}
                                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                            >
                                <option value="male">ذكر</option>
                                <option value="female">أنثى</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ الميلاد</label>
                            <input
                                type="date"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.dateOfBirth}
                                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">الجنسية</label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.nationality}
                                onChange={(e) => setFormData({ ...formData, nationality: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">رقم الجواز *</label>
                            <input
                                type="text"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.passportNumber}
                                onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ انتهاء الجواز</label>
                            <input
                                type="date"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.passportExpiry}
                                onChange={(e) => setFormData({ ...formData, passportExpiry: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">رقم الهاتف *</label>
                            <input
                                type="text"
                                required
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">البريد الإلكتروني</label>
                            <input
                                type="email"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            />
                        </div>

                        <div className="col-span-2">
                            <label className="block text-sm font-bold text-gray-700 mb-2">العنوان</label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.address}
                                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Travel Info */}
                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">الغرض من السفر</label>
                            <input
                                type="text"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.travelPurpose}
                                onChange={(e) => setFormData({ ...formData, travelPurpose: e.target.value })}
                                placeholder="سياحة، عمل، دراسة..."
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ الوصول المتوقع</label>
                            <input
                                type="date"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.intendedArrival}
                                onChange={(e) => setFormData({ ...formData, intendedArrival: e.target.value })}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700 mb-2">تاريخ المغادرة المتوقع</label>
                            <input
                                type="date"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.intendedDeparture}
                                onChange={(e) => setFormData({ ...formData, intendedDeparture: e.target.value })}
                            />
                        </div>
                    </div>

                    {/* Financial */}
                    <div className="bg-blue-50 p-4 rounded-lg">
                        <h3 className="font-bold text-gray-800 mb-3">المعلومات المالية</h3>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">سعر البيع</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={formData.sellingPrice}
                                    onChange={(e) => setFormData({ ...formData, sellingPrice: parseFloat(e.target.value) })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">التكلفة</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={formData.supplierCost}
                                    onChange={(e) => setFormData({ ...formData, supplierCost: parseFloat(e.target.value) })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">المدفوع</label>
                                <input
                                    type="number"
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={formData.paidAmount}
                                    onChange={(e) => setFormData({ ...formData, paidAmount: parseFloat(e.target.value) })}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">الشركة المزودة</label>
                                <select
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={formData.supplierId}
                                    onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                                >
                                    <option value="">لا يوجد</option>
                                    {suppliers.map((s: any) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-gray-700 mb-2">طريقة الدفع</label>
                                <select
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                    value={formData.paymentMethodId}
                                    onChange={(e) => setFormData({ ...formData, paymentMethodId: e.target.value })}
                                >
                                    <option value="">لم يُدفع</option>
                                    {paymentMethods?.map((m: any) => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {formData.sellingPrice > 0 && formData.supplierCost > 0 && (
                            <div className="mt-3 p-3 bg-white rounded border border-blue-200">
                                <div className="flex justify-between">
                                    <span className="text-sm text-gray-600">الربح المتوقع:</span>
                                    <span className="font-bold text-green-600">
                                        {(formData.sellingPrice - formData.supplierCost).toLocaleString()} ج.م
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات</label>
                        <textarea
                            rows={3}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 pt-4 border-t">
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold disabled:opacity-50"
                        >
                            {createMutation.isPending ? 'جاري الإنشاء...' : '✅ تأكيد الطلب'}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-3 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-bold"
                        >
                            إلغاء
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ============= APPLICATION DETAILS MODAL =============
function ApplicationDetailsModal({ application, onClose, onSuccess }: any) {
    const [status, setStatus] = useState(application.status);
    const [notes, setNotes] = useState('');

    const updateStatusMutation = useMutation({
        mutationFn: async (data: any) => {
            return api.put(`/visas/applications/${application.id}/status`, data);
        },
        onSuccess: () => {
            onSuccess();
            onClose();
        },
    });

    const handleUpdateStatus = () => {
        updateStatusMutation.mutate({ status, notes });
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 p-6 rounded-t-2xl">
                    <h2 className="text-2xl font-bold text-white">{application.applicationNumber}</h2>
                    <p className="text-blue-100 text-sm mt-1">{application.applicantName}</p>
                </div>

                <div className="p-6 space-y-6">
                    {/* Personal Info */}
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3">البيانات الشخصية</h3>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <span className="text-gray-600">الاسم:</span>
                                <span className="font-bold text-gray-900 mr-2">{application.applicantName}</span>
                            </div>
                            <div>
                                <span className="text-gray-600">النوع:</span>
                                <span className="font-bold text-gray-900 mr-2">{application.gender === 'male' ? 'ذكر' : 'أنثى'}</span>
                            </div>
                            <div>
                                <span className="text-gray-600">الجنسية:</span>
                                <span className="font-bold text-gray-900 mr-2">{application.nationality}</span>
                            </div>
                            <div>
                                <span className="text-gray-600">رقم الجواز:</span>
                                <span className="font-bold text-gray-900 mr-2">{application.passportNumber}</span>
                            </div>
                            <div>
                                <span className="text-gray-600">الهاتف:</span>
                                <span className="font-bold text-gray-900 mr-2">{application.phone}</span>
                            </div>
                            {application.email && (
                                <div>
                                    <span className="text-gray-600">البريد:</span>
                                    <span className="font-bold text-gray-900 mr-2">{application.email}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Visa Info */}
                    <div className="border-t pt-4">
                        <h3 className="font-bold text-gray-800 mb-3">معلومات التأشيرة</h3>
                        <div className="bg-blue-50 p-4 rounded-lg">
                            <p className="font-bold text-blue-900">{application.visaType?.name}</p>
                            <p className="text-sm text-blue-700 mt-1">{application.visaType?.country}</p>
                        </div>
                    </div>

                    {/* Financial */}
                    <div className="border-t pt-4">
                        <h3 className="font-bold text-gray-800 mb-3">المعلومات المالية</h3>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="bg-green-50 p-3 rounded-lg">
                                <p className="text-sm text-green-600">سعر البيع</p>
                                <p className="text-lg font-bold text-green-900">{application.sellingPrice?.toLocaleString()} ج.م</p>
                            </div>
                            <div className="bg-red-50 p-3 rounded-lg">
                                <p className="text-sm text-red-600">التكلفة</p>
                                <p className="text-lg font-bold text-red-900">{application.supplierCost?.toLocaleString()} ج.م</p>
                            </div>
                            <div className="bg-purple-50 p-3 rounded-lg">
                                <p className="text-sm text-purple-600">الربح</p>
                                <p className="text-lg font-bold text-purple-900">{application.profit?.toLocaleString()} ج.م</p>
                            </div>
                        </div>
                    </div>

                    {/* Update Status */}
                    <div className="border-t pt-4">
                        <h3 className="font-bold text-gray-800 mb-3">تحديث الحالة</h3>
                        <div className="space-y-3">
                            <select
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                            >
                                <option value="pending">قيد المراجعة</option>
                                <option value="approved">مقبولة</option>
                                <option value="rejected">مرفوضة</option>
                                <option value="issued">مصدّرة</option>
                                <option value="delivered">مُسلّمة</option>
                            </select>

                            <textarea
                                rows={2}
                                placeholder="ملاحظات..."
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />

                            <button
                                onClick={handleUpdateStatus}
                                disabled={updateStatusMutation.isPending}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-bold disabled:opacity-50"
                            >
                                {updateStatusMutation.isPending ? 'جاري التحديث...' : 'تحديث الحالة'}
                            </button>
                        </div>
                    </div>

                    <button
                        onClick={onClose}
                        className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 px-6 py-3 rounded-lg font-bold"
                    >
                        إغلاق
                    </button>
                </div>
            </div>
        </div>
    );
}
