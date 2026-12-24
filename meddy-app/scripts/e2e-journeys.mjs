#!/usr/bin/env node
// e2e-journeys.mjs — رحلات المستخدم الحرجة من طرف لطرف في متصفح حقيقي.
//
// يشغّل dist محلياً + Chrome بلا واجهة عبر CDP (بلا اعتماديات جديدة)، يعترض
// طلبات Supabase ونقاط API بردود حتمية، ويتحقق من المسارات الحرجة:
//   1) ضيف: الترحيب → قائمة الانتظار → شاشة الدخول → تبديل إنشاء حساب → العودة.
//   2) طالب: تدرّب → التحدي اليومي → الإجابة على كل الأسئلة → شاشة النتيجة.
//   3) مكتبة: فهرسة ملف TXT للمدرّب → ظهور البطاقة → الحذف من الفهرس.
//   4) مدرّب: إرسال سؤال → استقبال بثّ SSE → عرض الإجابة والمصادر → حفظ المحادثة.
//   5) إدارة: مدير → تبويب القمع → مؤشرات ومراحل → تغيير الفترة → حالة الفراغ.
//
// الاستخدام:
//   npm run e2e            # يتطلب dist مبنياً + CHROME_PATH عند الحاجة
//
// المخرجات: ملخص في الطرفية + تقرير مفصّل في e2e-report.json.
// يفشل الأمر عند فشل أي رحلة أو وقوع استثناء جاف في الصفحة.

import { writeFileSync, existsSync, rmSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, dirname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const REPORT_PATH = join(ROOT, 'e2e-report.json');

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist غير مبني — شغّل npm run build أولاً.');
  process.exit(1);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p));
}

const CHROME = findChrome();
if (!CHROME) {
  console.error('لم يُعثر على Chrome — عيّن CHROME_PATH.');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
  '.riv': 'application/octet-stream',
  '.wasm': 'application/wasm',
};

