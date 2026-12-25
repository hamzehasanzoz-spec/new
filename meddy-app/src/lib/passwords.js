// passwords.js — قواعد كلمة المرور في مكان واحد، قابلة للاختبار.
export const MIN_PASSWORD = 8;

// أنماط شائعة وسهلة التخمين: حرف واحد مكرر أو سلاسل متتالية معروفة.
const WEAK_PATTERNS = [
  /^(.)\1+$/,
  /^(?:01234567|12345678|23456789|98765432|87654321)/,
  /^(?:password|passw0rd|welcome|letmein|iloveyou|admin123|abc12345|qwertyui|asdfghjk|zxcvbnm|abcdefgh)/i,
];

/** هل كلمة المرور طويلة بما يكفي لكنها سهلة التخمين؟ */
export function isWeakPassword(password) {
  const pw = String(password || '');
  return WEAK_PATTERNS.some((pattern) => pattern.test(pw));
}

/**
 * يتحقق من كلمة مرور جديدة وتأكيدها.
 * @returns {''|'short'|'weak'|'mismatch'} رمز الخطأ (فارغ = صالح)
 */
export function validateNewPassword(password, confirm) {
  const pw = String(password || '');
  if (pw.length < MIN_PASSWORD) return 'short';
  if (isWeakPassword(pw)) return 'weak';
  if (pw !== String(confirm || '')) return 'mismatch';
  return '';
}

/** هل يبدو البريد صالحاً بما يكفي لطلب الاستعادة؟ */
export function looksLikeEmail(value) {
  const email = String(value || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}
