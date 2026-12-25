import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildContextPrompt,
  coachEventStream,
  formatSources,
  onRequestPost as coachPost,
  sanitizeContext,
  sanitizeHistory,
} from '../functions/api/langgraph.js';
import {
  buildConversationHistory,
  buildStudentContext,
  consumeCoachStream,
} from '../src/lib/coachStream.js';
import {
  AUTH_TEST_ENV, authUserResponse, isAuthRequest,
} from './helpers/authMock.js';

const BASE = 'https://meddy.test';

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
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return mock(String(url), init);
  };
  try {
    return await run(calls);
  } finally {
    globalThis.fetch = original;
  }
}

function sseResponse(text) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(text));
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

function streamResponse(chunks) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

async function readText(response) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  return text;
}

/* ── سياق الطالب ──────────────────────────────────────────────────────────── */
test('buildStudentContext يستخرج الكلية والسنة والمواد فقط', () => {
  const context = buildStudentContext({
    full_name: 'طالب',
    email: 'a@b.c',
    faculty_name: 'كلية الطب',
    year: 4,
    target_subjects: ['تشريح', { name: 'داخلية' }, '', null, 'نسائية'],
  });
  assert.deepEqual(context, {
    faculty: 'كلية الطب',
    year: '4',
    subjects: ['تشريح', 'داخلية', 'نسائية'],
  });
  assert.equal(JSON.stringify(context).includes('a@b.c'), false);
  assert.equal(buildStudentContext(null), null);
  assert.equal(buildStudentContext({}), null);
});

test('buildStudentContext يقصّ القوائم والطول', () => {
  const context = buildStudentContext({
    faculty_name: 'x'.repeat(120),
    target_subjects: Array.from({ length: 12 }, (_, i) => `مادة-${i}`),
  });
  assert.equal(context.faculty.length, 80);
  assert.equal(context.subjects.length, 8);
});

test('buildConversationHistory يتجاهل الترحيب والفارغ ويقصّ الطول والعدد', () => {
  const messages = [
    { role: 'assistant', content: 'مرحباً بك' },
    { role: 'system', content: 'نظام' },
    { role: 'user', content: 'س1' },
    { role: 'assistant', content: '   ' },
    { role: 'assistant', content: 'ج1' },
    ...Array.from({ length: 12 }, (_, i) => ({ role: 'user', content: `س-${i}` })),
    { role: 'assistant', content: 'ن'.repeat(3000) },
  ];
  const history = buildConversationHistory(messages, { skip: ['مرحباً بك'], limit: 5 });
  assert.equal(history.length, 5);
  assert.equal(history[history.length - 1].content.length, 2000);
  assert.equal(history.some((m) => m.content === 'مرحباً بك' || m.content === 'نظام'), false);
  assert.deepEqual(buildConversationHistory(null), []);
});

test('sanitizeHistory الخادمي يطبّق الدورين والحدود', () => {
  const raw = [
    { role: 'system', content: 'x' },
    { role: 'user', content: '  ' },
    { role: 'tool', content: 'أداة' },
    { role: 'assistant', content: 'أ'.repeat(2500) },
    ...Array.from({ length: 14 }, (_, i) => ({ role: 'user', content: `س${i}` })),
  ];
  const history = sanitizeHistory(raw);
  assert.equal(history.length, 10);
  assert.ok(history.every((m) => m.role === 'user' || m.role === 'assistant'));
  assert.ok(history.every((m) => m.content.length <= 2000));
  assert.deepEqual(sanitizeHistory('x'), []);
});

