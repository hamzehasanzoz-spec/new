import { test } from 'node:test';
import assert from 'node:assert/strict';

import { onRequestPost as analyticsPost, onRequest as analyticsFallback } from '../functions/api/analytics.js';
import { onRequestPost as quizPost } from '../functions/api/generate-quiz.js';
import { onRequestPost as coachPost } from '../functions/api/langgraph.js';
import { onRequestGet as healthGet, onRequest as healthFallback } from '../functions/api/health.js';
import {
  onRequestPost as adminDeletePost, onRequest as adminDeleteFallback,
} from '../functions/api/admin-delete-user.js';
import { resetRateLimits } from '../server/rateLimit.js';
import {
  AUTH_TEST_ENV, authErrorResponse, authUserResponse, isAuthRequest,
} from './helpers/authMock.js';

const BASE = 'https://meddy.test';

function post(path, body, headers = {}) {
  return new Request(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function fakeToken(payload = { sub: 'user-1' }) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none' })}.${encode(payload)}.sig`;
}

async function withFetch(mock, run) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return mock(String(url), init);
  };
  try {
    const result = await run(calls);
    return result;
  } finally {
    globalThis.fetch = original;
  }
}

const jsonUpstream = (text) => new Response(
  JSON.stringify({ choices: [{ message: { content: text } }] }),
  { status: 200, headers: { 'Content-Type': 'application/json' } },
);

