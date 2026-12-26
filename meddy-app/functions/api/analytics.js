// functions/api/analytics.js — مستقبل قياسات مجهولة (RUM + أحداث) ويخزّنها في Supabase.
// لا يقبل أي بيانات شخصية: الخادم يتحقق من الشكل والحجم ويقصّ الحقول في
// server/analyticsPayload.js، ويطبّق حدّاً للمعدل حسب IP، ويعود 204 بهدوء إذا لم
// تُضبط مفاتيح الخدمة (القياس أفضل جهد ولا يعطّل التطبيق).
import { envValue, methodNotAllowed } from '../../server/ai.js';
import { cleanAnalyticsRow } from '../../server/analyticsPayload.js';
import { preflight, withCors } from '../../server/cors.js';
import { enforceRateLimit } from '../../server/rateLimit.js';

const MAX_BODY = 8192;

/** حدّ عام للـ IP الواحد: دفعة قياس واحدة عند إخفاء الصفحة لا تقترب منه. */
export const ANALYTICS_RATE_LIMIT = { limit: 60, windowSec: 60 };

async function handlePost({ request, env }) {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_BODY) {
    return new Response(null, { status: 413 });
  }

  const limited = await enforceRateLimit({ request, env, preset: ANALYTICS_RATE_LIMIT });
  if (limited) return limited;

  let buffer;
  try {
    buffer = await request.arrayBuffer();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!buffer || buffer.byteLength === 0) return new Response(null, { status: 400 });
  if (buffer.byteLength > MAX_BODY) return new Response(null, { status: 413 });

  let body;
  try {
    body = JSON.parse(new TextDecoder().decode(buffer));
  } catch {
    return new Response(null, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return new Response(null, { status: 400 });
  }

  const row = cleanAnalyticsRow(body);
  // بلا معرّف جلسة صالح لا قيمة قمعية للصف: نتجاهله بهدوء بلا كتابة.
  if (!row.session_id) return new Response(null, { status: 204 });

  const supabaseUrl = envValue(env, 'SUPABASE_URL', 'VITE_SUPABASE_URL');
  const serviceKey = envValue(env, 'SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) return new Response(null, { status: 204 });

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

export async function onRequestPost(context) {
  const { request, env } = context || {};
  return withCors(await handlePost({ request, env }), request, env);
}

export function onRequestOptions({ request, env } = {}) {
  return preflight(request, env);
}

export function onRequest() {
  return methodNotAllowed('POST');
}