test('sanitizeContext وbuildContextPrompt يبنيان سياقاً مختصراً', () => {
  const context = sanitizeContext({
    faculty: 'كلية الصيدلة', year: '2', subjects: ['صيدلانيات', '', 'عقاقير'], email: 'no@x.y',
  });
  assert.deepEqual(context, { faculty: 'كلية الصيدلة', year: '2', subjects: ['صيدلانيات', 'عقاقير'] });
  const prompt = buildContextPrompt(context);
  assert.match(prompt, /كلية الصيدلة/);
  assert.match(prompt, /السنة الدراسية: 2/);
  assert.match(prompt, /المواد الحالية: صيدلانيات، عقاقير/);
  assert.equal(prompt.includes('no@x.y'), false);
  assert.equal(buildContextPrompt(null), '');
  assert.equal(sanitizeContext({}), null);
});

/* ── المصادر ──────────────────────────────────────────────────────────────── */
test('formatSources يوحّد أسماء الملفات والتشابه والتكرار', () => {
  const sources = formatSources([
    {
      content: 'نص',
      similarity: 87.5,
      chunk_index: 2,
      metadata: { file_name: 'محاضرة القلب.pdf' },
    },
    { content: 'نص', title: 'ملخص', similarity: 0.7 },
    { content: 'نص', similarity: -1 },
    null,
  ]);
  assert.deepEqual(sources, [
    { title: 'محاضرة القلب.pdf', similarity: 0.875, chunkIndex: 2 },
    { title: 'ملخص', similarity: 0.7, chunkIndex: 1 },
    { title: 'ملف مرفوع', similarity: 0, chunkIndex: 2 },
  ]);
  assert.deepEqual(formatSources(null), []);
});

/* ── بثّ الخادم → العميل ─────────────────────────────────────────────────── */
test('coachEventStream يحوّل بثّ المزوّد إلى meta/delta/done حتى بلا سطر ختامي', async () => {
  const upstream = streamResponse([
    'data: {"choices":[{"delta":{"content":"الضغط"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":" هو"}}]}\n\ndata: {"choices":[{"delta":{"content":" قوة"}}]}',
  ]);
  const meta = { mode: 'general', grounded: false, sources: [], depth: 'simple' };
  const out = await readText(new Response(coachEventStream(upstream.body, meta)));
  const events = out
    .split('\n\n')
    .filter((block) => block.startsWith('data: '))
    .map((block) => JSON.parse(block.slice(6)));
  assert.equal(events[0].type, 'meta');
  assert.equal(events[0].mode, 'general');
  assert.deepEqual(events.filter((e) => e.type === 'delta').map((e) => e.text), ['الضغط', ' هو', ' قوة']);
  assert.equal(events[events.length - 1].type, 'done');
});

test('coachEventStream يُعلن خطأً إذا لم يصل أي نص', async () => {
  const upstream = streamResponse(['data: [DONE]\n\n']);
  const out = await readText(new Response(coachEventStream(upstream.body, {
    mode: 'general', grounded: false, sources: [], depth: 'simple',
  })));
  assert.match(out, /"type":"error"/);
  assert.match(out, /لم يصل رد/);
});

test('consumeCoachStream يقرأ الأحداث الموزّعة ويجمع النص', async () => {
  const response = streamResponse([
    'data: {"type":"meta","mode":"files","grounded":true,"sources":[{"title":"ملف.pdf","similarity":0.9,"chunkIndex":0}]}\n\n',
    'data: {"type":"delta","text":"أولاً"}\n\ndata: {"type":"del',
    'ta","text":" ثانياً"}\n\n',
    'data: {"type":"done"}\n\n',
  ]);
  const metas = [];
  const deltas = [];
  const result = await consumeCoachStream(response, {
    onMeta: (meta) => metas.push(meta),
    onDelta: (delta, full) => deltas.push([delta, full]),
  });
  assert.equal(result.text, 'أولاً ثانياً');
  assert.equal(result.completed, true);
  assert.equal(result.meta.mode, 'files');
  assert.equal(result.meta.sources[0].title, 'ملف.pdf');
  assert.equal(metas.length, 1);
  assert.deepEqual(deltas, [['أولاً', 'أولاً'], [' ثانياً', 'أولاً ثانياً']]);
});

