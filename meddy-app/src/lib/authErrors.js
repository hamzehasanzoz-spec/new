/**
 * رسائل مصادقة عربية واضحة بدل تمرير رسائل Supabase الإنجليزية.
 * دالة نقية قابلة للاختبار.
 */
export function authErrorMessage(err) {
  const raw = String(err?.message || err || '').toLowerCase();
  if (raw.includes('invalid login credentials')) return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.';
  if (raw.includes('email not confirmed')) return 'يرجى تأكيد بريدك الإلكتروني أولاً، ثم حاول تسجيل الدخول.';
  if (raw.includes('user already registered')) return 'هذا البريد الإلكتروني مسجّل بالفعل. جرّب تسجيل الدخول.';
  if (raw.includes('password should be at least')) return 'كلمة المرور قصيرة جداً؛ استخدم 6 أحرف على الأقل.';
  if (raw.includes('rate limit') || raw.includes('too many')) return 'محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم حاول مجدداً.';
  if (raw.includes('failed to fetch') || raw.includes('network') || raw.includes('load failed')) {
    return 'تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مجدداً.';
  }
  return 'تعذر إكمال العملية. تحقق من بياناتك وحاول مجدداً.';
}

export default authErrorMessage;
