import { useState } from 'react';
import { X, Plus } from 'lucide-react';

interface AddLeadModalProps {
  onClose: () => void;
  onSubmit: (data: any) => void;
  isPending: boolean;
}

export const AddLeadModal = ({ onClose, onSubmit, isPending }: AddLeadModalProps) => {
  const [formData, setFormData] = useState({
    name: '',
    phone1: '',
    phone2: '',
    email: '',
    source: 'facebook',
    priority: 'medium',
    notes: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone1) {
      alert('الاسم والهاتف مطلوبان');
      return;
    }
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl">
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-6 rounded-t-2xl flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Plus className="w-7 h-7" />
              إضافة عميل محتمل جديد
            </h2>
            <p className="text-purple-100 mt-1">أدخل بيانات العميل</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold mb-2">الاسم *</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 border-2 rounded-xl"
                placeholder="اسم العميل"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">الهاتف 1 *</label>
              <input
                type="tel"
                required
                value={formData.phone1}
                onChange={(e) => setFormData({ ...formData, phone1: e.target.value })}
                className="w-full px-4 py-3 border-2 rounded-xl"
                placeholder="01xxxxxxxxx"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">الهاتف 2</label>
              <input
                type="tel"
                value={formData.phone2}
                onChange={(e) => setFormData({ ...formData, phone2: e.target.value })}
                className="w-full px-4 py-3 border-2 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">البريد الإلكتروني</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 border-2 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">المصدر *</label>
              <select
                value={formData.source}
                onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                className="w-full px-4 py-3 border-2 rounded-xl"
              >
                <option value="facebook">فيسبوك</option>
                <option value="instagram">إنستجرام</option>
                <option value="website">الموقع</option>
                <option value="referral">إحالة</option>
                <option value="phone_call">مكالمة</option>
                <option value="walk_in">زيارة</option>
                <option value="other">أخرى</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-bold mb-2">الأولوية</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-4 py-3 border-2 rounded-xl"
              >
                <option value="low">منخفضة</option>
                <option value="medium">متوسطة</option>
                <option value="high">عالية</option>
                <option value="urgent">عاجل</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold mb-2">ملاحظات</label>
            <textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-3 border-2 rounded-xl resize-none"
            />
          </div>
          <div className="flex gap-3 pt-4 border-t">
            <button type="button" onClick={onClose} className="flex-1 px-6 py-3 border-2 rounded-xl hover:bg-gray-50 font-bold">إلغاء</button>
            <button type="submit" disabled={isPending} className="flex-1 px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50 font-bold">
              {isPending ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
