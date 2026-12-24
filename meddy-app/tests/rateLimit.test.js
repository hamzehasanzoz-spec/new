import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  checkRateLimit, enforceRateLimit, rateLimitIdentity, resetRateLimits, RATE_PRESETS,
} from '../server/rateLimit.js';
import { onRequestPost as chatPost } from '../functions/api/chat.js';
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

test('health يعلن خلفية الحد الحالية دون كشف أي إعداد', async () => {
  const memory = await healthGet({ env: { GROQ_API_KEYS: 'k' } }).json();
  assert.equal(memory.rateLimit, 'memory');

  const kv = await healthGet({
    env: { GROQ_API_KEYS: 'k', RATE_LIMIT: { get: async () => null, put: async () => {} } },
  }).json();
  assert.equal(kv.rateLimit, 'kv');
});
