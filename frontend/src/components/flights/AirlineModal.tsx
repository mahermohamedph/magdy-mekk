import { useState, useEffect } from 'react';
import { X, Building2, DollarSign } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/api';
import toast from 'react-hot-toast';

interface AirlineModalProps {
    isOpen: boolean;
    onClose: () => void;
    airline?: any;
}

export const AirlineModal = ({ isOpen, onClose, airline }: AirlineModalProps) => {
    const queryClient = useQueryClient();
    const isEdit = !!airline;

    const [formData, setFormData] = useState({
        code: '',
        nameAr: '',
        nameEn: '',
        country: '',
        phone: '',
        email: '',
        website: '',
        address: '',
        accountType: 'supplier',
        creditLimit: 0,
        paymentTerms: '',
        notes: '',
        isActive: true,
    });

    useEffect(() => {
        if (airline) {
            setFormData({
                code: airline.code || '',
                nameAr: airline.nameAr || '',
                nameEn: airline.nameEn || '',
                country: airline.country || '',
                phone: airline.phone || '',
                email: airline.email || '',
                website: airline.website || '',
                address: airline.address || '',
                accountType: airline.accountType || 'supplier',
                creditLimit: airline.creditLimit || 0,
                paymentTerms: airline.paymentTerms || '',
                notes: airline.notes || '',
                isActive: airline.isActive !== undefined ? airline.isActive : true,
            });
        }
    }, [airline]);

    const mutation = useMutation({
        mutationFn: async (data: any) => {
            if (isEdit) {
                const response = await api.put(`/flights/airlines/${airline.id}`, data);
                return response.data;
            } else {
                const response = await api.post('/flights/airlines', data);
                return response.data;
            }
        },
        onSuccess: () => {
            toast.success(isEdit ? 'تم تحديث الشركة بنجاح' : 'تم إضافة الشركة بنجاح');
            queryClient.invalidateQueries({ queryKey: ['airlines'] });
            onClose();
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.error || 'حدث خطأ');
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!formData.code || !formData.nameAr || !formData.nameEn) {
            toast.error('يرجى ملء جميع الحقول المطلوبة');
            return;
        }

        mutation.mutate(formData);
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-lg">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Building2 className="w-6 h-6" />
                            <h2 className="text-2xl font-bold">
                                {isEdit ? '✏️ تعديل شركة طيران' : '✈️ إضافة شركة طيران جديدة'}
                            </h2>
                        </div>
                        <button onClick={onClose} className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors">
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* Basic Info */}
                    <div>
                        <h3 className="text-lg font-bold text-gray-900 mb-4">📋 المعلومات الأساسية</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    كود الشركة <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.code}
                                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="MS"
                                    maxLength={3}
                                    required
                                    disabled={isEdit}
                                />
                                <p className="mt-1 text-xs text-gray-500">مثال: MS, EK, SV</p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    الدولة
                                </label>
                                <input
                                    type="text"
                                    value={formData.country}
                                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="مصر"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    الاسم بالعربية <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.nameAr}
                                    onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="مصر للطيران"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    الاسم بالإنجليزية <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formData.nameEn}
                                    onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="Egypt Air"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    {/* Contact Info */}
                    <div className="border-t pt-4">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">📞 معلومات الاتصال</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    الهاتف
                                </label>
                                <input
                                    type="tel"
                                    value={formData.phone}
                                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="+20 2 1234 5678"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    البريد الإلكتروني
                                </label>
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="info@airline.com"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    الموقع الإلكتروني
                                </label>
                                <input
                                    type="url"
                                    value={formData.website}
                                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="https://www.airline.com"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    العنوان
                                </label>
                                <input
                                    type="text"
                                    value={formData.address}
                                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="القاهرة، مصر"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Account Settings */}
                    <div className="border-t pt-4">
                        <h3 className="text-lg font-bold text-gray-900 mb-4">💰 إعدادات الحساب</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    نوع الحساب
                                </label>
                                <select
                                    value={formData.accountType}
                                    onChange={(e) => setFormData({ ...formData, accountType: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                >
                                    <option value="supplier">مورد (Supplier)</option>
                                    <option value="partner">شريك (Partner)</option>
                                    <option value="agent">وكيل (Agent)</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    حد الائتمان (ج.م)
                                </label>
                                <input
                                    type="number"
                                    step="0.01"
                                    value={formData.creditLimit}
                                    onChange={(e) => setFormData({ ...formData, creditLimit: parseFloat(e.target.value) || 0 })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="0"
                                />
                            </div>

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    شروط الدفع
                                </label>
                                <input
                                    type="text"
                                    value={formData.paymentTerms}
                                    onChange={(e) => setFormData({ ...formData, paymentTerms: e.target.value })}
                                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                    placeholder="Net 30"
                                />
                                <p className="mt-1 text-xs text-gray-500">مثال: Net 30, Due on Receipt, COD</p>
                            </div>
                        </div>
                    </div>

                    {/* Notes */}
                    <div className="border-t pt-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            ملاحظات
                        </label>
                        <textarea
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            rows={3}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="ملاحظات إضافية..."
                        />
                    </div>

                    {/* Active Status */}
                    <div className="border-t pt-4">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={formData.isActive}
                                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                                className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                            />
                            <span className="text-sm font-medium text-gray-700">
                                شركة نشطة
                            </span>
                        </label>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-3 border-t pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                        >
                            إلغاء
                        </button>
                        <button
                            type="submit"
                            disabled={mutation.isPending}
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors flex items-center gap-2"
                        >
                            {mutation.isPending ? (
                                <>
                                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                                    جاري الحفظ...
                                </>
                            ) : (
                                <>
                                    <DollarSign className="w-5 h-5" />
                                    {isEdit ? 'حفظ التعديلات' : 'إضافة الشركة'}
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
