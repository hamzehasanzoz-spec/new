// passwords.js — قواعد كلمة المرور في مكان واحد، قابلة للاختبار.
export const MIN_PASSWORD = 6;

/**
 * يتحقق من كلمة مرور جديدة وتأكيدها.
 * @returns {''|'short'|'mismatch'} رمز الخطأ (فارغ = صالح)
 */
export function validateNewPassword(password, confirm) {
  const pw = String(password || '');
  if (pw.length < MIN_PASSWORD) return 'short';
  if (pw !== String(confirm || '')) return 'mismatch';
  return '';
}

/** هل يبدو البريد صالحاً بما يكفي لطلب الاستعادة؟ */
export function looksLikeEmail(value) {
  const email = String(value || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}
