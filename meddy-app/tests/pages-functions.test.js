import { test } from 'node:test';
import assert from 'node:assert/strict';

import { onRequest as chatFallback, onRequestPost as chatPost } from '../functions/api/chat.js';
import { onRequestPost as analyticsPost, onRequest as analyticsFallback } from '../functions/api/analytics.js';
import { onRequestPost as quizPost } from '../functions/api/generate-quiz.js';
import { onRequestPost as coachPost } from '../functions/api/langgraph.js';
import { onRequestGet as healthGet, onRequest as healthFallback } from '../functions/api/health.js';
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

/* ── chat ─────────────────────────────────────────────────────────────────── */
test('chat يرفض غير POST بـ 405 مع Allow', async () => {
  const response = chatFallback();
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('Allow'), 'POST');
});

test('chat يرفض JSON غير صالح بـ 400', async () => {
  const response = await chatPost({ request: post('/api/chat', '{oops'), env: {} });
  assert.equal(response.status, 400);
});

test('chat يرفض طلباً بلا رسائل بـ 400', async () => {
  const response = await chatPost({ request: post('/api/chat', {}), env: {} });
  assert.equal(response.status, 400);
});

test('chat يبثّ رد Groq كما هو ويعلن المزوّد', async () => {
  await withFetch(
    async () => new Response('data: {"delta":"مرحبا"}\n\n', { status: 200 }),
    async () => {
      const response = await chatPost({
        request: post('/api/chat', { messages: [{ role: 'user', content: 'ما هو الضغط؟' }] }),
        env: { GROQ_API_KEYS: 'key-1' },
      });
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('X-Provider'), 'groq');
      assert.match(response.headers.get('Content-Type'), /text\/event-stream/);
      assert.match(await response.text(), /مرحبا/);
    },
  );
});

test('chat يضيف تعليمات منع الهلوسة عند استخدام prompt', async () => {
  await withFetch(
    async () => new Response('data: ok\n\n', { status: 200 }),
    async (calls) => {
      await chatPost({
        request: post('/api/chat', { prompt: 'اشرح قصور القلب' }),
        env: { GROQ_API_KEYS: 'key-1' },
      });
      const payload = JSON.parse(calls[0].init.body);
      assert.equal(payload.messages[0].role, 'system');
      assert.match(payload.messages[0].content, /تنبيه هام/);
      assert.equal(payload.stream, true);
    },
  );
});

test('chat يعيد 502 مع تفاصيل المحاولات عندما يفشل كل المزوّدين', async () => {
  await withFetch(
    async () => new Response('rate limited', { status: 429 }),
    async () => {
      const response = await chatPost({
        request: post('/api/chat', { messages: [{ role: 'user', content: 'س' }] }),
        env: { GROQ_API_KEYS: 'key-1,key-2', OPENROUTER_KEY: 'or-1' },
      });
      assert.equal(response.status, 502);
      const body = await response.json();
      assert.equal(body.error, 'تعذر الاتصال بجميع المزودين');
      assert.ok(body.details.length >= 2);
    },
  );
});

/* ── health ───────────────────────────────────────────────────────────────── */
test('health يعلن المزوّدين المضبوطين بلا كشف أي مفتاح', async () => {
  const response = healthGet({
    env: { GROQ_API_KEYS: 'a,b', JINA_API_KEY: 'j', VITE_SUPABASE_URL: 'https://x.supabase.co' },
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.ok, true);
  assert.deepEqual(body.providers, ['groq', 'jina']);
  assert.equal(body.supabase, true);
  assert.equal(body.analytics, false);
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
        request: post('/api/analytics', { sid: 's1', path: '/', events: [{ n: 'open' }] }),
        env: {},
      });
      assert.equal(response.status, 204);
      assert.equal(calls.length, 0, 'لا اتصال بـ Supabase بلا مفاتيح');
    },
  );
});

test('analytics يخزّن الصف في Supabase عندما تتوفر مفاتيح الخدمة', async () => {
  await withFetch(
    async () => new Response(null, { status: 201 }),
    async (calls) => {
      const response = await analyticsPost({
        request: post('/api/analytics', {
          sid: 's1',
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
      assert.equal(row.session_id, 's1');
      assert.deepEqual(row.events, [{ n: 'session_start', p: { subject: 'anatomy' }, t: 1 }]);
    },
  );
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

test('المدرب يعيد 500 برسالة واضحة عندما لا يوجد مفتاح', async () => {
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
      assert.match(body.error, /GROQ_API_KEYS/);
    },
  );
});
