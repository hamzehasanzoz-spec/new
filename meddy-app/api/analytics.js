// api/analytics.js — مستقبل قياسات مجهولة (RUM + أحداث) ويخزّنها في Supabase.
// لا يقبل أي بيانات شخصية: الخادم يتحقق من الشكل والحجم ويقصّ الحقول.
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
  return events.slice(0, MAX_EVENTS).map((event) => {
    const e = plainObject(event);
    return {
      n: str(e.n, 40),
      p: plainObject(e.p),
      t: Number.isFinite(e.t) ? e.t : Date.now(),
    };
  }).filter((e) => e.n);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).end();
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).end();
  }
  if (!body || typeof body !== 'object') return res.status(400).end();
  if (JSON.stringify(body).length > MAX_BODY) return res.status(413).end();

  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // بلا مفاتيح خدمة: نتجاهل بهدوء (القياس أفضل جهد ولا يعطّل التطبيق)
  if (!url || !key) return res.status(204).end();

  const row = {
    session_id: str(body.sid, 64),
    path: str(body.path),
    vitals: plainObject(body.vitals),
    events: cleanEvents(body.events),
    meta: plainObject(body.meta),
  };

  try {
    await fetch(`${url.replace(/\/$/, '')}/rest/v1/analytics_events`, {
      method: 'POST',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(row),
    });
  } catch {
    // تجاهل — لن يُعاد المحاولة على بيانات القياس
  }

  return res.status(204).end();
}
