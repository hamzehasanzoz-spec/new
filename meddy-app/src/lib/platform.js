// platform.js — تمييز بيئة التشغيل (ويب / تطبيق Capacitor) وعنوان الموقع العام.
// لا نستورد @capacitor/core هنا كي لا تدخل أي حزمة أصلية في حزمة الويب الأولية.
// Capacitor يحقن window.Capacitor قبل تشغيل التطبيق في WebView.

export const FALLBACK_SITE_ORIGIN = 'https://meddy-buddy.pages.dev';

/** يقبل أصل http(s) صالحاً بلا مسار ولا شرطة أخيرة، وإلا null. */
export function normalizeSiteOrigin(raw) {
  if (typeof raw !== 'string') return null;
  const value = raw.trim().replace(/\/+$/, '');
  if (!/^https?:\/\/[^/\s]+$/i.test(value)) return null;
  try {
    const url = new URL(value);
    return url.origin === value ? value : null;
  } catch {
    return null;
  }
}

/** VITE_SITE_URL إن ضُبط وكان صالحاً. وصول مباشر للخاصية كي يستبدلها Vite. */
export function readConfiguredSiteOrigin() {
  try {
    return normalizeSiteOrigin(import.meta.env.VITE_SITE_URL);
  } catch {
    return null;
  }
}

/** هل نعمل داخل تطبيق Capacitor الأصلي؟ */
export function isNativePlatform(scope = globalThis) {
  const cap = scope?.Capacitor;
  if (!cap || typeof cap.isNativePlatform !== 'function') return false;
  try {
    return !!cap.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * أصل الموقع العام للمشاركة وروابط البريد.
 * - على الويب: أصل الصفحة الحالية (يعمل على النطاق المخصص وPages وlocalhost).
 * - داخل التطبيق: أصل WebView هو https://localhost وليس موقعاً حقيقياً،
 *   لذلك نستخدم VITE_SITE_URL أو النطاق الافتراضي المؤقت.
 */
export function getSiteOrigin({
  native = isNativePlatform(),
  scope = globalThis,
  configured = readConfiguredSiteOrigin(),
} = {}) {
  if (native) return configured || FALLBACK_SITE_ORIGIN;
  try {
    const origin = normalizeSiteOrigin(scope?.location?.origin);
    if (origin && /^https?:\/\//i.test(origin)) return origin;
  } catch {}
  return configured || FALLBACK_SITE_ORIGIN;
}

/** يبني رابطاً مطلقاً على الموقع العام (يقبل مساراً مثل /privacy.html). */
export function siteUrl(pathname = '/', options = {}) {
  const origin = getSiteOrigin(options);
  const raw = String(pathname || '/').trim();
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${origin}${raw.startsWith('/') ? raw : `/${raw}`}`;
}
