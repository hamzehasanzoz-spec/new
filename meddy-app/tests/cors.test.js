import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  NATIVE_APP_ORIGINS,
  allowedCorsOrigins,
  normalizeCorsOrigin,
  isCorsOriginAllowed,
  corsHeaders,
  preflight,
  withCors,
} from '../server/cors.js';
import { onRequestGet as healthGet, onRequestOptions as healthOptions } from '../functions/api/health.js';
import { onRequestOptions as analyticsOptions } from '../functions/api/analytics.js';
import { onRequestPost as quizPost, onRequestOptions as quizOptions } from '../functions/api/generate-quiz.js';
import { onRequestPost as coachPost, onRequestOptions as coachOptions } from '../functions/api/langgraph.js';
import { onRequestOptions as ingestOptions } from '../functions/api/ingest-document.js';
import { onRequestOptions as adminOptions } from '../functions/api/admin-delete-user.js';

const SITE = 'https://meddy.app';

function request(url, { method = 'GET', origin, headers = {} } = {}) {
  const h = { ...headers };
  if (origin) h.Origin = origin;
  return new Request(url, { method, headers: h });
}

/* ── قواعد الأصول ─────────────────────────────────────────────────────────── */
test('normalizeCorsOrigin يطبّع http(s) ويقبل مخطط Capacitor المحلي فقط', () => {
  assert.equal(normalizeCorsOrigin('https://Meddy.App/'), 'https://meddy.app');
  assert.equal(normalizeCorsOrigin(' capacitor://localhost '), 'capacitor://localhost');
  assert.equal(normalizeCorsOrigin('https://localhost/'), 'https://localhost');
  assert.equal(normalizeCorsOrigin('capacitor://evil'), '');
  assert.equal(normalizeCorsOrigin('https://meddy.app/path'), '');
  assert.equal(normalizeCorsOrigin(null), '');
});

test('allowedCorsOrigins يضم أصلي التطبيق وSITE_URL وCORS_ORIGINS', () => {
  const origins = allowedCorsOrigins({
    SITE_URL: `${SITE}/`,
    CORS_ORIGINS: 'https://preview.meddy.app, capacitor://localhost, not-a-url',
  });
  for (const origin of NATIVE_APP_ORIGINS) assert.ok(origins.includes(origin), origin);
  assert.ok(origins.includes(SITE));
  assert.ok(origins.includes('https://preview.meddy.app'));
  assert.equal(origins.includes('not-a-url'), false);
});

test('isCorsOriginAllowed: نفس الأصل والأصل المعتمد وأصل التطبيق فقط', () => {
  const env = { SITE_URL: SITE };
  const req = request('https://meddy-buddy.pages.dev/api/health', { origin: SITE });
  assert.equal(isCorsOriginAllowed('https://meddy-buddy.pages.dev', req, {}), true, 'نفس أصل الطلب');
  assert.equal(isCorsOriginAllowed(SITE, req, env), true, 'SITE_URL');
  assert.equal(isCorsOriginAllowed('https://localhost', req, env), true, 'WebView أندرويد');
  assert.equal(isCorsOriginAllowed('capacitor://localhost', req, env), true, 'WebView iOS');
  assert.equal(isCorsOriginAllowed('https://evil.test', req, env), false);
  assert.equal(isCorsOriginAllowed('null', req, env), false);
  assert.equal(isCorsOriginAllowed('', req, env), false);
});

/* ── preflight ────────────────────────────────────────────────────────────── */
test('preflight يعيد 204 برؤوس CORS للأصل المسموح', async () => {
  const res = preflight(request('https://meddy-buddy.pages.dev/api/health', {
    method: 'OPTIONS',
    origin: 'https://localhost',
    headers: { 'Access-Control-Request-Method': 'POST' },
  }), {});
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://localhost');
  assert.equal(res.headers.get('Access-Control-Allow-Methods'), 'GET, POST, OPTIONS');
  assert.match(res.headers.get('Access-Control-Allow-Headers'), /Authorization/);
  assert.match(res.headers.get('Access-Control-Allow-Headers'), /Content-Type/);
  assert.equal(res.headers.get('Access-Control-Max-Age'), '86400');
  assert.match(res.headers.get('Vary'), /Origin/);
});

test('preflight يرفض الأصل غير المسموح بـ 403 بلا Access-Control-Allow-Origin', async () => {
  const res = preflight(request('https://meddy-buddy.pages.dev/api/health', {
    method: 'OPTIONS', origin: 'https://evil.test',
  }), {});
  assert.equal(res.status, 403);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
  assert.match(res.headers.get('Vary'), /Origin/);
  assert.match(res.headers.get('Content-Type'), /application\/json/);
});

test('preflight بلا Origin يعيد 204 مع Allow', () => {
  const res = preflight(request('https://meddy-buddy.pages.dev/api/health', { method: 'OPTIONS' }), {});
  assert.equal(res.status, 204);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), null);
  assert.match(res.headers.get('Allow'), /POST/);
});