const server = createServer(async (req, res) => {
  try {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    let file = normalize(join(DIST, url === '/' ? '/index.html' : url));
    if (!file.startsWith(normalize(DIST))) { res.writeHead(403); res.end(); return; }
    if (!existsSync(file)) file = join(DIST, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const PORT = server.address().port;
const BASE = `http://127.0.0.1:${PORT}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (let i = 0; i < 20; i += 1) {
  try {
    const probe = await fetch(`${BASE}/`);
    if (probe.ok) break;
  } catch { /* الخادم لم يجهز بعد */ }
  await sleep(150);
}

const profileDir = mkdtempSync(join(tmpdir(), 'meddy-e2e-'));
const DEBUG_PORT = 9000 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${DEBUG_PORT}`,
  '--disable-extensions',
  '--disable-background-networking',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${profileDir}`,
  'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });

let exitCode = 0;
let ws = null;

async function cleanup() {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { server.close(); } catch {}
  await sleep(250);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}

/* ── بيانات وهمية حتمية (بلا شبكة حقيقية) ─────────────────────────────────── */
const USER_ID = '00000000-0000-0000-0000-000000000001';
const FAKE_TOKEN = 'fake-access';
const PROFILE = {
  id: USER_ID,
  full_name: 'طالب تجريبي',
  faculty_slug: 'medicine',
  year: '5',
  target_subjects: ['Cardiology', 'Anatomy'],
  role: 'student',
  questionnaire_completed: true,
};
const INITIAL_DOCS = [{
  id: '00000000-0000-0000-0000-0000000000d1',
  user_id: USER_ID,
  title: 'محاضرة الفيزيولوجيا',
  filename: 'محاضرة الفيزيولوجيا.pdf',
  mime_type: 'application/pdf',
  size_bytes: 245760,
  status: 'pending',
  chunk_count: 12,
  created_at: '2026-02-28T09:00:00.000Z',
}];

const mock = {
  docs: [],
  conversations: [],
  messages: [],
  ingestCalls: [],
  coachCalls: [],
  reports: [],
  role: 'student',
  analytics: [],
  analyticsCalls: [],
  seq: 0,
};

function resetMock() {
  mock.docs = INITIAL_DOCS.map((d) => ({ ...d }));
  mock.conversations = [];
  mock.messages = [];
  mock.ingestCalls = [];
  mock.coachCalls = [];
  mock.reports = [];
  mock.role = 'student';
  mock.analytics = [];
  mock.analyticsCalls = [];
  mock.seq = 0;
}
resetMock();

/* ── أحداث قمع تجريبية للوحة الإدارة (تاريخ ثابت 2026-03-01 09:00 UTC) ─────── */
const ANALYTICS_BASE = Date.UTC(2026, 2, 1, 9, 0, 0);
function analyticsEvent(name, seconds, props = {}) {
  return { n: name, p: props, t: ANALYTICS_BASE + seconds * 1000 };
}
function analyticsRow(id, sessionId, events) {
  return {
    id,
    session_id: sessionId,
    created_at: new Date(ANALYTICS_BASE).toISOString(),
    events,
  };
}
function analyticsMockRows() {
  return [
    analyticsRow(1, 'e2e-a', [
      analyticsEvent('landing_view', 0),
      analyticsEvent('auth_signup', 20, { confirmed_now: true }),
      analyticsEvent('session_start', 40, { kind: 'normal' }),
      analyticsEvent('session_complete', 120, { passed: true, score: 80 }),
      analyticsEvent('streak', 120, { current: 1 }),
    ]),
    analyticsRow(2, 'e2e-b', [
      analyticsEvent('landing_view', 0),
      analyticsEvent('guest_trial_start', 15),
      analyticsEvent('waitlist_join', 20, { year: '5' }),
    ]),
    analyticsRow(3, 'e2e-c', [
      analyticsEvent('landing_view', 0),
      analyticsEvent('auth_signup', 10, { confirmed_now: true }),
      analyticsEvent('session_start', 30, { kind: 'daily' }),
      analyticsEvent('session_complete', 90, { passed: true, score: 90 }),
      analyticsEvent('streak', 90, { current: 3 }),
      analyticsEvent('exam_start', 100, { total: 10 }),
      analyticsEvent('hearts_purchase', 110, { ok: true }),
    ]),
    analyticsRow(4, 'e2e-d', [
      analyticsEvent('auth_login', 0),
      analyticsEvent('session_start', 10, { kind: 'review' }),
      analyticsEvent('session_complete', 80, { passed: true, score: 95 }),
      analyticsEvent('streak', 80, { current: 7 }),
      analyticsEvent('review_start', 90, { size: 5 }),
      analyticsEvent('exam_complete', 95, { score: 80 }),
    ]),
  ];
}

function parseJson(raw) {
  if (typeof raw !== 'string' || !raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

function headerValue(headers, name) {
  if (!headers || typeof headers !== 'object') return '';
  const key = Object.keys(headers).find((k) => k.toLowerCase() === name.toLowerCase());
  return key ? String(headers[key]) : '';
}

function eqIdFromUrl(url) {
  const param = new URL(url).searchParams.get('id') || '';
  return param.startsWith('eq.') ? param.slice(3) : param;
}

const CORS = [
  { name: 'Access-Control-Allow-Origin', value: '*' },
  { name: 'Access-Control-Allow-Headers', value: '*' },
  { name: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,DELETE,OPTIONS' },
];
const JSON_HEADERS = [...CORS, { name: 'Content-Type', value: 'application/json' }];

const SSE_BODY = [
  {
    type: 'meta',
    mode: 'files',
    grounded: true,
    sources: [{ title: 'محاضرة الفيزيولوجيا', similarity: 0.91 }],
  },
  { type: 'delta', text: 'إجابة ' },
  { type: 'delta', text: 'تجريبية من المدرّب.' },
  { type: 'done' },
].map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');

/* ── توصيل CDP ────────────────────────────────────────────────────────────── */
let send = null;
let evalCount = 0;
let navSeq = 0;
const pageErrors = [];

async function connect() {
  let targets = [];
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`);
      targets = await res.json();
      if (targets.length) break;
    } catch {}
    await sleep(150);
  }
  const target = targets.find((t) => t.type === 'page') || targets[0];
  if (!target) throw new Error('Chrome لم يبدأ');

  const pending = new Map();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params?.exceptionDetails;
      pageErrors.push(`exception: ${d?.exception?.description || d?.text || ''} @ ${d?.url || ''}:${d?.lineNumber ?? ''}`);
      return;
    }
    if (msg.method === 'Fetch.requestPaused') {
      handlePaused(msg.params);
    }
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  send = (method, params = {}) => new Promise((resolveMessage) => {
    evalCount += 1;
    pending.set(evalCount, resolveMessage);
    ws.send(JSON.stringify({ id: evalCount, method, params }));
  });

  await send('Fetch.enable', {
    patterns: [
      { urlPattern: '*supabase.co*', requestStage: 'Request' },
      { urlPattern: '*/api/ingest-document*', requestStage: 'Request' },
      { urlPattern: '*/api/langgraph*', requestStage: 'Request' },
      { urlPattern: '*/api/analytics*', requestStage: 'Request' },
    ],
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setTimezoneOverride', { timezoneId: 'UTC' });
  await send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      const FIXED = Date.UTC(2026, 2, 1, 10, 0, 0);
      const RealDate = Date;
      class FixedDate extends RealDate {
        constructor(...args) {
          if (args.length === 0) super(FIXED);
          else super(...args);
        }
        static now() { return FIXED; }
      }
      FixedDate.UTC = RealDate.UTC;
      FixedDate.parse = RealDate.parse;
      window.Date = FixedDate;
      const css = '*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;caret-color:transparent!important}';
      const inject = () => {
        const style = document.createElement('style');
        style.setAttribute('data-e2e-freeze', '1');
        style.textContent = css;
        (document.head || document.documentElement).appendChild(style);
      };
      if (document.documentElement) inject();
      document.addEventListener('DOMContentLoaded', inject);
    })();`,
  });
}

/* ── اعتراض الشبكة وردود وهمية حتمية ─────────────────────────────────────── */
function handlePaused({ requestId, request }) {
  const url = request.url || '';
  const method = (request.method || 'GET').toUpperCase();

  const reply = (status, headers, rawBody = '') => {
    send('Fetch.fulfillRequest', {
      requestId,
      responseCode: status,
      responseHeaders: headers,
      body: rawBody ? Buffer.from(rawBody, 'utf8').toString('base64') : '',
    });
  };
  const json = (status, payload) => reply(status, JSON_HEADERS, JSON.stringify(payload));
  const empty = (status = 204) => reply(status, CORS, '');

  if (method === 'OPTIONS') {
    empty(204);
    return;
  }

  /* Supabase Auth */
  if (url.includes('/auth/v1/user')) {
    json(200, {
      id: USER_ID,
      email: 'qa@example.test',
      aud: 'authenticated',
      role: 'authenticated',
      app_metadata: {},
      user_metadata: {},
    });
    return;
  }

  /* Supabase REST */
  if (url.includes('/rest/v1/profiles')) {
    if (method === 'GET') {
      const idParam = new URL(url).searchParams.get('id') || '';
      const profile = { ...PROFILE, role: mock.role };
      json(200, idParam.startsWith('eq.') ? profile : [profile]);
    } else {
      empty(204);
    }
    return;
  }
  if (url.includes('/rest/v1/analytics_events')) {
    if (method === 'GET') {
      mock.analyticsCalls.push(url);
      json(200, mock.analytics);
    } else {
      empty(204);
    }
    return;
  }
  if (url.includes('/rest/v1/documents')) {
    if (method === 'DELETE') {
      const id = eqIdFromUrl(url);
      mock.docs = mock.docs.filter((d) => d.id !== id);
      empty(204);
      return;
    }
    if (method === 'GET') {
      json(200, mock.docs);
      return;
    }
    empty(201);
    return;
  }
  if (url.includes('/rest/v1/conversations')) {
    if (method === 'POST') {
      const body = parseJson(request.postData) || {};
      mock.seq += 1;
      const conv = {
        id: `conv-e2e-${mock.seq}`,
        user_id: USER_ID,
        title: body.title || 'محادثة جديدة',
        created_at: '2026-03-01T10:00:00.000Z',
        updated_at: '2026-03-01T10:00:00.000Z',
      };
      mock.conversations.unshift(conv);
      json(200, conv);
      return;
    }
    if (method === 'GET') {
      json(200, mock.conversations);
      return;
    }
    if (method === 'PATCH') {
      const id = eqIdFromUrl(url);
      const conv = mock.conversations.find((c) => c.id === id);
      const body = parseJson(request.postData) || {};
      if (conv) Object.assign(conv, body, { updated_at: '2026-03-01T10:02:00.000Z' });
      empty(204);
      return;
    }
    if (method === 'DELETE') {
      const id = eqIdFromUrl(url);
      mock.conversations = mock.conversations.filter((c) => c.id !== id);
      empty(204);
      return;
    }
    empty(204);
    return;
  }
  if (url.includes('/rest/v1/messages')) {
    if (method === 'POST') {
      const body = parseJson(request.postData) || {};
      mock.seq += 1;
      const message = {
        id: `msg-e2e-${mock.seq}`,
        conversation_id: body.conversation_id,
        role: body.role,
        content: body.content,
        created_at: '2026-03-01T10:00:30.000Z',
      };
      mock.messages.push(message);
      json(200, message);
      return;
    }
    if (method === 'GET') {
      json(200, mock.messages);
      return;
    }
    empty(204);
    return;
  }
  if (url.includes('/rest/v1/answer_reports')) {
    if (method === 'POST') {
      const body = parseJson(request.postData);
      mock.reports.push(...(Array.isArray(body) ? body : [body]));
      empty(201);
      return;
    }
    if (method === 'GET') {
      json(200, mock.reports);
      return;
    }
    empty(204);
    return;
  }
  if (url.includes('/rest/v1/')) {
    json(200, []);
    return;
  }

  /* نقاط API المحلية */
  if (url.includes('/api/ingest-document')) {
    if (method !== 'POST') {
      json(405, { error: 'method not allowed' });
      return;
    }
    const auth = headerValue(request.headers, 'authorization');
    if (auth !== `Bearer ${FAKE_TOKEN}`) {
      json(401, { error: 'انتهت الجلسة. سجّل الدخول من جديد.' });
      return;
    }
    const body = parseJson(request.postData) || {};
    if (!body.filename || !body.text) {
      json(400, { error: 'بيانات الملف ناقصة.' });
      return;
    }
    mock.ingestCalls.push({ auth, body });
    const doc = {
      id: 'doc-ingested-e2e',
      user_id: USER_ID,
      title: body.title || body.filename,
      filename: body.filename,
      mime_type: body.mimeType || 'text/plain',
      size_bytes: Number.isFinite(body.sizeBytes) ? body.sizeBytes : 0,
      status: 'pending',
      chunk_count: 2,
      created_at: '2026-03-01T10:01:00.000Z',
    };
    mock.docs = [doc, ...mock.docs.filter((d) => d.id !== doc.id)];
    json(200, { success: true, documentId: doc.id, chunks: 2 });
    return;
  }
  if (url.includes('/api/langgraph')) {
    if (method !== 'POST') {
      json(405, { error: 'method not allowed' });
      return;
    }
    const auth = headerValue(request.headers, 'authorization');
    if (auth !== `Bearer ${FAKE_TOKEN}`) {
      json(401, { error: 'انتهت الجلسة. سجّل الدخول من جديد.' });
      return;
    }
    mock.coachCalls.push({ auth, body: parseJson(request.postData) || {} });
    reply(200, [...CORS, { name: 'Content-Type', value: 'text/event-stream; charset=utf-8' }], SSE_BODY);
    return;
  }
  if (url.includes('/api/analytics')) {
    empty(204);
    return;
  }

  // أي مسار غير معترَض: نرفضه بوضوح كي لا يمرّ طلب حقيقي بالخطأ.
  json(404, { error: 'not mocked' });
}

/* ── مساعدات الصفحة ───────────────────────────────────────────────────────── */
async function evaluate(expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.result?.exceptionDetails) {
    const d = res.result.exceptionDetails;
    throw new Error(`evaluate failed: ${d?.exception?.description || d?.text || ''}`);
  }
  return res.result?.result?.value;
}

async function waitFor(expression, label, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    const ok = await evaluate(`(() => { try { return !!(${expression}); } catch { return false; } })()`).catch(() => false);
    if (ok) return;
    if (Date.now() > deadline) throw new Error(`انتهت مهلة الانتظار: ${label}`);
    await sleep(120);
  }
}

function assert(condition, label) {
  if (!condition) throw new Error(`فشل التحقق: ${label}`);
}

async function open(hash = '') {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    navSeq += 1;
    const url = hash ? `${BASE}/?e2e=${navSeq}#/${hash}` : `${BASE}/?e2e=${navSeq}`;
    const res = await send('Page.navigate', { url });
    const failure = res?.error?.message || res?.result?.errorText;
    if (!failure) return;
    if (attempt === 3) throw new Error(`تعذّر فتح ${url}: ${failure}`);
    await sleep(300 * attempt);
  }
}

