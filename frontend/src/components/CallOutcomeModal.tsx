import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import {
  PhoneCall,
  XCircle,
  CheckCircle,
  Building2,
  AlertCircle,
  Calendar,
  Clock,
} from 'lucide-react';
import dayjs from 'dayjs';

interface CallOutcomeModalProps {
  lead: any;
  onClose: () => void;
  onSubmit: (data: any) => void;
  isPending: boolean;
}

export const CallOutcomeModal = ({ lead, onClose, onSubmit, isPending }: CallOutcomeModalProps) => {
  const [outcome, setOutcome] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [nextActionDate, setNextActionDate] = useState('');
  const [nextActionTime, setNextActionTime] = useState('');
  const [bookingId, setBookingId] = useState<string>('');
  const [callDuration, setCallDuration] = useState<string>('');


  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!outcome) {
      toast.error('يرجى اختيار نتيجة المكالمة');
      return;
    }

    if ((outcome === 'call_later' || outcome === 'will_visit_office') && !nextActionDate) {
      toast.error('يرجى تحديد موعد الإجراء التالي');
      return;
    }

    onSubmit({
      callOutcome: outcome,
      callNotes: notes,
      nextActionDate: nextActionDate || null,
      nextActionTime: nextActionTime || null,
      bookingId: bookingId || null,
      callDuration: callDuration ? parseInt(callDuration) : null,
    });
  };

  const outcomeOptions = [
    { value: 'booked', label: '✅ تم الحجز', color: 'green', icon: CheckCircle },
    { value: 'will_visit_office', label: '🏢 سيزور المكتب', color: 'blue', icon: Building2 },
    { value: 'call_later', label: '📞 مكالمة لاحقة', color: 'yellow', icon: PhoneCall },
    { value: 'no_answer', label: '❌ لم يرد', color: 'orange', icon: XCircle },
    { value: 'not_interested', label: '🚫 غير مهتم', color: 'red', icon: AlertCircle },
    { value: 'wrong_number', label: '⚠️ رقم خاطئ', color: 'gray', icon: XCircle },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <PhoneCall className="w-7 h-7" />
                تسجيل نتيجة المكالمة
              </h2>
              <p className="text-indigo-100 mt-1">العميل: {lead.lead?.name}</p>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-lg">
              <XCircle className="w-6 h-6" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Outcome Selection */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-3">
              ما هي نتيجة المكالمة؟ <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              {outcomeOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setOutcome(option.value)}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${
                      outcome === option.value
                        ? 'border-indigo-600 bg-indigo-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-bold">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Next Action */}
          {(outcome === 'call_later' || outcome === 'will_visit_office') && (
            <div className="bg-yellow-50 p-4 rounded-xl border-2 border-yellow-200">
              <h4 className="font-bold text-yellow-800 mb-3">حدد موعد الإجراء التالي</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold mb-2">التاريخ *</label>
                  <input
                    type="date"
                    required
                    value={nextActionDate}
                    onChange={(e) => setNextActionDate(e.target.value)}
                    min={dayjs().format('YYYY-MM-DD')}
                    className="w-full px-4 py-2 border-2 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold mb-2">الوقت</label>
                  <input
                    type="time"
                    value={nextActionTime}
                    onChange={(e) => setNextActionTime(e.target.value)}
                    className="w-full px-4 py-2 border-2 rounded-lg"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Booking ID - if booked */}
          {outcome === 'booked' && (
            <div className="bg-green-50 p-4 rounded-xl border-2 border-green-200">
              <h4 className="font-bold text-green-800 mb-3">معلومات الحجز</h4>
              <div>
                <label className="block text-sm font-bold mb-2">رقم الحجز (اختياري)</label>
                <input
                  type="text"
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  placeholder="أدخل رقم الحجز إذا كان متاحاً"
                  className="w-full px-4 py-2 border-2 rounded-lg"
                />
              </div>
            </div>
          )}

          {/* Call Duration */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">مدة المكالمة (بالثواني)</label>
            <input
              type="number"
              value={callDuration}
              onChange={(e) => setCallDuration(e.target.value)}
              placeholder="مثال: 120 (دقيقتين)"
              min="0"
              className="w-full px-4 py-2 border-2 rounded-lg"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">ملاحظات المكالمة</label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اكتب ملاحظاتك... (مثال: العميل مهتم بالحجز، سيتصل لاحقاً، إلخ)"
              className="w-full px-4 py-3 border-2 rounded-xl resize-none"
            />
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 font-bold"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 font-bold"
            >
              {isPending ? 'جاري الحفظ...' : 'حفظ النتيجة'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
