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

export function cleanEvents(events, now = Date.now()) {
  if (!Array.isArray(events)) return [];
  return events
    .slice(0, MAX_EVENTS)
    .map((event) => {
      const item = event && typeof event === 'object' && !Array.isArray(event) ? event : {};
      return {
        n: str(item.n, 40),
        p: cleanProps(item.p),
        t: Number.isFinite(item.t) ? item.t : now,
      };
    })
    .filter((event) => event.n);
}

/** يحوّل جسم الطلب إلى صف جاهز لجدول analytics_events. */
export function cleanAnalyticsRow(body, now = Date.now()) {
  const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  return {
    session_id: str(source.sid, MAX_SESSION_ID),
    path: str(source.path),
    vitals: cleanProps(source.vitals),
    events: cleanEvents(source.events, now),
    meta: cleanProps(source.meta),
  };
}