const SHELL_READY = `!!document.querySelector('main h1') && !!document.querySelector('.skip-link')`;
const LANDING_READY = `!!document.querySelector('main h1') && !document.querySelector('.skip-link') && document.querySelector('main').innerText.includes('احجز مقعدك')`;

const FAKE_SESSION = `(() => {
  const session = {
    access_token: '${FAKE_TOKEN}', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 36000,
    user: { id: '${USER_ID}', email: 'qa@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} },
  };
  localStorage.setItem('sb-placeholder-auth-token', JSON.stringify(session));
  localStorage.setItem('meddy_onboarded_v1', '1');
  localStorage.setItem('meddy_reduce_motion_v1', '1');
})()`;

async function loggedIn(hash) {
  const onOrigin = await evaluate(`location.origin === ${JSON.stringify(BASE)}`).catch(() => false);
  if (!onOrigin) {
    await open('');
    await sleep(400);
  }
  await evaluate(`localStorage.clear(); localStorage.setItem('theme', 'light');`);
  await evaluate(FAKE_SESSION);
  await open(hash);
  await waitFor(SHELL_READY, `شاشة ${hash} بالجلسة التجريبية`);
  await sleep(250);
}

/** ينقر أول زر ظاهر نصّه يطابق (أو يحتوي) النص المطلوب داخل النطاق. */
async function clickByText(text, { exact = false, root = 'main' } = {}) {
  return evaluate(`(() => {
    const scope = document.querySelector(${JSON.stringify(root)}) || document;
    const want = ${JSON.stringify(text)};
    const buttons = [...scope.querySelectorAll('button, [role="tab"], a')];
    const match = buttons.find((el) => {
      if (el.disabled) return false;
      const t = (el.textContent || '').replace(/\\s+/g, ' ').trim();
      return ${exact ? 't === want' : 't.includes(want)'};
    });
    if (!match) return false;
    match.click();
    return true;
  })()`);
}

