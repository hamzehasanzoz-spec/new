// supabaseLazy.js — تحميل عميل Supabase عند الحاجة فقط.
//
// لماذا؟ حزمة @supabase/supabase-js هي الأثقل بعد React، والزائر الجديد
// (شاشة الترحيب) لا يحتاجها أبداً. نفحص أولاً وجود جلسة محفوظة في المتصفح
// أو رابط استعادة كلمة المرور، ولا نستورد SDK إلا في هاتين الحالتين أو عند
// ضغط المستخدم على «تسجيل الدخول».
//
// لا نستورد ./supabase.js هنا استيراداً ثابتاً كي لا يعود SDK إلى الحزمة
// الأولية؛ الاستيراد ديناميكي داخل loadSupabase فقط.

let clientPromise = null;

/** يعيد عميل Supabase جاهزاً (ويشارك نفس الوعد بين كل المستدعين). */
export function loadSupabase() {
  if (!clientPromise) {
    clientPromise = import('./supabase.js')
      .then((mod) => mod.supabase)
      .catch((err) => {
        clientPromise = null; // اسمح بإعادة المحاولة بعد انقطاع مؤقت
        throw err;
      });
  }
  return clientPromise;
}

/** يعيد storage المتاح: صريحاً، أو localStorage، أو null. */
function pickStorage(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * هل يوجد رمز جلسة Supabase محفوظ في المتصفح؟
 * Supabase يخزّن المفتاح باسم `sb-<project-ref>-auth-token` (وأجزاءً
 * مرقّمة عند كبر الرمز: `.0`, `.1`…). نتحقق من وجود قيمة غير فارغة.
 */
export function hasStoredSession(storage) {
  const store = pickStorage(storage);
  if (!store) return false;
  try {
    const count = Number(store.length) || 0;
    for (let i = 0; i < count; i += 1) {
      const key = store.key(i);
      if (!key || !/^sb-.+-auth-token(\.\d+)?$/.test(key)) continue;
      const value = store.getItem(key);
      if (value && value !== 'null' && value !== '{}' && value !== '[]') return true;
    }
  } catch {}
  return false;
}

/**
 * هل فُتح التطبيق من رابط استعادة كلمة المرور؟
 * هذا يحتاج Supabase حتى لو لم تكن هناك جلسة محفوظة، لأن الرابط يحمل
 * رمزاً يجب تبادله قبل عرض شاشة كلمة المرور الجديدة.
 */
export function hasRecoveryLink(location) {
  const loc = location || (typeof window !== 'undefined' ? window.location : null);
  if (!loc) return false;
  const raw = `${loc.hash || ''}${loc.search || ''}`;
  return /[#?&]type=recovery/.test(raw);
}
