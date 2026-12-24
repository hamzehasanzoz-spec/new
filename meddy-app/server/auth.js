// server/auth.js — التحقق الفعلي من جلسة Supabase قبل أي عمل مدفوع.
//
// لماذا؟ فكّ ترميز JWT محلياً (decode) لا يثبت أن التوكن صادر عن Supabase؛
// أي شخص يستطيع كتابة توكن بـ sub عشوائي وتجاوز حدود المعدل أو استهلاك الذكاء
// الاصطناعي. هنا نسأل Supabase Auth مباشرة (/auth/v1/user) ونثق فقط بردّه.
//
// لا يستخدم Node APIs (Buffer/process) كي يعمل كما هو على Workers وNode.
import { envValue } from './ai.js';

const USER_ENDPOINT = '/auth/v1/user';
const VERIFY_TIMEOUT_MS = 5000;

export const AUTH_ERRORS = {
  missing: 'سجّل الدخول أولاً.',
  invalid: 'انتهت الجلسة. سجّل الدخول من جديد.',
  unavailable: 'تعذّر التحقق من الحساب حالياً. أعد المحاولة.',
  misconfigured: 'إعداد التحقق من الحساب غير مكتمل على الخادم.',
};

/** إعدادات Supabase Auth من بيئة الدالة (أسماء الخادم أو أسماء Vite نفسها). */
export function supabaseAuthConfig(env) {
  const url = envValue(env, 'SUPABASE_URL', 'VITE_SUPABASE_URL').replace(/\/+$/, '');
  const key = envValue(
    env,
    'SUPABASE_ANON_KEY',
    'VITE_SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
  );
  if (!url || !key) return null;
  return { url, key };
}

/** فحص شكلي سريع فقط: لا نثق بمحتوى التوكن، نرفض غير الثلاثي قبل الشبكة. */
export function looksLikeJwt(token) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  return parts.length === 3 && parts.every((part) => part.length > 0);
}

/**
 * يتحقق من توكن الوصول لدى Supabase Auth.
 * يعيد { ok: true, user: { id, email } } أو { ok: false, status, error }.
 * لا يرمي أبداً: يفصل بين توكن غير صالح (401) وتعذّر التحقق (503).
 */
export async function verifyAccessToken({ env, token, fetchImpl = fetch }) {
  if (!token) return { ok: false, status: 401, error: AUTH_ERRORS.missing };
  if (!looksLikeJwt(token)) return { ok: false, status: 401, error: AUTH_ERRORS.invalid };

  const config = supabaseAuthConfig(env);
  if (!config) return { ok: false, status: 503, error: AUTH_ERRORS.misconfigured };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS);
  try {
    const response = await fetchImpl(`${config.url}${USER_ENDPOINT}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: config.key,
      },
      signal: controller.signal,
    });

    if (response.status === 401 || response.status === 403) {
      return { ok: false, status: 401, error: AUTH_ERRORS.invalid };
    }
    if (!response.ok) {
      return { ok: false, status: 503, error: AUTH_ERRORS.unavailable };
    }

    const user = await response.json().catch(() => null);
    if (!user || typeof user.id !== 'string' || !user.id.trim()) {
      return { ok: false, status: 401, error: AUTH_ERRORS.invalid };
    }
    return {
      ok: true,
      user: {
        id: user.id.trim(),
        email: typeof user.email === 'string' ? user.email : null,
      },
    };
  } catch {
    return { ok: false, status: 503, error: AUTH_ERRORS.unavailable };
  } finally {
    clearTimeout(timer);
  }
}