/* ── withCors ─────────────────────────────────────────────────────────────── */
test('withCors يضيف الرؤوس للأصل المسموح ويحافظ على الجسم والحالة', async () => {
  const original = new Response(JSON.stringify({ ok: true }), {
    status: 201,
    headers: { 'Content-Type': 'application/json', Vary: 'Accept-Encoding' },
  });
  const wrapped = withCors(original, request('https://meddy-buddy.pages.dev/api/x', {
    origin: 'https://localhost',
  }), {});
  assert.equal(wrapped.status, 201);
  assert.equal(wrapped.headers.get('Access-Control-Allow-Origin'), 'https://localhost');
  assert.match(wrapped.headers.get('Access-Control-Expose-Headers'), /X-Provider/);
  assert.match(wrapped.headers.get('Vary'), /Accept-Encoding/);
  assert.match(wrapped.headers.get('Vary'), /Origin/);
  assert.deepEqual(await wrapped.json(), { ok: true });
});

test('withCors لا يمنح أصلاً غير مسموح ويحفظ Vary فقط', () => {
  const original = new Response('nope', { status: 401 });
  const wrapped = withCors(original, request('https://meddy-buddy.pages.dev/api/x', {
    origin: 'https://evil.test',
  }), {});
  assert.equal(wrapped.status, 401);
  assert.equal(wrapped.headers.get('Access-Control-Allow-Origin'), null);
  assert.match(wrapped.headers.get('Vary'), /Origin/);
});

test('withCors يتعامل مع استجابة 204 بلا جسم', async () => {
  const wrapped = withCors(new Response(null, { status: 204 }), request('https://meddy-buddy.pages.dev/api/x', {
    origin: SITE,
  }), { SITE_URL: SITE });
  assert.equal(wrapped.status, 204);
  assert.equal(wrapped.body, null);
  assert.equal(wrapped.headers.get('Access-Control-Allow-Origin'), SITE);
});

test('corsHeaders بلا Origin يعيد Vary فقط', () => {
  assert.deepEqual(corsHeaders(request('https://meddy.app/api/x'), {}), { Vary: 'Origin' });
});

/* ── تكامل الدوال ─────────────────────────────────────────────────────────── */
test('كل دوال /api تصدّر onRequestOptions وتعيد preflight صحيحاً', async () => {
  const healthPre = healthOptions({
    request: request('https://meddy-buddy.pages.dev/api/health', { method: 'OPTIONS', origin: 'https://localhost' }),
    env: {},
  });
  assert.equal(healthPre.status, 204);
  assert.equal(healthPre.headers.get('Access-Control-Allow-Origin'), 'https://localhost');

  const endpoints = [
    ['analytics', analyticsOptions],
    ['generate-quiz', quizOptions],
    ['langgraph', coachOptions],
    ['ingest-document', ingestOptions],
    ['admin-delete-user', adminOptions],
  ];
  for (const [name, handler] of endpoints) {
    const allowed = await handler({
      request: request(`https://meddy-buddy.pages.dev/api/${name}`, {
        method: 'OPTIONS', origin: 'capacitor://localhost',
      }),
      env: {},
    });
    assert.equal(allowed.status, 204, name);
    assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), 'capacitor://localhost', name);

    const denied = await handler({
      request: request(`https://meddy-buddy.pages.dev/api/${name}`, {
        method: 'OPTIONS', origin: 'https://evil.test',
      }),
      env: {},
    });
    assert.equal(denied.status, 403, name);
    assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null, name);
  }
});

test('health GET يعيد CORS لأصل التطبيق ورفضاً ضمنياً لغير المسموح', async () => {
  const allowed = await healthGet({
    request: request('https://meddy-buddy.pages.dev/api/health', { origin: 'https://localhost' }),
    env: {},
  });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get('Access-Control-Allow-Origin'), 'https://localhost');
  assert.deepEqual(await allowed.json(), { ok: true, app: 'MEDDY BUDDY' });

  const denied = await healthGet({
    request: request('https://meddy-buddy.pages.dev/api/health', { origin: 'https://evil.test' }),
    env: {},
  });
  assert.equal(denied.status, 200);
  assert.equal(denied.headers.get('Access-Control-Allow-Origin'), null);
});

test('استجابات الأخطاء في الدوال المحمية تحمل رؤوس CORS عند الأصل المسموح', async () => {
  const quiz = await quizPost({
    request: new Request('https://meddy-buddy.pages.dev/api/generate-quiz', {
      method: 'POST',
      headers: { Origin: 'https://localhost', 'Content-Type': 'application/json' },
      body: '{oops',
    }),
    env: {},
  });
  assert.equal(quiz.status, 400);
  assert.equal(quiz.headers.get('Access-Control-Allow-Origin'), 'https://localhost');

  const coach = await coachPost({
    request: new Request('https://meddy-buddy.pages.dev/api/langgraph', {
      method: 'POST',
      headers: { Origin: 'https://localhost', 'Content-Type': 'application/json' },
      body: '{oops',
    }),
    env: {},
  });
  assert.equal(coach.status, 400);
  assert.equal(coach.headers.get('Access-Control-Allow-Origin'), 'https://localhost');
});
