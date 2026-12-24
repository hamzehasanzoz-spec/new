import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

import {
  AUTH_ERRORS,
  looksLikeJwt,
  supabaseAuthConfig,
  verifyAccessToken,
} from '../server/auth.js';
import { onRequestPost as coachPost } from '../functions/api/langgraph.js';
import { onRequestPost as quizPost } from '../functions/api/generate-quiz.js';
import { AUTH_TEST_ENV, authUserResponse } from './helpers/authMock.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyLTEifQ.signature';

function post(path, body, headers = {}) {
  return new Request(`https://meddy.test${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

test('supabaseAuthConfig يقرأ أسماء الخادم أو Vite وينظّف الشرطة الأخيرة', () => {
  assert.deepEqual(
    supabaseAuthConfig({ SUPABASE_URL: 'https://db.supabase.co/', SUPABASE_ANON_KEY: 'anon' }),
    { url: 'https://db.supabase.co', key: 'anon' },
  );
  assert.deepEqual(
    supabaseAuthConfig({
      VITE_SUPABASE_URL: 'https://vite.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'vite-anon',
    }),
    { url: 'https://vite.supabase.co', key: 'vite-anon' },
  );
  assert.equal(supabaseAuthConfig({}), null);
  assert.equal(supabaseAuthConfig({ VITE_SUPABASE_URL: 'https://x.supabase.co' }), null);
});

test('looksLikeJwt يرفض غير الثلاثي ولا يثق بالمحتوى', () => {
  assert.equal(looksLikeJwt(TOKEN), true);
  assert.equal(looksLikeJwt('not-a-jwt'), false);
  assert.equal(looksLikeJwt('a.b'), false);
  assert.equal(looksLikeJwt('a..c'), false);
  assert.equal(looksLikeJwt(null), false);
});

test('verifyAccessToken يرفض غياب التوكن أو شكله قبل أي اتصال', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return authUserResponse(); };

  const missing = await verifyAccessToken({ env: AUTH_TEST_ENV, token: '', fetchImpl });
  assert.equal(missing.status, 401);
  assert.equal(missing.error, AUTH_ERRORS.missing);

  const malformed = await verifyAccessToken({ env: AUTH_TEST_ENV, token: 'abc.def', fetchImpl });
  assert.equal(malformed.status, 401);
  assert.equal(calls, 0);
});

test('verifyAccessToken يفشل مغلقاً (503) عند غياب إعداد Supabase', async () => {
  let calls = 0;
  const fetchImpl = async () => { calls += 1; return authUserResponse(); };
  const result = await verifyAccessToken({ env: {}, token: TOKEN, fetchImpl });
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(result.error, AUTH_ERRORS.misconfigured);
  assert.equal(calls, 0, 'لا اتصال بلا إعداد');
});

test('verifyAccessToken يتحقق عبر /auth/v1/user ويرجع المستخدم الموثّق', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url, init });
    return authUserResponse('user-42');
  };
  const result = await verifyAccessToken({
    env: { SUPABASE_URL: 'https://db.supabase.co/', SUPABASE_ANON_KEY: 'anon-key' },
    token: TOKEN,
    fetchImpl,
  });
  assert.equal(result.ok, true);
  assert.deepEqual(result.user, { id: 'user-42', email: 'user-42@example.test' });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, 'https://db.supabase.co/auth/v1/user');
  assert.equal(seen[0].init.method, 'GET');
  assert.equal(seen[0].init.headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(seen[0].init.headers.apikey, 'anon-key');
});

test('verifyAccessToken يميّز التوكن المرفوض عن تعذّر الخدمة', async () => {
  const invalid = await verifyAccessToken({
    env: AUTH_TEST_ENV,
    token: TOKEN,
    fetchImpl: async () => new Response('{}', { status: 401 }),
  });
  assert.equal(invalid.status, 401);
  assert.equal(invalid.error, AUTH_ERRORS.invalid);

  const forbidden = await verifyAccessToken({
    env: AUTH_TEST_ENV,
    token: TOKEN,
    fetchImpl: async () => new Response('{}', { status: 403 }),
  });
  assert.equal(forbidden.status, 401);

  const down = await verifyAccessToken({
    env: AUTH_TEST_ENV,
    token: TOKEN,
    fetchImpl: async () => new Response('', { status: 502 }),
  });
  assert.equal(down.status, 503);
  assert.equal(down.error, AUTH_ERRORS.unavailable);

  const offline = await verifyAccessToken({
    env: AUTH_TEST_ENV,
    token: TOKEN,
    fetchImpl: async () => { throw new Error('network down'); },
  });
  assert.equal(offline.status, 503);

  const badBody = await verifyAccessToken({
    env: AUTH_TEST_ENV,
    token: TOKEN,
    fetchImpl: async () => new Response('not-json', { status: 200 }),
  });
  assert.equal(badBody.status, 401);
});

test('المدرب وتوليد الأسئلة لا يقبلان توكنًا داخل جسم الطلب بلا ترويسة', async () => {
  const forged = 'eyJhbGciOiJub25lIn0.eyJzdWIiOiJhZG1pbiJ9.sig';
  const coach = await coachPost({
    request: post('/api/langgraph', { query: 'سؤال', accessToken: forged }),
    env: { ...AUTH_TEST_ENV, GROQ_API_KEYS: 'key' },
  });
  assert.equal(coach.status, 401);

  const quiz = await quizPost({
    request: post('/api/generate-quiz', { subject: 'تشريح', accessToken: forged }),
    env: { ...AUTH_TEST_ENV, GROQ_API_KEYS: 'key' },
  });
  assert.equal(quiz.status, 401);
});

test('فك التوكن بلا تحقق أُزيل من الخادم والواجهة ترسل الترويسة', () => {
  assert.equal(read('server/ai.js').includes('decodeJwt'), false);
  assert.match(read('functions/api/langgraph.js'), /verifyAccessToken\(\{ env, token \}\)/);
  assert.match(read('functions/api/generate-quiz.js'), /verifyAccessToken\(\{ env, token \}\)/);
  const hook = read('src/features/chat/useChatCoach.js');
  assert.match(hook, /Authorization: `Bearer \$\{freshSession\.access_token\}`/);
  assert.equal(/accessToken:/.test(hook), false);
});

test('كل ملفات الخادم تخلو من Buffer وprocess.env (توافق Workers)', () => {
  for (const rel of ['server/auth.js', 'server/ai.js', 'server/rateLimit.js', 'server/ingest.js']) {
    const src = read(rel);
    assert.doesNotMatch(src, /\bBuffer\./, rel);
    assert.doesNotMatch(src, /process\.env/, rel);
  }
});
