// server/analyticsPayload.js — تنظيف حمولة القياس على الحافة.
//
// العميل ينظّف خصائصه قبل الإرسال، لكن الخادم لا يثق بعميل: أي طلب مباشر
// كان يستطيع دسّ كائنات متداخلة أو نصوص طويلة أو مئات الأحداث في صف واحد.
// هنا تتحوّل الحمولة إلى شكل ثابت معروف: أرقام ومنطقيات ونصوص قصيرة فقط،
// بلا مفاتيح متداخلة، وبحد أقصى للأحداث والخصائص.

export const MAX_EVENTS = 50;
export const MAX_PROPS = 12;
export const MAX_PROP_LEN = 80;
export const MAX_STRING = 120;
export const MAX_SESSION_ID = 64;
export const MAX_EVENT_SKEW_MS = 5 * 60 * 1000;

// معرّف الجلسة العشوائي من العميل: UUID أو سلسلة base36/hex قصيرة على الأكثر.
export const SESSION_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
// أسماء الأحداث snake_case/kebab-case فقط (مثل session_start).
export const EVENT_NAME_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/i;
// مسارات التطبيق النسبية فقط (تبدأ بـ / وبلا استعلام أو رمز تجزئة).
export const PATH_RE = /^\/[A-Za-z0-9/_\-.~%]{0,119}$/;

function str(value, max = MAX_STRING) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function primitives(value) {
  const out = {};
  let kept = 0;
  for (const [key, item] of Object.entries(value)) {
    if (kept >= MAX_PROPS) break;
    const name = str(key, 40);
    if (!name) continue;
    if (typeof item === 'number') {
      if (!Number.isFinite(item)) continue;
      out[name] = item;
    } else if (typeof item === 'boolean') {
      out[name] = item;
    } else if (typeof item === 'string') {
      out[name] = item.slice(0, MAX_PROP_LEN);
    } else {
      continue;
    }
    kept += 1;
  }
  return out;
}

export function cleanProps(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? primitives(value) : {};
}

/** معرّف جلسة صالح فقط، وإلا سلسلة فارغة (يرفض المستقبل الصف). */
export function cleanSessionId(value) {
  return typeof value === 'string' && SESSION_ID_RE.test(value) ? value : '';
}

/** مسار محلي آمن، وإلا سلسلة فارغة. */
export function cleanPath(value) {
  if (typeof value !== 'string') return '';
  const path = value.trim();
  // //evil.test رابط بروتوكول نسبي لا مسار تطبيق محلي.
  if (path.startsWith('//')) return '';
  return PATH_RE.test(path) ? path : '';
}

/**
 * وقت الحدث: نثق بوقت العميل ضمن نافذة ±5 دقائق فقط، وإلا نستخدم وقت الخادم.
 * يمنع تزوير تواريخ القمع أو حقن أحداث بمستقبل/ماضٍ بعيد.
 */
export function cleanEventTime(value, now = Date.now()) {
  if (!Number.isFinite(value)) return now;
  return Math.abs(value - now) <= MAX_EVENT_SKEW_MS ? Math.floor(value) : now;
}

export function cleanEvents(events, now = Date.now()) {
  if (!Array.isArray(events)) return [];
  return events
    .slice(0, MAX_EVENTS)
    .map((event) => {
      const item = event && typeof event === 'object' && !Array.isArray(event) ? event : {};
      const name = str(item.n, 40);
      return {
        n: EVENT_NAME_RE.test(name) ? name : '',
        p: cleanProps(item.p),
        t: cleanEventTime(item.t, now),
      };
    })
    .filter((event) => event.n);
}

/** يحوّل جسم الطلب إلى صف جاهز لجدول analytics_events. */
export function cleanAnalyticsRow(body, now = Date.now()) {
  const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  return {
    session_id: cleanSessionId(source.sid),
    path: cleanPath(source.path),
    vitals: cleanProps(source.vitals),
    events: cleanEvents(source.events, now),
    meta: cleanProps(source.meta),
  };
}