/** يعيّن قيمة حقل React عبر native setter ثم يطلق حدث input. */
async function setField(selector, value) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
    setter.call(el, ${JSON.stringify(value)});
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
}

/** يرفق ملفاً حقيقياً بحقل file داخل الصفحة (لا يمكن تعيين input.files مباشرة). */
async function setFile(selector, { name, type, content }) {
  return evaluate(`(() => {
    const input = document.querySelector(${JSON.stringify(selector)});
    if (!input) return false;
    const file = new File([${JSON.stringify(content)}], ${JSON.stringify(name)}, { type: ${JSON.stringify(type)} });
    const dt = new DataTransfer();
    dt.items.add(file);
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
}

/* ── الرحلات ──────────────────────────────────────────────────────────────── */
async function journeyGuestToAuth() {
  // ملف تعريف Chrome جديد في كل تشغيل، لذا يبدأ التخزين المحلي فارغاً.
  await open('');
  await waitFor(LANDING_READY, 'شاشة الترحيب');
  assert(await evaluate(`document.querySelector('main').innerText.includes('احجز مقعدك مجاناً')`), 'زر الترحيب الأساسي ظاهر');

  assert(await clickByText('جرّب سؤالاً الآن', { exact: true }), 'فتح السؤال التجريبي للضيف');
  await waitFor(
    `(() => { const el = document.querySelector('#guest-trial'); return !!el && el.innerText.includes('ما هو المسار الطبيعي للجهد الكهربائي في القلب؟'); })()`,
    'ظهور السؤال التجريبي',
  );
  assert(await evaluate(`document.querySelector('button[aria-controls="guest-trial-slot"]')?.getAttribute('aria-expanded') === 'true'`), 'الزر يعلن حالة الكشف');
  assert(await clickByText('العقدة الجيبية → العقدة الأذينية البطينية → حزمة هيز', { exact: true }), 'اختيار الإجابة الصحيحة للسؤال التجريبي');
  await waitFor(
    `(() => { const el = document.querySelector('#guest-trial'); return !!el && el.innerText.includes('إجابة صحيحة.') && el.innerText.includes('يبدأ النبض من العقدة الجيبية'); })()`,
    'الشرح الفوري للسؤال التجريبي',
  );
  assert(await clickByText('أنشئ حسابك المجاني', { exact: true }), 'التحويل من التجربة إلى إنشاء الحساب');
  await waitFor(`!!document.querySelector('#waitlist-name')`, 'نموذج قائمة الانتظار');
  assert(await evaluate(`document.querySelectorAll('#waitlist-faculty option').length >= 4`), 'خيارات الكليات ظاهرة');

  assert(await clickByText('تسجيل الدخول الآن', { exact: true }), 'الانتقال من الانتظار إلى الدخول');
  await waitFor(`!!document.querySelector('input[name="email"]') && !!document.querySelector('input[name="password"]')`, 'حقول الدخول');
  assert(await evaluate(`document.querySelector('input[name="email"]').required && document.querySelector('input[name="password"]').required`), 'حقول الدخول إلزامية');

  assert(await clickByText('أنشئ حساباً', { exact: true }), 'تبديل الوضع إلى إنشاء حساب');
  await waitFor(`document.body.innerText.includes('إنشاء حساب جديد') && document.body.innerText.includes('6 أحرف على الأقل')`, 'وضع إنشاء الحساب');

  assert(await clickByText('الرئيسية', { exact: true }), 'العودة من الدخول إلى الترحيب');
  await waitFor(LANDING_READY, 'عودة شاشة الترحيب');
}

async function journeyDailyChallenge() {
  await loggedIn('practice');
  await waitFor(`document.body.innerText.includes('التحدي اليومي')`, 'لوحة التحدي اليومي');
  assert(await clickByText('ابدأ التحدي', { exact: true }), 'بدء التحدي اليومي');
  await waitFor(`!!document.querySelector('[role="progressbar"][aria-label="تقدّم الجلسة"]')`, 'شاشة السؤال الأولى');

  const total = await evaluate(`Number(document.querySelector('[role="progressbar"][aria-label="تقدّم الجلسة"]').getAttribute('aria-valuemax'))`);
  assert(Number.isFinite(total) && total >= 8, 'عدد أسئلة التحدي اليومي 8 على الأقل');

  for (let i = 0; i < total; i += 1) {
    const questionReady = `!!document.querySelector('[role="progressbar"][aria-label="تقدّم الجلسة"]') && [...document.querySelectorAll('main button')].some((b) => (b.textContent || '').includes('لا أعرف'))`;
    await waitFor(questionReady, `السؤال ${i + 1}`);
    const skipped = await clickByText('لا أعرف');
    assert(skipped, `النقر على لا أعرف في السؤال ${i + 1}`);
    await waitFor(`document.body.innerText.includes('الإجابة الصحيحة')`, `شرح السؤال ${i + 1}`);

    const last = i === total - 1;
    const advanced = await clickByText(last ? 'إنهاء الجلسة' : 'متابعة', { exact: true });
    assert(advanced, last ? 'إنهاء الجلسة' : `متابعة بعد السؤال ${i + 1}`);

    if (!last) {
      await waitFor(
        `Number(document.querySelector('[role="progressbar"][aria-label="تقدّم الجلسة"]')?.getAttribute('aria-valuenow')) === ${i + 1} && [...document.querySelectorAll('main button')].some((b) => (b.textContent || '').includes('لا أعرف'))`,
        `السؤال ${i + 2}`,
      );
    }
  }

  await waitFor(
    `document.body.innerText.includes('انتهى التحدي') && document.body.innerText.includes(${JSON.stringify(`0 من ${total} إجابة صحيحة`)})`,
    'شاشة نتيجة التحدي اليومي',
  );
}

async function journeyLibraryIndexing() {
  resetMock();
  await loggedIn('files');
  await waitFor(`document.body.innerText.includes('المكتبة') && document.body.innerText.includes('محاضرة الفيزيولوجيا')`, 'شاشة المكتبة وبطاقة الملف');

  assert(await clickByText('فهرسة للمدرّب', { exact: true }), 'فتح لوحة الفهرسة');
  await waitFor(`!!document.querySelector('#index-document-file')`, 'حقل اختيار ملف الفهرسة');

  assert(await setFile('#index-document-file', {
    name: 'محاضرة-تجريبية.txt',
    type: 'text/plain',
    content: 'نص تجريبي للفهرسة داخل المتصفح.',
  }), 'إرفاق ملف TXT');
  await waitFor(`document.body.innerText.includes('محاضرة-تجريبية.txt')`, 'ظهور اسم الملف المختار');

  assert(await clickByText('فهرسة الملف', { exact: true }), 'إرسال الفهرسة');
  await waitFor(`document.body.innerText.includes('تمت فهرسة')`, 'رسالة نجاح الفهرسة');

  const call = mock.ingestCalls[mock.ingestCalls.length - 1];
  assert(call && call.auth === `Bearer ${FAKE_TOKEN}`, 'إرسال توكن الجلسة مع الفهرسة');
  assert(call.body.filename === 'محاضرة-تجريبية.txt', 'اسم الملف في طلب الفهرسة');
  assert(call.body.text.includes('نص تجريبي للفهرسة'), 'النص المستخرج في طلب الفهرسة');

  await waitFor(
    `[...document.querySelectorAll('main button')].filter((b) => (b.textContent || '').trim() === 'حذف من الفهرس').length === 2`,
    'ظهور البطاقة المفهرسة الجديدة',
  );

  assert(await clickByText('حذف من الفهرس', { exact: true }), 'طلب حذف الملف المفهرس');
  await waitFor(`!!document.querySelector('[role="alertdialog"]')`, 'حوار تأكيد الحذف');
  assert(await clickByText('تأكيد', { exact: true, root: '[role="alertdialog"]' }), 'تأكيد الحذف');
  await waitFor(
    `[...document.querySelectorAll('main button')].filter((b) => (b.textContent || '').trim() === 'حذف من الفهرس').length === 1`,
    'اختفاء البطاقة المحذوفة',
  );
  assert(mock.docs.every((d) => d.id !== 'doc-ingested-e2e'), 'حذف المستند من التخزين');
}

async function journeyCoachChat() {
  resetMock();
  await loggedIn('chat');
  await waitFor(`!!document.querySelector('textarea[aria-label="اكتب سؤالك للمدرّب"]')`, 'حقل سؤال المدرّب');
  await waitFor(`document.body.innerText.includes('مرحباً بك')`, 'ترحيب المدرّب');

  assert(await setField('textarea[aria-label="اكتب سؤالك للمدرّب"]', 'ما سبب ألم الصدر؟'), 'كتابة السؤال');
  await waitFor(`!document.querySelector('button[aria-label="إرسال"]')?.disabled`, 'تفعيل زر الإرسال');
  assert(await evaluate(`(() => { document.querySelector('button[aria-label="إرسال"]').click(); return true; })()`), 'إرسال السؤال');

  await waitFor(`document.body.innerText.includes('إجابة تجريبية من المدرّب.')`, 'وصول الإجابة المتدفقة');
  await waitFor(`document.body.innerText.includes('من ملفاتك') && document.body.innerText.includes('محاضرة الفيزيولوجيا')`, 'شارة المصادر');

  const call = mock.coachCalls[mock.coachCalls.length - 1];
  assert(call && call.auth === `Bearer ${FAKE_TOKEN}`, 'إرسال توكن الجلسة مع سؤال المدرّب');
  assert(call.body.query === 'ما سبب ألم الصدر؟' && call.body.stream === true, 'عقد طلب المدرّب');

  // حفظ رسالتي الطالب والمدرّب يجري بعد انتهاء البثّ؛ نمنحه مهلة قصيرة.
  const saved = async (role) => mock.messages.some((m) => m.role === role && typeof m.content === 'string' && m.content.length > 0);
  for (let i = 0; i < 40 && !((await saved('user')) && (await saved('assistant'))); i += 1) await sleep(100);
  assert(mock.conversations.length >= 1, 'إنشاء المحادثة');
  assert(await saved('user') && await saved('assistant'), 'حفظ رسالتي المستخدم والمدرّب');

  // الإبلاغ عن خطأ في الإجابة: حوار متاح، ملاحظة اختيارية، وحفظ البلاغ في جدول answer_reports.
  await waitFor(
    `[...document.querySelectorAll('main button')].some((b) => (b.textContent || '').trim() === 'الإبلاغ عن خطأ')`,
    'ظهور زر الإبلاغ عن خطأ',
  );
  assert(await clickByText('الإبلاغ عن خطأ', { exact: true }), 'فتح حوار البلاغ');
  await waitFor(
    `!!document.querySelector('[role="dialog"][aria-modal="true"]') && document.body.innerText.includes('الإبلاغ عن خطأ في الإجابة')`,
    'حوار الإبلاغ عن خطأ',
  );
  assert(await setField('#report-answer-note', 'الإجابة تحتاج توضيحاً'), 'كتابة ملاحظة البلاغ');
  assert(await clickByText('إرسال البلاغ', { exact: true, root: '[role="dialog"]' }), 'إرسال البلاغ');
  await waitFor(
    `!document.querySelector('[role="dialog"]') && [...document.querySelectorAll('main button')].some((b) => (b.textContent || '').trim() === 'تم إرسال البلاغ')`,
    'إغلاق الحوار وتأكيد إرسال البلاغ',
  );
  const report = mock.reports[0];
  assert(report && report.user_id === USER_ID, 'ربط البلاغ بالمستخدم');
  assert(report.conversation_id === mock.conversations[0].id, 'ربط البلاغ بالمحادثة');
  assert(report.question_excerpt === 'ما سبب ألم الصدر؟', 'مقتطف السؤال في البلاغ');
  assert(report.answer_excerpt.includes('إجابة تجريبية من المدرّب.'), 'مقتطف الإجابة في البلاغ');
  assert(report.note === 'الإجابة تحتاج توضيحاً', 'ملاحظة الطالب محفوظة');

  // اقتراح متابعة محلي يُرسل سؤالاً ثانياً في المحادثة نفسها بلا توليد إضافي.
  await waitFor(
    `!!document.querySelector('[role="group"][aria-label="أسئلة متابعة مقترحة"]')`,
    'ظهور اقتراحات المتابعة بعد الإجابة',
  );
  assert(
    await clickByText('لخّص لي أهم النقاط من الملف', { exact: true, root: '[role="group"][aria-label="أسئلة متابعة مقترحة"]' }),
    'النقر على اقتراح المتابعة',
  );
  for (let i = 0; i < 50 && mock.coachCalls.length < 2; i += 1) await sleep(100);
  const second = mock.coachCalls[1];
  assert(second && second.body.query === 'لخّص لي أهم النقاط من الملف', 'إرسال نص الاقتراح كسؤال متابعة');
  const savedFollowUp = async () => mock.messages.some((m) => m.role === 'user' && m.content === 'لخّص لي أهم النقاط من الملف');
  for (let i = 0; i < 40 && !(await savedFollowUp()); i += 1) await sleep(100);
  assert(await savedFollowUp(), 'حفظ سؤال المتابعة في المحادثة نفسها');
  assert(mock.conversations.length === 1, 'لا محادثة جديدة للمتابعة');
}

async function journeyAdminFunnel() {
  resetMock();
  mock.role = 'admin';
  mock.analytics = analyticsMockRows();
  await loggedIn('admin');
  await waitFor(
    `!!document.querySelector('[role="tablist"][aria-label="أقسام لوحة الإدارة"]')`,
    'تبويبات لوحة الإدارة',
  );

  assert(await clickByText('القمع', { exact: true, root: '[role="tablist"]' }), 'فتح تبويب القمع');
  await waitFor(
    `document.body.innerText.includes('قمع المنتج') && document.body.innerText.includes('زمن أول سؤال (TTFQ)')`,
    'لوحة قمع المنتج',
  );
  await waitFor(
    `document.body.innerText.includes('30 ث') && document.body.innerText.includes('66.7%')`,
    'أرقام القمع المحسوبة',
  );

  const state = await evaluate(`(() => {
    const main = document.querySelector('main');
    const text = main.innerText;
    const pressed = [...main.querySelectorAll('[role="group"][aria-label="فترة القياس"] button')].map((b) => ({
      text: (b.textContent || '').trim(),
      pressed: b.getAttribute('aria-pressed'),
    }));
    return {
      stages: ['زيارة', 'تسجيل', 'أول جلسة', 'أول نجاح', 'إشارات مساندة', 'تجربة الضيف', 'قائمة الانتظار']
        .filter((label) => text.includes(label)),
      goalsMet: (text.match(/يحقق الهدف/g) || []).length,
      hasMethod: text.includes('المنهجية:') && text.includes('sessionStorage'),
      pressed,
    };
  })()`);
  assert(state.stages.length === 7, 'المراحل والإشارات المساندة ظاهرة');
  assert(state.goalsMet === 3, 'الأهداف الثلاثة تتحقق من البيانات التجريبية');
  assert(state.hasMethod, 'المنهجية موضحة');
  const active = state.pressed.find((b) => b.pressed === 'true');
  assert(active && active.text === 'آخر 30 يوماً', 'الفترة الافتراضية 30 يوماً');

  assert(mock.analyticsCalls.length >= 1, 'طلب قراءة analytics_events');
  const firstUrl = new URL(mock.analyticsCalls[0]);
  assert(firstUrl.pathname.endsWith('/rest/v1/analytics_events'), 'القراءة من جدول analytics_events');
  assert((firstUrl.searchParams.get('created_at') || '').startsWith('gte.'), 'تصفية الفترة على الخادم');

  // تبديل الفترة إلى 7 أيام يعيد الجلب من الخادم.
  const before = mock.analyticsCalls.length;
  assert(await clickByText('آخر 7 أيام', { exact: true }), 'اختيار فترة 7 أيام');
  for (let i = 0; i < 40 && mock.analyticsCalls.length === before; i += 1) await sleep(100);
  assert(mock.analyticsCalls.length > before, 'إعادة الجلب عند تغيير الفترة');
  await waitFor(
    `document.querySelector('[role="group"][aria-label="فترة القياس"] button[aria-pressed="true"]')?.textContent.includes('آخر 7 أيام')`,
    'تحديث الزر النشط للفترة',
  );

  // عند غياب الأحداث تظهر حالة فراغ واضحة بدل أرقام مضللة.
  mock.analytics = [];
  const beforeEmpty = mock.analyticsCalls.length;
  assert(await clickByText('آخر 90 يوماً', { exact: true }), 'اختيار فترة 90 يوماً');
  for (let i = 0; i < 40 && mock.analyticsCalls.length === beforeEmpty; i += 1) await sleep(100);
  await waitFor(
    `document.body.innerText.includes('لا توجد أحداث قياس في هذه الفترة بعد.')`,
    'حالة الفراغ في قمع المنتج',
  );
}

/* ── المشغّل والتقرير ─────────────────────────────────────────────────────── */
const report = { generatedAt: new Date().toISOString(), journeys: [] };

async function runJourney(name, fn) {
  const errorsBefore = pageErrors.length;
  const startedAt = Date.now();
  try {
    await fn();
    const thrown = pageErrors.slice(errorsBefore);
    if (thrown.length) throw new Error(`استثناء جاف في الصفحة: ${thrown[0]}`);
    report.journeys.push({ name, ok: true, ms: Date.now() - startedAt });
    console.log(`ok   ${name} (${Date.now() - startedAt}ms)`);
  } catch (err) {
    const message = err?.message || String(err);
    report.journeys.push({ name, ok: false, error: message, ms: Date.now() - startedAt });
    console.log(`FAIL ${name} — ${message}`);
    exitCode = 1;
  }
}

try {
  await connect();

  await runJourney('guest-to-auth', journeyGuestToAuth);
  await runJourney('daily-challenge', journeyDailyChallenge);
  await runJourney('library-indexing', journeyLibraryIndexing);
  await runJourney('coach-chat', journeyCoachChat);
  await runJourney('admin-funnel', journeyAdminFunnel);

  const passed = report.journeys.filter((j) => j.ok).length;
  report.summary = { journeys: report.journeys.length, passed };
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\n${passed}/${report.journeys.length} رحلة ناجحة`);
  if (passed !== report.journeys.length) {
    console.log(`التقرير الكامل: ${REPORT_PATH}`);
    exitCode = 1;
  }
} catch (err) {
  console.error(`فشل تشغيل رحلات E2E: ${err?.message || err}`);
  exitCode = 1;
} finally {
  await cleanup();
  process.exit(exitCode);
}
