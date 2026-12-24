import { test } from 'node:test';
import assert from 'node:assert/strict';

import { onRequestPost as ingestPost, onRequest as ingestFallback } from '../functions/api/ingest-document.js';
import {
  chunkText,
  embedChunks,
  EMBED_BATCH_SIZE,
  EMBED_DIMENSIONS,
  MAX_INGEST_CHARS,
  normalizeIngestPayload,
  readLimitedJson,
} from '../server/ingest.js';
import { RATE_PRESETS, resetRateLimits } from '../server/rateLimit.js';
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

function fakeToken(payload = { sub: 'user-ingest' }) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'none' })}.${encode(payload)}.sig`;
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function withFetch(mock, run) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const entry = { url: String(url), init };
    calls.push(entry);
    return mock(entry.url, init);
  };
  try {
    return await run(calls);
  } finally {
    globalThis.fetch = original;
  }
}

function pipelineMock({ failEmbed = false, failChunks = false, userId = 'user-ingest' } = {}) {
  return async (url, init) => {
    if (isAuthRequest(url)) return authUserResponse(userId);
    const parsed = new URL(url);
    if (parsed.hostname === 'api.jina.ai') {
      if (failEmbed) return new Response('rate limited', { status: 429 });
      const payload = JSON.parse(init.body);
      return jsonResponse({
        data: payload.input.map((_, index) => ({
          index,
          embedding: Array(EMBED_DIMENSIONS).fill(0.01),
        })),
      });
    }
    if (parsed.pathname === '/rest/v1/documents' && init.method === 'POST') {
      return jsonResponse([{ id: 'doc-test-1' }], 201);
    }
    if (parsed.pathname === '/rest/v1/document_chunks' && init.method === 'POST') {
      if (failChunks) return new Response('boom', { status: 500 });
      return new Response(null, { status: 201 });
    }
    if (parsed.pathname === '/rest/v1/documents' && init.method === 'DELETE') {
      return new Response(null, { status: 204 });
    }
    throw new Error(`unexpected fetch: ${init?.method || 'GET'} ${url}`);
  };
}

/* ── تفكيك النص ───────────────────────────────────────────────────────────── */
test('chunkText يوحّد الأسطر ويعيد قائمة فارغة للنص الفارغ', () => {
  assert.deepEqual(chunkText(''), []);
  assert.deepEqual(chunkText('   \n\t  '), []);
  assert.deepEqual(chunkText(null), []);
  assert.deepEqual(chunkText('سطر\r\nثانٍ'), ['سطر\nثانٍ']);
  assert.deepEqual(chunkText('نص قصير'), ['نص قصير']);
});

test('chunkText يقسّم النص الطويل بحد أقصى للطول والعدد', () => {
  const sentence = 'القلب عضو عضلي يضخ الدم إلى أنحاء الجسم عبر الأوعية الدموية. ';
  const text = sentence.repeat(60);
  const chunks = chunkText(text, { maxChars: 300, overlap: 40, maxChunks: 5 });
  assert.ok(chunks.length > 1);
  assert.ok(chunks.length <= 5);
  for (const chunk of chunks) {
    assert.ok(chunk.length > 0);
    assert.ok(chunk.length <= 300, `مقتطف أطول من الحد: ${chunk.length}`);
  }
  const long = chunkText(sentence.repeat(120), { maxChars: 300, overlap: 40 });
  assert.ok(long.length > 5);
  assert.equal(chunkText(text, { maxChars: 300, overlap: 999, maxChunks: 2 }).length, 2);
  const tiny = chunkText('ا'.repeat(300), { maxChars: 50, overlap: 100, maxChunks: 5 });
  assert.ok(tiny.length > 1 && tiny.length <= 5);
  assert.ok(tiny.every((chunk) => chunk.length <= 50));
});

/* ── التحقق من الطلب ──────────────────────────────────────────────────────── */
test('normalizeIngestPayload يرفض الحقول الناقصة والطويلة ويوحّد القيم', () => {
  assert.equal(normalizeIngestPayload(null).status, 400);
  assert.equal(normalizeIngestPayload([]).status, 400);
  assert.equal(normalizeIngestPayload({ text: 'نص' }).status, 400);
  assert.equal(normalizeIngestPayload({ filename: 'ملف.pdf', text: '   ' }).status, 400);
  assert.equal(normalizeIngestPayload({ filename: 'ملف.pdf' }).status, 400);
  assert.equal(
    normalizeIngestPayload({ filename: 'ملف.pdf', text: 'س'.repeat(MAX_INGEST_CHARS + 1) }).status,
    413,
  );

  const ok = normalizeIngestPayload({
    filename: '  محاضرة   القلب.pdf ',
    text: '  نص طبي  ',
    mimeType: 'application/pdf',
    sizeBytes: 1234.9,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.value.filename, 'محاضرة القلب.pdf');
  assert.equal(ok.value.title, 'محاضرة القلب.pdf');
  assert.equal(ok.value.text, 'نص طبي');
  assert.equal(ok.value.mimeType, 'application/pdf');
  assert.equal(ok.value.sizeBytes, 1234);

  const titled = normalizeIngestPayload({
    filename: 'file.pdf',
    title: 'عنوان مخصص',
    text: 'نص',
    sizeBytes: -10,
  });
  assert.equal(titled.value.title, 'عنوان مخصص');
  assert.equal(titled.value.sizeBytes, 0);
});

test('readLimitedJson يقرأ JSON صالحاً ويرفض التجاوز والأجسام غير الصالحة', async () => {
  const valid = await readLimitedJson(new Request(BASE, {
    method: 'POST',
    body: '{"a":1}',
  }));
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.body, { a: 1 });

  const invalid = await readLimitedJson(new Request(BASE, { method: 'POST', body: 'not json' }));
  assert.equal(invalid.ok, false);
  assert.equal(invalid.status, 400);

  const arrayBody = await readLimitedJson(new Request(BASE, { method: 'POST', body: '[1,2]' }));
  assert.equal(arrayBody.status, 400);

  const tooLarge = await readLimitedJson(
    new Request(BASE, { method: 'POST', body: JSON.stringify({ text: 'x'.repeat(200) }) }),
    32,
  );
  assert.equal(tooLarge.status, 413);

  const declared = await readLimitedJson(new Request(BASE, {
    method: 'POST',
    headers: { 'Content-Length': '999999' },
    body: '{"a":1}',
  }), 100);
  assert.equal(declared.status, 413);

  const noBody = await readLimitedJson(new Request(BASE));
  assert.equal(noBody.status, 400);
});

/* ── التمثيلات الدلالية ───────────────────────────────────────────────────── */
test('embedChunks يرسل task=retrieval.passage ويقسّم الدفعات ويرتّب النتائج', async () => {
  const inputs = Array.from({ length: EMBED_BATCH_SIZE + 1 }, (_, i) => `مقتطف ${i}`);
  const batches = [];
  await withFetch(
    async (url, init) => {
      assert.match(url, /api\.jina\.ai\/v1\/embeddings/);
      assert.equal(init.headers.Authorization, 'Bearer jina-key');
      const payload = JSON.parse(init.body);
      batches.push(payload);
      const data = payload.input.map((_, index) => ({
        index,
        embedding: Array(EMBED_DIMENSIONS).fill(index + 1),
      }));
      return jsonResponse({ data: data.reverse() });
    },
    async () => {
      const result = await embedChunks({ env: { JINA_API_KEY: 'jina-key' }, chunks: inputs });
      assert.equal(result.ok, true);
      assert.equal(result.embeddings.length, inputs.length);
      assert.equal(result.embeddings[0][0], 1);
      assert.equal(result.embeddings[EMBED_BATCH_SIZE - 1][0], EMBED_BATCH_SIZE);
    },
  );
  assert.equal(batches.length, 2);
  assert.equal(batches[0].input.length, EMBED_BATCH_SIZE);
  assert.equal(batches[1].input.length, 1);
  assert.equal(batches[0].task, 'retrieval.passage');
  assert.equal(batches[0].model, 'jina-embeddings-v3');
  assert.equal(batches[0].dimensions, EMBED_DIMENSIONS);
});

test('embedChunks يعيد أخطاء واضحة بلا رمي عند غياب المفتاح أو فشل الخدمة', async () => {
  const noKey = await embedChunks({ env: {}, chunks: ['نص'] });
  assert.equal(noKey.ok, false);
  assert.equal(noKey.status, 500);

  await withFetch(
    async () => new Response('rate', { status: 429 }),
    async () => {
      const failed = await embedChunks({ env: { JINA_API_KEY: 'k' }, chunks: ['نص'] });
      assert.equal(failed.ok, false);
      assert.equal(failed.status, 502);
      assert.match(failed.error, /HTTP 429/);
    },
  );

  await withFetch(
    async () => jsonResponse({ data: [{ index: 0, embedding: [1, 2, 3] }] }),
    async () => {
      const invalid = await embedChunks({ env: { JINA_API_KEY: 'k' }, chunks: ['نص'] });
      assert.equal(invalid.status, 502);
      assert.match(invalid.error, /غير صالح/);
    },
  );

  await withFetch(
    async () => { throw new Error('network down'); },
    async () => {
      const offline = await embedChunks({ env: { JINA_API_KEY: 'k' }, chunks: ['نص'] });
      assert.equal(offline.status, 502);
    },
  );
});

/* ── نقطة الفهرسة ─────────────────────────────────────────────────────────── */
test('فهرسة الملفات تعيد 405 لغير POST', () => {
  const response = ingestFallback();
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('Allow'), 'POST');
});

test('فهرسة الملفات ترفض الطلب بلا توكن أو بتوكن مرفوض قبل أي عمل مدفوع', async () => {
  const env = { JINA_API_KEY: 'jina-key', ...AUTH_TEST_ENV };
  await withFetch(
    async () => { throw new Error('لا يفترض الاتصال بالشبكة'); },
    async (calls) => {
      const missing = await ingestPost({
        request: post('/api/ingest-document', { filename: 'ملف.pdf', text: 'نص' }),
        env,
      });
      assert.equal(missing.status, 401);
      assert.equal(calls.length, 0);
    },
  );

  await withFetch(
    async (url) => (isAuthRequest(url) ? authErrorResponse(401) : new Response('x', { status: 500 })),
    async (calls) => {
      const rejected = await ingestPost({
        request: post(
          '/api/ingest-document',
          { filename: 'ملف.pdf', text: 'نص' },
          { Authorization: `Bearer ${fakeToken()}` },
        ),
        env,
      });
      assert.equal(rejected.status, 401);
      assert.equal(calls.length, 1, 'توقف عند التحقق من الجلسة');
    },
  );
});

test('فهرسة الملفات تتحقق من الجسم قبل استهلاك الحصة', async () => {
  const token = fakeToken();
  const env = { JINA_API_KEY: 'jina-key', ...AUTH_TEST_ENV };
  await withFetch(pipelineMock(), async (calls) => {
    const missingName = await ingestPost({
      request: post('/api/ingest-document', { text: 'نص' }, { Authorization: `Bearer ${token}` }),
      env,
    });
    assert.equal(missingName.status, 400);

    const tooLong = await ingestPost({
      request: post(
        '/api/ingest-document',
        { filename: 'ملف.pdf', text: 'س'.repeat(MAX_INGEST_CHARS + 1) },
        { Authorization: `Bearer ${token}` },
      ),
      env,
    });
    assert.equal(tooLong.status, 413);
    const body = await tooLong.json();
    assert.match(body.error, /أطول من الحد/);
    assert.equal(calls.filter((call) => !isAuthRequest(call.url)).length, 0);
  });
});

test('الفهرسة الكاملة تفكّك النص وتولّد التمثيلات وتحفظ المستند والمقتطفات', async () => {
  resetRateLimits();
  const token = fakeToken({ sub: 'user-ingest' });
  const text = 'القلب عضو عضلي يضخ الدم إلى أنحاء الجسم عبر الأوعية الدموية. '.repeat(80);
  const env = { JINA_API_KEY: 'jina-key', ...AUTH_TEST_ENV };
  const expectedChunks = chunkText(text);
  assert.ok(expectedChunks.length >= 2);

  await withFetch(pipelineMock(), async (calls) => {
    const response = await ingestPost({
      request: post(
        '/api/ingest-document',
        {
          filename: 'محاضرة القلب.pdf',
          title: 'محاضرة القلب',
          mimeType: 'application/pdf',
          sizeBytes: 12345.9,
          text,
        },
        { Authorization: `Bearer ${token}` },
      ),
      env,
    });
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.success, true);
    assert.equal(body.documentId, 'doc-test-1');
    assert.equal(body.chunks, expectedChunks.length);

    const jinaCalls = calls.filter((call) => call.url.includes('api.jina.ai'));
    assert.equal(jinaCalls.length, 1);
    const jinaBody = JSON.parse(jinaCalls[0].init.body);
    assert.equal(jinaBody.task, 'retrieval.passage');
    assert.equal(jinaBody.dimensions, 1024);
    assert.deepEqual(jinaBody.input, expectedChunks);

    const docCall = calls.find((call) => call.url.includes('/rest/v1/documents?select=id'));
    assert.ok(docCall);
    assert.equal(docCall.init.method, 'POST');
    assert.equal(docCall.init.headers.apikey, AUTH_TEST_ENV.VITE_SUPABASE_ANON_KEY);
    assert.equal(docCall.init.headers.Authorization, `Bearer ${token}`);
    const docRow = JSON.parse(docCall.init.body)[0];
    assert.equal(docRow.user_id, 'user-ingest');
    assert.equal(docRow.filename, 'محاضرة القلب.pdf');
    assert.equal(docRow.title, 'محاضرة القلب');
    assert.equal(docRow.mime_type, 'application/pdf');
    assert.equal(docRow.size_bytes, 12345);
    assert.equal(docRow.status, 'pending');
    assert.equal(docRow.chunk_count, expectedChunks.length);

    const chunkCall = calls.find((call) => call.url.includes('/rest/v1/document_chunks'));
    assert.ok(chunkCall);
    const rows = JSON.parse(chunkCall.init.body);
    assert.equal(rows.length, expectedChunks.length);
    rows.forEach((row, index) => {
      assert.equal(row.document_id, 'doc-test-1');
      assert.equal(row.chunk_index, index);
      assert.equal(row.content, expectedChunks[index]);
      assert.equal(row.embedding.length, EMBED_DIMENSIONS);
      assert.equal(row.metadata.filename, 'محاضرة القلب.pdf');
      assert.equal(row.metadata.title, 'محاضرة القلب');
      assert.equal(row.metadata.chunk_index, index);
    });
  });
  resetRateLimits();
});

test('فشل حفظ المقتطفات يتراجع عن المستند ولا يترك يتيماً', async () => {
  resetRateLimits();
  const token = fakeToken();
  const env = { JINA_API_KEY: 'jina-key', ...AUTH_TEST_ENV };
  await withFetch(pipelineMock({ failChunks: true }), async (calls) => {
    const response = await ingestPost({
      request: post(
        '/api/ingest-document',
        { filename: 'ملف.pdf', text: 'نص طبي قصير للاختبار.' },
        { Authorization: `Bearer ${token}` },
      ),
      env,
    });
    assert.equal(response.status, 502);
    const body = await response.json();
    assert.match(body.error, /مقتطفات/);
    const rollback = calls.find(
      (call) => call.init.method === 'DELETE' && call.url.includes('/rest/v1/documents?id=eq.doc-test-1'),
    );
    assert.ok(rollback, 'حُذف المستند اليتيم بعد فشل المقتطفات');
    assert.equal(rollback.init.headers.Authorization, `Bearer ${token}`);
  });
  resetRateLimits();
});

test('فشل خدمة التمثيلات يوقف الفهرسة قبل أي كتابة في قاعدة البيانات', async () => {
  resetRateLimits();
  const token = fakeToken();
  const env = { JINA_API_KEY: 'jina-key', ...AUTH_TEST_ENV };
  await withFetch(pipelineMock({ failEmbed: true }), async (calls) => {
    const response = await ingestPost({
      request: post(
        '/api/ingest-document',
        { filename: 'ملف.pdf', text: 'نص طبي قصير للاختبار.' },
        { Authorization: `Bearer ${token}` },
      ),
      env,
    });
    assert.equal(response.status, 502);
    assert.equal(calls.some((call) => call.url.includes('/rest/v1/documents')), false);
    assert.equal(calls.some((call) => call.url.includes('/rest/v1/document_chunks')), false);
  });
  resetRateLimits();
});

test('السقف اليومي المشترك يوقف الفهرسة قبل خدمة التمثيلات', async () => {
  resetRateLimits();
  const token = fakeToken();
  const env = { JINA_API_KEY: 'jina-key', AI_DAILY_LIMIT: '1', ...AUTH_TEST_ENV };
  const body = { filename: 'ملف.pdf', text: 'نص طبي قصير للاختبار.' };
  await withFetch(pipelineMock(), async (calls) => {
    const first = await ingestPost({
      request: post('/api/ingest-document', body, { Authorization: `Bearer ${token}` }),
      env,
    });
    assert.equal(first.status, 200);

    const second = await ingestPost({
      request: post('/api/ingest-document', body, { Authorization: `Bearer ${token}` }),
      env,
    });
    assert.equal(second.status, 429);
    const error = await second.json();
    assert.match(error.error, /اليومي/);
    assert.equal(calls.filter((call) => call.url.includes('api.jina.ai')).length, 1);
    assert.equal(calls.filter((call) => call.url.includes('/rest/v1/documents') && call.init.method === 'POST').length, 1);
  });
  resetRateLimits();
});

test('حد الفهرسة لكل مستخدم مضبوط في RATE_PRESETS', () => {
  assert.deepEqual(RATE_PRESETS.ingest, { limit: 10, windowSec: 3600, label: 'فهرسة الملفات' });
});
