import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  checkRateLimit,
  dailyAiLimit,
  DEFAULT_AI_DAILY_LIMIT,
  enforceDailyAiBudget,
  enforceRateLimit,
  rateLimitIdentity,
  resetRateLimits,
  RATE_PRESETS,
} from '../server/rateLimit.js';
import { onRequestPost as chatPost } from '../functions/api/chat.js';
import { onRequestPost as coachPost } from '../functions/api/langgraph.js';
import { onRequestPost as quizPost } from '../functions/api/generate-quiz.js';
import { onRequestGet as healthGet } from '../functions/api/health.js';
import { AUTH_TEST_ENV, authUserResponse, isAuthRequest } from './helpers/authMock.js';

const BASE = 'https://meddy.test';
const NOW = Date.UTC(2026, 11, 14, 10, 0, 0);

function post(path, body, headers = {}) {
  return new Request(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function fakeToken(payload = { sub: 'user-1' }) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none' })}.${encode(payload)}.sig`;
}

async function withFetch(mock, run) {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  try {
    return await run();
  } finally {
    globalThis.fetch = original;
  }
}

/* ── النافذة الثابتة ──────────────────────────────────────────────────────── */
test('الذاكرة تسمح حتى الحد ثم ترفض، وتُصفَّر في نافذة جديدة', async () => {
  resetRateLimits();
  const args = { env: {}, key: 'k1', limit: 3, windowSec: 60, now: NOW };
  for (let i = 1; i <= 3; i += 1) {
    const result = await checkRateLimit(args);
    assert.equal(result.allowed, true);
    assert.equal(result.count, i);
    assert.equal(result.backend, 'memory');
  }
  const denied = await checkRateLimit(args);
  assert.equal(denied.allowed, false);
  assert.equal(denied.remaining, 0);
  assert.ok(denied.retryAfter >= 1 && denied.retryAfter <= 60);

  const nextWindow = await checkRateLimit({ ...args, now: NOW + 60_000 });
  assert.equal(nextWindow.allowed, true);
  assert.equal(nextWindow.count, 1);
});

test('كل مستخدم له عدّاد مستقل', async () => {
  resetRateLimits();
  const base = { env: {}, limit: 1, windowSec: 60, now: NOW };
  assert.equal((await checkRateLimit({ ...base, key: 'u:a' })).allowed, true);
  assert.equal((await checkRateLimit({ ...base, key: 'u:b' })).allowed, true);
  assert.equal((await checkRateLimit({ ...base, key: 'u:a' })).allowed, false);
});

test('KV يُستخدم عند توفره ويحمل مدة انتهاء', async () => {
  const store = new Map();
  const writes = [];
  const env = {
    RATE_LIMIT: {
      get: async (key) => store.get(key) ?? null,
      put: async (key, value, options) => {
        store.set(key, value);
        writes.push({ key, value, options });
      },
    },
  };
  const args = { env, key: 'u:kv', limit: 2, windowSec: 120, now: NOW };

  assert.equal((await checkRateLimit(args)).backend, 'kv');
  assert.equal((await checkRateLimit(args)).allowed, true);
  const third = await checkRateLimit(args);
  assert.equal(third.allowed, false);
  assert.equal(writes.length, 2, 'الطلب المرفوض لا يكتب في KV');
  assert.equal(writes[0].options.expirationTtl, 180);
});

test('فشل KV لا يمنع الطالب ويعود إلى الذاكرة', async () => {
  resetRateLimits();
  const env = {
    RATE_LIMIT: {
      get: async () => { throw new Error('kv down'); },
      put: async () => { throw new Error('kv down'); },
    },
  };
  const result = await checkRateLimit({
    env, key: 'u:fallback', limit: 1, windowSec: 60, now: NOW,
  });
  assert.equal(result.allowed, true);
  assert.equal(result.backend, 'memory');
});

/* ── الهوية ───────────────────────────────────────────────────────────────── */
test('الهوية تفضّل المستخدم على IP وتُخزّن بصمة لا العنوان', async () => {
  const request = new Request(BASE, { headers: { 'cf-connecting-ip': '203.0.113.9' } });

  assert.equal(await rateLimitIdentity(request, 'user-7'), 'u:user-7');

  const anonymous = await rateLimitIdentity(request);
  assert.match(anonymous, /^ip:[0-9a-f]+$/);
  assert.equal(anonymous.includes('203.0.113.9'), false, 'لا يُخزَّن العنوان الخام');
  assert.equal(await rateLimitIdentity(request), anonymous, 'البصمة ثابتة لنفس العنوان');

  const other = new Request(BASE, { headers: { 'cf-connecting-ip': '203.0.113.10' } });
  assert.notEqual(await rateLimitIdentity(other), anonymous);

  assert.equal(await rateLimitIdentity(new Request(BASE)), 'anon');
});

test('عدّاد مجهول بلا IP يتشارك مفتاح anon', async () => {
  resetRateLimits();
  const request = new Request(BASE);
  const first = await enforceRateLimit({ request, env: {}, preset: 'chat', now: NOW });
  assert.equal(first, null);
});

/* ── البوابة ──────────────────────────────────────────────────────────────── */
test('البوابة تعيد 429 برسالة عربية وترويسات واضحة', async () => {
  resetRateLimits();
  const request = new Request(BASE, { headers: { 'cf-connecting-ip': '198.51.100.1' } });
  const preset = { limit: 1, windowSec: 300 };

  assert.equal(await enforceRateLimit({ request, env: {}, preset, now: NOW }), null);

  const response = await enforceRateLimit({ request, env: {}, preset, now: NOW });
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('X-RateLimit-Limit'), '1');
  assert.equal(response.headers.get('X-RateLimit-Remaining'), '0');
  assert.ok(Number(response.headers.get('Retry-After')) > 0);
  const body = await response.json();
  assert.match(body.error, /الطلبات كثيرة/);
  assert.ok(body.retryAfter > 0);
});

