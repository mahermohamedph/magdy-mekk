-- Migration: تحديث نظام طريقة الدفع في الحجوزات
-- Date: 2025-10-02
-- Description: تغيير paymentMethod من TEXT إلى paymentMethodId INTEGER للربط بجدول payment_methods

-- 1. إنشاء عمود جديد
ALTER TABLE bookings ADD COLUMN payment_method_id INTEGER REFERENCES payment_methods(id);

-- 2. نقل البيانات القديمة (ربط تلقائي بناءً على النوع)
UPDATE bookings 
SET payment_method_id = (
  SELECT id FROM payment_methods 
  WHERE type = bookings.payment_method 
  AND is_primary = 1 
  LIMIT 1
)
WHERE payment_method IS NOT NULL;

-- 3. إذا لم يوجد ربط، استخدم الحساب الرئيسي الأول
UPDATE bookings 
SET payment_method_id = (
  SELECT id FROM payment_methods 
  WHERE is_primary = 1 
  LIMIT 1
)
WHERE payment_method_id IS NULL;

-- 4. حذف العمود القديم (بعد التأكد من نقل البيانات)
-- SQLite لا يدعم DROP COLUMN مباشرة، لذا نحتفظ به للتوافقية
-- ALTER TABLE bookings DROP COLUMN payment_method;

-- 5. إضافة index للأداء
CREATE INDEX IF NOT EXISTS idx_bookings_payment_method_id ON bookings(payment_method_id);

-- 6. تحديث timestamps
UPDATE bookings SET updated_at = CURRENT_TIMESTAMP WHERE payment_method_id IS NOT NULL;

