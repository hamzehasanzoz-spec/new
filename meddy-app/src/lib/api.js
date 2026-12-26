// api.js — عنوان موحّد لواجهات /api على الويب وداخل تطبيق Capacitor.
// على الويب نستخدم مساراً نسبياً (same-origin)؛ داخل التطبيق أصل WebView هو
// https://localhost لذلك يجب توجيه الطلبات إلى الموقع العام/الخادم عبر HTTPS.
import { getSiteOrigin, isNativePlatform } from './platform.js';

/** يقبل أصلاً مطلقاً http(s) أو مساراً نسبياً يبدأ بـ /، ويعيده بلا شرطة أخيرة. */
export function normalizeApiBase(raw) {
  if (typeof raw !== 'string') return '';
  const value = raw.trim().replace(/\/+$/, '');
  if (!value) return '';
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  if (!/^https?:\/\//i.test(value)) return '';
  try {
    const url = new URL(value);
    return url.origin === value ? value : `${url.origin}${value.slice(url.origin.length) || ''}`;
  } catch {
    return '';
  }
}

/** VITE_API_BASE_URL إن ضُبط. وصول مباشر للخاصية كي يستبدلها Vite. */
export function readConfiguredApiBase() {
  try {
    return normalizeApiBase(import.meta.env.VITE_API_BASE_URL);
  } catch {
    return '';
  }
}

/**
 * أصل طلبات API:
 * - VITE_API_BASE_URL إن وُجد (أي بيئة).
 * - داخل التطبيق: أصل الموقع العام (حيث تعمل دوال /api) إن لم يُضبط خادم منفصل.
 * - على الويب: سلسلة فارغة → مسار نسبي same-origin.
 */
export function resolveApiBase({
  native = isNativePlatform(),
  configured = readConfiguredApiBase(),
  siteOrigin = getSiteOrigin({ native }),
} = {}) {
  if (configured) return configured;
  return native ? siteOrigin : '';
}

/** يحوّل مسار /api/... إلى رابط كامل عند الحاجة (ويترك الروابط المطلقة كما هي). */
export function apiUrl(pathname, options = {}) {
  const path = String(pathname || '');
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('//')) return path;
  const clean = path.startsWith('/') ? path : `/${path}`;
  const base = resolveApiBase(options);
  return `${base}${clean}`;
}

/** هل الرابط المطلق خارج أصل الصفحة الحالية؟ (sendBeacon لا يدعم CORS preflight). */
export function isCrossOriginUrl(url, origin = globalThis?.location?.origin) {
  const raw = String(url || '');
  if (!/^https?:\/\//i.test(raw)) return false;
  let target;
  try {
    target = new URL(raw);
  } catch {
    return true;
  }
  if (!origin || origin === 'null') return true;
  try {
    return target.origin !== new URL(origin).origin;
  } catch {
    return true;
  }
}