test('البوابة تتجاهل إعداداً غير صالح بدل تعطيل المسار', async () => {
  const request = new Request(BASE);
  assert.equal(await enforceRateLimit({ request, env: {}, preset: 'nope' }), null);
});

/* ── التكامل مع الدوال ────────────────────────────────────────────────────── */
test('الدردشة ترفض الطلب رقم 41 من نفس العنوان', async () => {
  resetRateLimits();
  const headers = { 'cf-connecting-ip': '198.51.100.77' };
  let calls = 0;

  await withFetch(
    async () => {
      calls += 1;
      return new Response('data: ok\n\n', { status: 200 });
    },
    async () => {
      for (let i = 0; i < RATE_PRESETS.chat.limit; i += 1) {
        const response = await chatPost({
          request: post('/api/chat', { messages: [{ role: 'user', content: 'س' }] }, headers),
          env: { GROQ_API_KEYS: 'key' },
        });
        assert.equal(response.status, 200, `الطلب ${i + 1}`);
      }

      const blocked = await chatPost({
        request: post('/api/chat', { messages: [{ role: 'user', content: 'س' }] }, headers),
        env: { GROQ_API_KEYS: 'key' },
      });
      assert.equal(blocked.status, 429);
      assert.equal(calls, RATE_PRESETS.chat.limit, 'الطلب المرفوض لم يصل إلى المزوّد');
    },
  );
});

