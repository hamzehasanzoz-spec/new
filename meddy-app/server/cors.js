// cors.js — سياسة CORS موحّدة لدوال /api (Cloudflare Pages Functions).
// تسمح فقط بأصل الموقع الرسمي وأصول تطبيق Capacitor الأصلية (أو قائمة CORS_ORIGINS).
// الطلبات من نفس الأصل لا تحتاج CORS لكن نضيف الرؤوس عند وجود Origin مطابق.

export const NATIVE_APP_ORIGINS = ['https://localhost', 'capacitor://localhost'];
export const CORS_METHODS = 'GET, POST, OPTIONS';
export const CORS_HEADERS = 'Authorization, Content-Type';
export const CORS_EXPOSE_HEADERS = 'X-Provider, X-Model';
const MAX_AGE_SEC = '86400';

/** يطبّع أصلاً واحداً ويقبل http(s) أو مخطط Capacitor المحلي فقط. */
export function normalizeCorsOrigin(raw) {
  if (typeof raw !== 'string') return '';
  const value = raw.trim().replace(/\/+$/, '');
  if (!value) return '';
  if (/^https?:\/\/[^/\s]+$/i.test(value)) {
    try {
      return new URL(value).origin.toLowerCase();
    } catch {
      return '';
    }
  }
  if (/^capacitor:\/\/localhost$/i.test(value)) return 'capacitor://localhost';
  return '';
}

function splitList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  return value.split(/[,\s]+/);
}

/** قائمة الأصول المسموحة من SITE_URL وCORS_ORIGINS + أصول التطبيق الأصلي. */
export function allowedCorsOrigins(env = {}) {
  const allowed = new Set(NATIVE_APP_ORIGINS);
  const site = normalizeCorsOrigin(env?.SITE_URL);
  if (site) allowed.add(site);
  for (const item of splitList(env?.CORS_ORIGINS)) {
    const origin = normalizeCorsOrigin(item);
    if (origin) allowed.add(origin);
  }
  return [...allowed];
}

function requestOwnOrigin(request) {
  try {
    const url = new URL(request.url);
    return /^https?:$/.test(url.protocol) ? url.origin.toLowerCase() : '';
  } catch {
    return '';
  }
}

/** هل يُسمح لهذا الأصل بقراءة استجابة /api؟ */
export function isCorsOriginAllowed(origin, request, env = {}) {
  const normalized = normalizeCorsOrigin(origin);
  if (!normalized) return false;
  if (normalized === requestOwnOrigin(request)) return true;
  const site = normalizeCorsOrigin(env?.SITE_URL);
  if (site && normalized === site) return true;
  return allowedCorsOrigins(env).includes(normalized);
}

/** رؤوس CORS للاستجابة العادية (Vary: Origin دائماً كي لا تختلط الكاشات). */
export function corsHeaders(request, env = {}) {
  const headers = { Vary: 'Origin' };
  const origin = request?.headers?.get?.('origin');
  if (!origin) return headers;
  if (!isCorsOriginAllowed(origin, request, env)) return headers;
  headers['Access-Control-Allow-Origin'] = normalizeCorsOrigin(origin);
  headers['Access-Control-Expose-Headers'] = CORS_EXPOSE_HEADERS;
  return headers;
}

function jsonError(error, status, extraHeaders = {}) {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

/** رد preflight لطلبات OPTIONS. */
export function preflight(request, env = {}) {
  const origin = request?.headers?.get?.('origin');
  if (!origin) {
    return new Response(null, { status: 204, headers: { Allow: CORS_METHODS } });
  }
  if (!isCorsOriginAllowed(origin, request, env)) {
    return jsonError('Origin not allowed', 403, { Vary: 'Origin' });
  }
  return new Response(null, {
    status: 204,
    headers: {
      Vary: 'Origin',
      'Access-Control-Allow-Origin': normalizeCorsOrigin(origin),
      'Access-Control-Allow-Methods': CORS_METHODS,
      'Access-Control-Allow-Headers': CORS_HEADERS,
      'Access-Control-Expose-Headers': CORS_EXPOSE_HEADERS,
      'Access-Control-Max-Age': MAX_AGE_SEC,
      Allow: CORS_METHODS,
    },
  });
}

/**
 * يضيف رؤوس CORS إلى أي Response (بما فيها البث SSE) دون استهلاك الجسم.
 * إن لم يوجد Origin أو لم يكن مسموحاً نعيد الاستجابة كما هي مع Vary: Origin.
 */
export function withCors(response, request, env = {}) {
  if (!response || typeof response !== 'object') return response;
  const headers = new Headers(response.headers);
  const extra = corsHeaders(request, env);
  for (const [name, value] of Object.entries(extra)) {
    if (name === 'Vary' && headers.has('Vary')) {
      const existing = headers.get('Vary') || '';
      if (!existing.toLowerCase().split(/\s*,\s*/).includes('origin')) {
        headers.set('Vary', `${existing}, Origin`);
      }
    } else {
      headers.set(name, value);
    }
  }
  const nullBody = response.body === null || response.status === 204 || response.status === 304;
  return new Response(nullBody ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
