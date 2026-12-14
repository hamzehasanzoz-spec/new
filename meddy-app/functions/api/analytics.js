// functions/api/analytics.js — مستقبل قياسات مجهولة (RUM + أحداث) ويخزّنها في Supabase.
// لا يقبل أي بيانات شخصية: الخادم يتحقق من الشكل والحجم ويقصّ الحقول في
// server/analyticsPayload.js، ويعود 204 بهدوء إذا لم تُضبط مفاتيح الخدمة
// (القياس أفضل جهد ولا يعطّل التطبيق).
import { envValue, methodNotAllowed } from '../../server/ai.js';
import { cleanAnalyticsRow } from '../../server/analyticsPayload.js';

const MAX_BODY = 8192;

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

  const row = cleanAnalyticsRow(body);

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