test('consumeCoachStream يرمي رسالة حدث الخطأ أو البثّ الفارغ', async () => {
  await assert.rejects(
    () => consumeCoachStream(streamResponse([
      'data: {"type":"delta","text":"جزء"}\n\n',
      'data: {"type":"error","message":"انقطع الاتصال أثناء توليد الإجابة."}\n\n',
    ])),
    /انقطع الاتصال/,
  );
  await assert.rejects(
    () => consumeCoachStream(streamResponse(['data: {"type":"done"}\n\n'])),
    /لم يصل رد/,
  );
  await assert.rejects(() => consumeCoachStream({ body: null }), /تعذّر قراءة/);
});

/* ── نقطة النهاية: طلب البثّ مع السياق والتاريخ ───────────────────────────── */
test('المدرب يبثّ SSE مع المصادر ويُرسل التاريخ والسياق للنموذج', async () => {
  const upstreamSse = [
    'data: {"choices":[{"delta":{"content":"الضغط"}}]}\n\n',
    'data: {"choices":[{"delta":{"content":" قوة الدم."}}]}\n\n',
    'data: [DONE]\n\n',
  ].join('');
  await withFetch(
    async (url) => {
      if (isAuthRequest(url)) return authUserResponse('user-stream');
      if (url.includes('jina.ai')) {
        return new Response(JSON.stringify({ data: [{ embedding: [0.1, 0.2] }] }), {
          status: 200, headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('match_document_chunks')) {
        return new Response(JSON.stringify([
          {
            content: 'الضغط هو قوة الدم على جدار الوعاء.',
            similarity: 0.91,
            chunk_index: 0,
            metadata: { file_name: 'محاضرة-القلب.pdf' },
          },
        ]), { status: 200, headers: { 'Content-Type': 'application/json' } });
      }
      return sseResponse(upstreamSse);
    },
    async (calls) => {
      const response = await coachPost({
        request: post(
          '/api/langgraph',
          {
            query: 'ما هو ضغط الدم؟',
            depth: 'medium',
            stream: true,
            history: [
              { role: 'user', content: 'سؤال سابق' },
              { role: 'assistant', content: 'جواب سابق' },
              { role: 'system', content: 'محاولة حقن' },
            ],
            context: { faculty: 'كلية الطب', year: '3', subjects: ['داخلية'] },
          },
          { Authorization: `Bearer ${fakeToken({ sub: 'user-stream' })}` },
        ),
        env: {
          GROQ_API_KEYS: 'key',
          JINA_API_KEY: 'jina',
          ...AUTH_TEST_ENV,
        },
      });

      const authCall = calls.find((call) => isAuthRequest(call.url));
      assert.ok(authCall, 'التحقق من التوكن جرى عبر Supabase Auth');
      assert.equal(authCall.init.headers.apikey, AUTH_TEST_ENV.VITE_SUPABASE_ANON_KEY);
      assert.match(authCall.init.headers.Authorization, /^Bearer .+\..+\./);

      assert.equal(response.status, 200);
      assert.match(response.headers.get('content-type'), /text\/event-stream/);
      const text = await readText(response);
      const events = text
        .split('\n\n')
        .filter((block) => block.startsWith('data: '))
        .map((block) => JSON.parse(block.slice(6)));
      assert.equal(events[0].type, 'meta');
      assert.equal(events[0].mode, 'files');
      assert.equal(events[0].grounded, true);
      assert.equal(events[0].sources.length, 1);
      assert.equal(events[0].sources[0].title, 'محاضرة-القلب.pdf');
      assert.equal(events[0].sources[0].similarity, 0.91);
      assert.equal(events[0].sources[0].chunkIndex, 0);
      const answer = events.filter((e) => e.type === 'delta').map((e) => e.text).join('');
      assert.equal(answer, 'الضغط قوة الدم.');
      assert.equal(events[events.length - 1].type, 'done');

      const llmCall = calls.find((call) => call.url.includes('groq.com'));
      assert.ok(llmCall, 'استُدعي مزوّد الذكاء الاصطناعي');
      const payload = JSON.parse(llmCall.init.body);
      assert.equal(payload.stream, true);
      assert.equal(payload.stream_options, undefined);
      assert.equal(payload.max_completion_tokens, 700);
      assert.equal(payload.temperature, 0.4);
      const roles = payload.messages.map((m) => m.role);
      assert.deepEqual(roles, ['system', 'user', 'assistant', 'user']);
      assert.match(payload.messages[0].content, /قوة الدم على جدار الوعاء/);
      assert.match(payload.messages[0].content, /محاضرة-القلب\.pdf/);
      assert.match(payload.messages[0].content, /الكلية\/التخصص: كلية الطب/);
      assert.match(payload.messages[0].content, /السنة الدراسية: 3/);
      assert.equal(payload.messages[0].content.includes('محاولة حقن'), false);
      assert.equal(payload.messages[1].content, 'سؤال سابق');
      assert.equal(payload.messages[2].content, 'جواب سابق');
      assert.equal(payload.messages[3].content, 'ما هو ضغط الدم؟');
    },
  );
});

test('المدرب بلا ملفات يعلن إجابة عامة ويعيد JSON كاملاً عند غياب stream', async () => {
  const sseBody = JSON.stringify({ choices: [{ message: { content: 'إجابة عامة' } }] });
  await withFetch(
    async (url) => (isAuthRequest(url)
      ? authUserResponse('user-json')
      : new Response(sseBody, { status: 200, headers: { 'Content-Type': 'application/json' } })),
    async (calls) => {
      const response = await coachPost({
        request: post(
          '/api/langgraph',
          {
            query: 'سؤال',
            history: [{ role: 'user', content: 'سابق' }],
            context: { faculty: 'طب', subjects: [] },
          },
          { Authorization: `Bearer ${fakeToken({ sub: 'user-json' })}` },
        ),
        env: { GROQ_API_KEYS: 'key', ...AUTH_TEST_ENV },
      });
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.success, true);
      assert.equal(body.finalAnswer, 'إجابة عامة');
      assert.equal(body.mode, 'general');
      assert.deepEqual(body.sources, []);
      assert.equal(body.debugInfo.historyCount, 1);
      assert.equal(body.debugInfo.hasContext, true);
      const llmCall = calls.find((call) => call.url.includes('groq.com'));
      assert.ok(llmCall, 'استُدعي مزوّد الذكاء الاصطناعي');
      const payload = JSON.parse(llmCall.init.body);
      assert.equal(payload.max_tokens, 220, 'العمق الافتراضي simple');
      assert.match(payload.messages[0].content, /سياق الطالب/);
    },
  );
});

test('المدرب مع stream وبلا مفاتيح ذكاء اصطناعي يعيد 500 برسالة عامة بلا كشف إعدادات', async () => {
  await withFetch(
    async (url) => authUserResponse('user-nokey'),
    async () => {
      const response = await coachPost({
        request: post(
          '/api/langgraph',
          { query: 'سؤال', stream: true },
          { Authorization: `Bearer ${fakeToken({ sub: 'user-nokey' })}` },
        ),
        env: { ...AUTH_TEST_ENV },
      });
      assert.equal(response.status, 500);
      const body = await response.json();
      assert.equal(body.error, 'خدمة الذكاء الاصطناعي غير مهيأة على الخادم.');
      assert.equal(/GROQ_API_KEYS|OPENROUTER_KEY|details/.test(JSON.stringify(body)), false);
    },
  );
});

test('المدرب يعيد 405 لغير POST', async () => {
  const { onRequest } = await import('../functions/api/langgraph.js');
  const response = onRequest();
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('Allow'), 'POST');
});