test('توليد الأسئلة يرفض الطلب التاسع لنفس المستخدم', async () => {
  resetRateLimits();
  const token = fakeToken({ sub: 'user-quiz' });
  const body = { subject: 'تشريح', useFiles: false, numQuestions: 2 };
  const reply = JSON.stringify({
    questions: [{ q: 'س؟', options: ['أ', 'ب', 'ج', 'د'], correct: 0, explanation: 'لأنه أ' }],
  });
  let calls = 0;

  await withFetch(
    async (url) => {
      if (isAuthRequest(url)) return authUserResponse('user-quiz');
      calls += 1;
      return new Response(JSON.stringify({ choices: [{ message: { content: reply } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
    async () => {
      for (let i = 0; i < RATE_PRESETS.quiz.limit; i += 1) {
        const response = await quizPost({
          request: post('/api/generate-quiz', body, { Authorization: `Bearer ${token}` }),
          env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
        });
        assert.equal(response.status, 200, `الطلب ${i + 1}`);
      }

      const blocked = await quizPost({
        request: post('/api/generate-quiz', body, { Authorization: `Bearer ${token}` }),
        env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
      });
      assert.equal(blocked.status, 429);
      assert.equal(calls, RATE_PRESETS.quiz.limit);
    },
  );
});

/* ── السقف اليومي المشترك ─────────────────────────────────────────────────── */
test('حدّ الذكاء اليومي يقرأ AI_DAILY_LIMIT ويعود للافتراضي عند القيمة غير الصالحة', () => {
  assert.equal(dailyAiLimit({}), DEFAULT_AI_DAILY_LIMIT);
  assert.equal(dailyAiLimit({ AI_DAILY_LIMIT: '7' }), 7);
  assert.equal(dailyAiLimit({ AI_DAILY_LIMIT: '2.9' }), 2);
  for (const invalid of ['', '0', '-5', 'abc', null, undefined]) {
    assert.equal(
      dailyAiLimit({ AI_DAILY_LIMIT: invalid }),
      DEFAULT_AI_DAILY_LIMIT,
      `قيمة غير صالحة: ${invalid}`,
    );
  }
});

test('السقف اليومي يرفض بعد الحد ثم يفتح في اليوم التالي', async () => {
  resetRateLimits();
  const env = { AI_DAILY_LIMIT: '2' };

  assert.equal(await enforceDailyAiBudget({ env, now: NOW }), null);
  assert.equal(await enforceDailyAiBudget({ env, now: NOW + 1000 }), null);

  const blocked = await enforceDailyAiBudget({ env, now: NOW + 2000 });
  assert.ok(blocked, 'الطلب الثالث فوق السقف');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('X-RateLimit-Limit'), '2');
  assert.equal(blocked.headers.get('X-RateLimit-Remaining'), '0');
  const retryAfter = Number(blocked.headers.get('Retry-After'));
  assert.ok(retryAfter > 0 && retryAfter <= 86400);
  const body = await blocked.json();
  assert.match(body.error, /اليومي/);
  assert.equal(body.retryAfter, retryAfter);

  const nextDay = await enforceDailyAiBudget({ env, now: NOW + 86400_000 });
  assert.equal(nextDay, null, 'السقف يُصفَّر مع اليوم التالي');
});

test('سقف اليوم المشترك يوقف المدرب قبل المزوّد حتى لمستخدمين مختلفين', async () => {
  resetRateLimits();
  const tokenA = fakeToken({ sub: 'user-a' });
  const tokenB = fakeToken({ sub: 'user-b' });
  const env = {
    GROQ_API_KEYS: 'key',
    AI_DAILY_LIMIT: '1',
    ...AUTH_TEST_ENV,
  };
  let providerCalls = 0;

  await withFetch(
    async (url, init) => {
      if (isAuthRequest(url)) {
        const auth = String(init?.headers?.Authorization || '');
        return authUserResponse(auth.includes(tokenA) ? 'user-a' : 'user-b');
      }
      providerCalls += 1;
      return new Response(
        JSON.stringify({ choices: [{ message: { content: 'إجابة' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    },
    async () => {
      const first = await coachPost({
        request: post('/api/langgraph', { query: 'سؤال' }, { Authorization: `Bearer ${tokenA}` }),
        env,
      });
      assert.equal(first.status, 200);

      const second = await coachPost({
        request: post('/api/langgraph', { query: 'سؤال' }, { Authorization: `Bearer ${tokenB}` }),
        env,
      });
      assert.equal(second.status, 429);
      const body = await second.json();
      assert.match(body.error, /اليومي/);
      assert.equal(providerCalls, 1, 'الطلب المرفوض لم يصل إلى المزوّد');
    },
  );
  resetRateLimits();
});

test('سقف اليوم المشترك يوقف توليد الأسئلة قبل المزوّد', async () => {
  resetRateLimits();
  const tokenA = fakeToken({ sub: 'quiz-a' });
  const tokenB = fakeToken({ sub: 'quiz-b' });
  const env = {
    GROQ_API_KEYS: 'key',
    AI_DAILY_LIMIT: '1',
    ...AUTH_TEST_ENV,
  };
  const body = { subject: 'تشريح', useFiles: false, numQuestions: 2 };
  const reply = JSON.stringify({
    questions: [{ q: 'س؟', options: ['أ', 'ب', 'ج', 'د'], correct: 0, explanation: 'شرح' }],
  });
  let providerCalls = 0;

  await withFetch(
    async (url, init) => {
      if (isAuthRequest(url)) {
        const auth = String(init?.headers?.Authorization || '');
        return authUserResponse(auth.includes(tokenA) ? 'quiz-a' : 'quiz-b');
      }
      providerCalls += 1;
      return new Response(
        JSON.stringify({ choices: [{ message: { content: reply } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    },
    async () => {
      const first = await quizPost({
        request: post('/api/generate-quiz', body, { Authorization: `Bearer ${tokenA}` }),
        env,
      });
      assert.equal(first.status, 200);

      const second = await quizPost({
        request: post('/api/generate-quiz', body, { Authorization: `Bearer ${tokenB}` }),
        env,
      });
      assert.equal(second.status, 429);
      const error = await second.json();
      assert.match(error.error, /اليومي/);
      assert.equal(providerCalls, 1, 'الطلب المرفوض لم يصل إلى المزوّد');
    },
  );
  resetRateLimits();
});

test('health يعلن خلفية الحد الحالية دون كشف أي إعداد', async () => {
  const memory = await healthGet({ env: { GROQ_API_KEYS: 'k' } }).json();
  assert.equal(memory.rateLimit, 'memory');

  const kv = await healthGet({
    env: { GROQ_API_KEYS: 'k', RATE_LIMIT: { get: async () => null, put: async () => {} } },
  }).json();
  assert.equal(kv.rateLimit, 'kv');
});