/* ── health ───────────────────────────────────────────────────────────────── */
test('health فحص توفر بسيط لا يكشف المزوّدين أو الإعدادات الداخلية', async () => {
  const response = healthGet({
    env: { GROQ_API_KEYS: 'a,b', JINA_API_KEY: 'j', VITE_SUPABASE_URL: 'https://x.supabase.co' },
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body, { ok: true, app: 'MEDDY BUDDY' });
  for (const field of ['providers', 'supabase', 'analytics', 'rateLimit']) {
    assert.equal(field in body, false, `لا يكشف ${field}`);
  }
  assert.equal(JSON.stringify(body).includes('a,b'), false);
});

test('health يرفض غير GET', () => {
  assert.equal(healthFallback().status, 405);
});

/* ── analytics ────────────────────────────────────────────────────────────── */
test('analytics يرفض غير POST بـ 405', () => {
  assert.equal(analyticsFallback().status, 405);
});

test('analytics يرفض JSON غير صالح بـ 400', async () => {
  const response = await analyticsPost({ request: post('/api/analytics', '{oops'), env: {} });
  assert.equal(response.status, 400);
});

test('analytics يرفض الحجم الزائد بـ 413', async () => {
  const response = await analyticsPost({
    request: post('/api/analytics', { sid: 'x'.repeat(9000) }),
    env: {},
  });
  assert.equal(response.status, 413);
});

test('analytics يعود 204 بهدوء بلا مفاتيح خدمة', async () => {
  await withFetch(
    async () => new Response(null, { status: 200 }),
    async (calls) => {
      const response = await analyticsPost({
        request: post('/api/analytics', { sid: 'session-abc123', path: '/', events: [{ n: 'open' }] }),
        env: {},
      });
      assert.equal(response.status, 204);
      assert.equal(calls.length, 0, 'لا اتصال بـ Supabase بلا مفاتيح');
    },
  );
});

test('analytics يخزّن الصف في Supabase ويستبدل وقت الحدث البعيد بوقت الخادم', async () => {
  resetRateLimits();
  const before = Date.now();
  await withFetch(
    async () => new Response(null, { status: 201 }),
    async (calls) => {
      const response = await analyticsPost({
        request: post('/api/analytics', {
          sid: 'session-abc123',
          path: '/learn',
          vitals: { lcp: 1200 },
          events: [{ n: 'session_start', p: { subject: 'anatomy' }, t: 1 }],
          meta: { v: '1.0.0' },
        }),
        env: { SUPABASE_URL: 'https://db.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service' },
      });
      assert.equal(response.status, 204);
      assert.equal(calls.length, 1);
      assert.match(calls[0].url, /\/rest\/v1\/analytics_events$/);
      const row = JSON.parse(calls[0].init.body);
      assert.equal(row.session_id, 'session-abc123');
      assert.equal(row.events[0].n, 'session_start');
      assert.deepEqual(row.events[0].p, { subject: 'anatomy' });
      assert.ok(row.events[0].t >= before && row.events[0].t <= Date.now(), 'الوقت من الخادم');
    },
  );
});

test('analytics يتجاهل معرّف الجلسة غير الصالح بلا كتابة', async () => {
  await withFetch(
    async () => new Response(null, { status: 201 }),
    async (calls) => {
      for (const sid of ['x', '<script>', 'a'.repeat(65), undefined, 12345678]) {
        const response = await analyticsPost({
          request: post('/api/analytics', { sid, path: '/', events: [{ n: 'open' }] }),
          env: { SUPABASE_URL: 'https://db.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service' },
        });
        assert.equal(response.status, 204);
      }
      assert.equal(calls.length, 0, 'لا صفوف بلا جلسة صالحة');
    },
  );
});

test('analytics يقيس الحجم بالبايتات لا بمحارف UTF-16', async () => {
  // 3000 حرف عربي = 6000 بايت؛ 5000 حرف عربي = 10000 بايت > 8192
  const response = await analyticsPost({
    request: post('/api/analytics', { sid: 'session-abc123', path: '/' + 'س'.repeat(4500) }),
    env: {},
  });
  assert.equal(response.status, 413);
});

test('analytics يطبّق حدّاً للمعدل لكل عنوان', async () => {
  resetRateLimits();
  const headers = { 'cf-connecting-ip': '203.0.113.9' };
  for (let i = 0; i < 60; i += 1) {
    const response = await analyticsPost({
      request: post('/api/analytics', { sid: '' }, headers),
      env: {},
    });
    assert.equal(response.status, 204, `طلب ${i + 1}`);
  }
  const blocked = await analyticsPost({
    request: post('/api/analytics', { sid: '' }, headers),
    env: {},
  });
  assert.equal(blocked.status, 429);
  assert.ok(blocked.headers.get('Retry-After'));
  resetRateLimits();
});

/* ── admin-delete-user ───────────────────────────────────────────────────── */
const ADMIN_ID = '11111111-1111-4111-8111-111111111111';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';

function adminEnv(extra = {}) {
  return { ...AUTH_TEST_ENV, SUPABASE_SERVICE_ROLE_KEY: 'service-secret', ...extra };
}

function adminRequest(body, token = fakeToken({ sub: ADMIN_ID })) {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  return post('/api/admin-delete-user', body, headers);
}

function adminFetchMock({ role = 'admin', deleteStatus = 200 } = {}) {
  return (url, init = {}) => {
    if (isAuthRequest(url)) return authUserResponse(ADMIN_ID);
    if (url.includes('/rest/v1/profiles') && init.method === 'DELETE') {
      return new Response(null, { status: 204 });
    }
    if (url.includes('/rest/v1/profiles')) {
      return new Response(JSON.stringify([{ role }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/auth/v1/admin/users/') && init.method === 'DELETE') {
      return new Response(JSON.stringify({ error: 'secret upstream detail' }), { status: deleteStatus });
    }
    throw new Error(`unexpected fetch ${init.method || 'GET'} ${url}`);
  };
}

test('admin-delete-user يرفض غير POST بـ 405', () => {
  assert.equal(adminDeleteFallback().status, 405);
});

test('admin-delete-user يرفض بلا توكن أو بمعرّف غير UUID', async () => {
  const noToken = await adminDeletePost({
    request: adminRequest({ userId: TARGET_ID }, null),
    env: adminEnv(),
  });
  assert.equal(noToken.status, 401);

  const badId = await adminDeletePost({
    request: adminRequest({ userId: '../other' }),
    env: adminEnv(),
  });
  assert.equal(badId.status, 400);

  const malformed = await adminDeletePost({
    request: post('/api/admin-delete-user', '{oops', { Authorization: `Bearer ${fakeToken()}` }),
    env: adminEnv(),
  });
  assert.equal(malformed.status, 400);
});

test('admin-delete-user يرفض غير المدير بـ 403 ولا يحذف', async () => {
  await withFetch(adminFetchMock({ role: 'student' }), async (calls) => {
    const response = await adminDeletePost({
      request: adminRequest({ userId: TARGET_ID }),
      env: adminEnv(),
    });
    assert.equal(response.status, 403);
    const body = await response.json();
    assert.equal(body.error, 'هذه العملية متاحة للمدير فقط.');
    assert.equal(calls.some((c) => c.url.includes('/auth/v1/admin/users/')), false);
  });
});

test('admin-delete-user يمنع حذف المدير لحسابه الحالي', async () => {
  await withFetch(adminFetchMock(), async (calls) => {
    const response = await adminDeletePost({
      request: adminRequest({ userId: ADMIN_ID }),
      env: adminEnv(),
    });
    assert.equal(response.status, 400);
    assert.equal(calls.some((c) => c.url.includes('/auth/v1/admin/users/')), false);
  });
});

test('admin-delete-user يحذف حساب Auth بمفتاح الخدمة ثم ينظّف profiles', async () => {
  await withFetch(adminFetchMock(), async (calls) => {
    const response = await adminDeletePost({
      request: adminRequest({ userId: TARGET_ID }),
      env: adminEnv(),
    });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    const authDelete = calls.find((c) => c.url.includes(`/auth/v1/admin/users/${TARGET_ID}`));
    assert.ok(authDelete, 'حذف حساب Auth');
    assert.equal(authDelete.init.method, 'DELETE');
    assert.equal(authDelete.init.headers.apikey, 'service-secret');
    assert.equal(authDelete.init.headers.Authorization, 'Bearer service-secret');
    const profileDelete = calls.find((c) => c.url.includes(`/rest/v1/profiles?id=eq.${TARGET_ID}`) && c.init.method === 'DELETE');
    assert.ok(profileDelete, 'تنظيف صف profiles');
  });
});

test('admin-delete-user يعيد 503 مهما كان الإعداد ناقصاً ولا يكشف تفاصيل المزوّد', async () => {
  await withFetch(adminFetchMock(), async () => {
    const missingKey = await adminDeletePost({
      request: adminRequest({ userId: TARGET_ID }),
      env: { ...AUTH_TEST_ENV },
    });
    assert.equal(missingKey.status, 503);
  });

  await withFetch(adminFetchMock({ deleteStatus: 500 }), async () => {
    const response = await adminDeletePost({
      request: adminRequest({ userId: TARGET_ID }),
      env: adminEnv(),
    });
    assert.equal(response.status, 502);
    const body = await response.json();
    assert.equal(JSON.stringify(body).includes('secret upstream detail'), false);
  });
});

/* ── generate-quiz ────────────────────────────────────────────────────────── */
test('generate-quiz يرفض الطلب بلا توكن', async () => {
  const response = await quizPost({ request: post('/api/generate-quiz', { subject: 'تشريح' }), env: {} });
  assert.equal(response.status, 401);
});

test('generate-quiz يرفض توكناً غير صالح', async () => {
  const response = await quizPost({
    request: post('/api/generate-quiz', { subject: 'تشريح' }, { Authorization: 'Bearer not-a-jwt' }),
    env: { GROQ_API_KEYS: 'key' },
  });
  assert.equal(response.status, 401);
});

test('generate-quiz يولّد أسئلة صالحة ويتجاهل غير الصالحة', async () => {
  const generated = {
    questions: [
      { q: 'ما أكبر شريان؟', options: ['الأبهر', 'الرئوي', 'السباتي', 'الفخذي'], correct: 0, explanation: 'الأبهر' },
      { q: 'سؤال ناقص', options: ['أ', 'ب'], correct: 0 },
      { q: 'خيار صحيح خارج النطاق', options: ['أ', 'ب', 'ج', 'د'], correct: 9 },
    ],
  };

  await withFetch(
    async (url) => (isAuthRequest(url) ? authUserResponse() : jsonUpstream(JSON.stringify(generated))),
    async (calls) => {
      const response = await quizPost({
        request: post(
          '/api/generate-quiz',
          { subject: 'تشريح', numQuestions: 50, useFiles: false },
          { Authorization: `Bearer ${fakeToken()}` },
        ),
        env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
      });

      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.success, true);
      assert.equal(body.questions.length, 1);
      assert.equal(body.questions[0].correct, 0);
      assert.equal(body.sourcesUsed, 'general');

      const llmCall = calls.find((call) => call.url.includes('groq.com'));
      assert.ok(llmCall, 'وصل الطلب إلى المزوّد');
      const prompt = JSON.parse(llmCall.init.body).messages[1].content;
      assert.match(prompt, /20 سؤال/, 'numQuestions يُقصّ إلى الحد الأقصى 20');
    },
  );
});

test('generate-quiz يرفض توكناً رفضه Supabase رغم صحته الشكلية', async () => {
  await withFetch(
    async (url) => {
      assert.ok(isAuthRequest(url), 'التحقق يتم عبر Supabase Auth فقط');
      return authErrorResponse(401);
    },
    async () => {
      const response = await quizPost({
        request: post(
          '/api/generate-quiz',
          { subject: 'تشريح', useFiles: false },
          { Authorization: `Bearer ${fakeToken({ sub: 'user-forged' })}` },
        ),
        env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
      });
      assert.equal(response.status, 401);
      const body = await response.json();
      assert.equal(body.error, 'انتهت الجلسة. سجّل الدخول من جديد.');
    },
  );
});

test('generate-quiz يرفض 503 عند تعذّر الوصول إلى Supabase Auth', async () => {
  await withFetch(
    async () => new Response('down', { status: 500 }),
    async () => {
      const response = await quizPost({
        request: post(
          '/api/generate-quiz',
          { subject: 'تشريح', useFiles: false },
          { Authorization: `Bearer ${fakeToken()}` },
        ),
        env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
      });
      assert.equal(response.status, 503);
    },
  );
});

test('generate-quiz يعيد 502 عندما لا يكون الرد JSON صالحاً', async () => {
  await withFetch(
    async (url) => (isAuthRequest(url) ? authUserResponse() : jsonUpstream('هذا ليس JSON')),
    async () => {
      const response = await quizPost({
        request: post(
          '/api/generate-quiz',
          { subject: 'تشريح', useFiles: false },
          { Authorization: `Bearer ${fakeToken()}` },
        ),
        env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
      });
      assert.equal(response.status, 502);
      const body = await response.json();
      assert.match(body.error, /JSON/);
    },
  );
});

/* ── langgraph (المدرب) ───────────────────────────────────────────────────── */
test('المدرب يرفض رسالة فارغة بـ 400', async () => {
  const response = await coachPost({ request: post('/api/langgraph', { query: '   ' }), env: {} });
  assert.equal(response.status, 400);
});

test('المدرب يرفض طلباً بلا توكن', async () => {
  const response = await coachPost({ request: post('/api/langgraph', { query: 'ما الضغط؟' }), env: {} });
  assert.equal(response.status, 401);
});

test('المدرب يعيد الإجابة ويحترم مستوى العمق', async () => {
  await withFetch(
    async (url) => (isAuthRequest(url) ? authUserResponse() : jsonUpstream('الضغط هو قوة الدم على جدار الوعاء.')),
    async (calls) => {
      const response = await coachPost({
        request: post(
          '/api/langgraph',
          {
            query: 'ما هو ضغط الدم؟',
            depth: 'deep',
          },
          { Authorization: `Bearer ${fakeToken()}` },
        ),
        env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
      });

      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.success, true);
      assert.match(body.finalAnswer, /قوة الدم/);
      assert.equal(body.debugInfo.depth, 'deep');
      assert.equal(body.debugInfo.chunksFound, 0);

      const llmCall = calls.find((call) => call.url.includes('groq.com'));
      assert.ok(llmCall, 'وصل الطلب إلى المزوّد');
      const payload = JSON.parse(llmCall.init.body);
      assert.ok(payload.max_tokens >= 2000, 'العمق يرفع سقف الرموز');
      assert.match(payload.messages[0].content, /شرح كامل/);
    },
  );
});

test('المدرب يعيد 500 برسالة عامة عندما لا يوجد مفتاح بلا كشف أسماء الإعداد', async () => {
  await withFetch(
    async (url) => authUserResponse(),
    async () => {
      const response = await coachPost({
        request: post(
          '/api/langgraph',
          { query: 'سؤال' },
          { Authorization: `Bearer ${fakeToken()}` },
        ),
        env: { ...AUTH_TEST_ENV },
      });
      assert.equal(response.status, 500);
      const body = await response.json();
      assert.equal(body.error, 'تعذّر توليد الرد من المزوّد حالياً.');
      assert.equal(/GROQ_API_KEYS|OPENROUTER_KEY|details/.test(JSON.stringify(body)), false);
    },
  );
});
