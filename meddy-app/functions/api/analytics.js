// functions/api/analytics.js — مستقبل قياسات مجهولة (RUM + أحداث) ويخزّنها في Supabase.
// لا يقبل أي بيانات شخصية: الخادم يتحقق من الشكل والحجم ويقصّ الحقول،
// ويعود 204 بهدوء إذا لم تُضبط مفاتيح الخدمة (القياس أفضل جهد ولا يعطّل التطبيق).
import { envValue, methodNotAllowed } from '../../server/ai.js';

const MAX_BODY = 8192;
const MAX_EVENTS = 50;
const MAX_STRING = 120;

function str(value, max = MAX_STRING) {
  return typeof value === 'string' ? value.slice(0, max) : '';
}

function plainObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function cleanEvents(events) {
  if (!Array.isArray(events)) return [];
  return events
    .slice(0, MAX_EVENTS)
    .map((event) => {
      const item = plainObject(event);
      return {
        n: str(item.n, 40),
        p: plainObject(item.p),
        t: Number.isFinite(item.t) ? item.t : Date.now(),
      };
    })
    .filter((event) => event.n);
}

export async function onRequestPost({ request, env }) {
  const raw = await request.text();
  if (!raw) return new Response(null, { status: 400 });
  if (raw.length > MAX_BODY) return new Response(null, { status: 413 });

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || typeof body !== 'object') return new Response(null, { status: 400 });

  const supabaseUrl = envValue(env, 'SUPABASE_URL', 'VITE_SUPABASE_URL');
  const serviceKey = envValue(env, 'SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return new Response(null, { status: 204 });

  const row = {
    session_id: str(body.sid, 64),
    path: str(body.path),
    vitals: plainObject(body.vitals),
    events: cleanEvents(body.events),
    meta: plainObject(body.meta),
  };

  try {
    await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/analytics_events`, {
      method: 'POST',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
  } catch {
    // تجاهل — لا نعيد المحاولة على بيانات القياس
  }

  return new Response(null, { status: 204 });
}

export function onRequest() {
  return methodNotAllowed('POST');
}
