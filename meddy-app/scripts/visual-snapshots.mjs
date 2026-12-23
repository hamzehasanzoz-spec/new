#!/usr/bin/env node
// visual-snapshots.mjs — لقطات مرجعية للواجهة + مقارنة بكسلية حتمية.
//
// يشغّل dist محلياً + Chrome بلا واجهة مع اعتراض طلبات Supabase (بيانات وهمية ثابتة)
// وتاريخ ثابت (2026-03-01 10:00 UTC) وتعطيل الحركات، ثم يلتقط لقطات ويقارنها
// بخط الأساس في tests/visual/baseline. أي فرق يتجاوز حدّ التسامح يُفشل الأمر.
//
// الاستخدام:
//   npm run snapshots          # قارن بخط الأساس (يتطلب dist مبنياً)
//   npm run snapshots:update   # ولّد/حدّث خط الأساس
//
// متغيرات اختيارية: CHROME_PATH (مسار Chrome/Chromium)، SNAPSHOT_TOLERANCE (نسبة 0–1).

import { writeFileSync, readFileSync, existsSync, mkdirSync, rmSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, dirname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const BASELINE = join(ROOT, 'tests', 'visual', 'baseline');
const DIFF = join(ROOT, 'tests', 'visual', 'diff');
const UPDATE = process.argv.includes('--update');
const TOLERANCE = Number(process.env.SNAPSHOT_TOLERANCE || 0.01);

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

// تأكيد أن خادم dist يرد فعلاً قبل إقلاع Chrome (أول اتصال قد يبطؤ على CI).
for (let i = 0; i < 20; i += 1) {
  try {
    const probe = await fetch(`${BASE}/`);
    if (probe.ok) break;
  } catch {
    /* الخادم لم يجهز بعد */
  }
  await sleep(150);
}

const profileDir = mkdtempSync(join(tmpdir(), 'meddy-visual-'));
const DEBUG_PORT = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${DEBUG_PORT}`,
  '--hide-scrollbars',
  '--force-color-profile=srgb',
  '--disable-lcd-text',
  '--font-render-hinting=none',
  '--disable-extensions',
  '--disable-background-networking',
  '--no-first-run',
  '--no-default-browser-check',
  `--user-data-dir=${profileDir}`,
  'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
const chromeErrors = [];
chrome.stderr?.setEncoding?.('utf8');
chrome.stderr?.on?.('data', (chunk) => {
  for (const line of String(chunk).split(/\r?\n/)) {
    if (line.trim() && /ERROR|FATAL|Failed/i.test(line)) {
      chromeErrors.push(line.trim().slice(0, 200));
      if (chromeErrors.length > 4) chromeErrors.shift();
    }
  }
});

let exitCode = 0;
let ws = null;

async function cleanup() {
  try { ws?.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { server.close(); } catch {}
  await sleep(250);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}

try {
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

  let id = 0;
  const pending = new Map();
  const pageErrors = [];
  const pageEvents = [];
  let send;
  ws = new WebSocket(target.webSocketDebuggerUrl);
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
      return;
    }
    if (msg.method === 'Page.frameNavigated' && !msg.params?.frame?.parentId) {
      pageEvents.push(`navigated:${msg.params?.frame?.url}`);
      return;
    }
    if (msg.method === 'Page.loadEventFired') {
      pageEvents.push('load');
      return;
    }
    if (msg.method === 'Network.loadingFailed') {
      pageEvents.push(`failed:${msg.params?.errorText}:${msg.params?.blockedReason || ''}`);
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params?.exceptionDetails;
      pageErrors.push(`exception: ${d?.exception?.description || d?.text || ''} @ ${d?.url || ''}:${d?.lineNumber ?? ''}`);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled' && (msg.params?.type === 'error' || msg.params?.type === 'warning')) {
      const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? '').join(' ');
      pageErrors.push(`console.${msg.params.type}: ${text}`);
      return;
    }
    if (msg.method === 'Log.entryAdded') {
      const entry = msg.params?.entry || {};
      if (entry.level === 'error' || entry.level === 'warning') {
        pageErrors.push(`log.${entry.level}: ${entry.text || ''} ${entry.url || ''}`);
      }
      return;
    }
    if (msg.method === 'Fetch.requestPaused') {
      const { requestId, request } = msg.params;
      const url = request.url || '';
      let body = [];
      if (url.includes('/rest/v1/profiles')) {
        body = {
          id: '00000000-0000-0000-0000-000000000001',
          full_name: 'طالب تجريبي',
          faculty_slug: 'medicine',
          year: '5',
          target_subjects: ['Cardiology', 'Anatomy'],
          role: 'student',
          questionnaire_completed: true,
        };
      } else if (url.includes('/auth/v1/user')) {
        body = { id: '00000000-0000-0000-0000-000000000001', email: 'qa@example.test', aud: 'authenticated' };
      }
      const cors = [
        { name: 'Access-Control-Allow-Origin', value: '*' },
        { name: 'Access-Control-Allow-Headers', value: '*' },
        { name: 'Access-Control-Allow-Methods', value: 'GET,POST,PATCH,DELETE,OPTIONS' },
        { name: 'Content-Type', value: 'application/json' },
      ];
      if (request.method === 'OPTIONS') {
        send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: cors, body: '' });
        return;
      }
      send('Fetch.fulfillRequest', {
        requestId,
        responseCode: 200,
        responseHeaders: cors,
        body: Buffer.from(JSON.stringify(body)).toString('base64'),
      });
    }
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  send = (method, params = {}) => new Promise((resolveMessage) => {
    id += 1;
    pending.set(id, resolveMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Fetch.enable', { patterns: [{ urlPattern: '*supabase.co*', requestStage: 'Request' }] });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Emulation.setTimezoneOverride', { timezoneId: 'UTC' });

  // تاريخ ثابت + تعطيل الحركات + إخفاء مؤشّر الكتابة قبل تنفيذ أي سكربت للتطبيق.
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
        style.setAttribute('data-visual-freeze', '1');
        style.textContent = css;
        (document.head || document.documentElement).appendChild(style);
      };
      if (document.documentElement) inject();
      document.addEventListener('DOMContentLoaded', inject);
    })();`,
  });

  const evaluate = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    return res.result?.result?.value;
  };
  const setViewport = (width, height, mobile) => send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile,
  });
  const describePage = async () => {
    const state = await evaluate(`JSON.stringify({
      href: location.href,
      ready: document.readyState,
      title: document.title,
      hasMain: !!document.querySelector('main'),
      text: (document.body ? document.body.innerText : '').replace(/\\s+/g, ' ').slice(0, 160),
    })`).catch(() => null);
    const errs = pageErrors.slice(-5).join(' | ');
    const evts = pageEvents.slice(-8).join(' | ');
    const cerr = chromeErrors.join(' | ');
    return `state=${state || 'unreachable'}${errs ? ` errors=${errs}` : ''}${evts ? ` events=${evts}` : ''}${cerr ? ` chrome=${cerr}` : ''}`;
  };
  // انتظار شرط داخل الصفحة بدل مدد ثابتة: أجهزة CI أبطأ من الجهاز المحلي.
  const waitFor = async (expression, label, timeoutMs = 25000) => {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const ok = await evaluate(`(() => { try { return !!(${expression}); } catch { return false; } })()`).catch(() => false);
      if (ok) return;
      if (Date.now() > deadline) throw new Error(`انتهت مهلة الانتظار: ${label} — ${await describePage()}`);
      await sleep(120);
    }
  };
  const settle = async (wait = 250) => {
    await evaluate(`(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return true;
    })()`).catch(() => {});
    await sleep(wait);
  };
  const capture = async () => {
    const res = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    return Buffer.from(res.result.data, 'base64');
  };
  const buttonShown = (text) => `[...document.querySelectorAll('main button')].some((el) => (el.textContent || '').includes(${JSON.stringify(text)}) && !el.disabled)`;
  const clickByText = (text) => evaluate(`(() => {
    const b = [...document.querySelectorAll('main button')].find((el) => (el.textContent || '').includes(${JSON.stringify(text)}) && !el.disabled);
    if (!b) return false;
    b.click();
    return true;
  })()`);

  const FAKE_SESSION = `(() => {
    const session = {
      access_token: 'fake-access', refresh_token: 'fake-refresh', token_type: 'bearer', expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 36000,
      user: { id: '00000000-0000-0000-0000-000000000001', email: 'qa@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {} },
    };
    localStorage.setItem('sb-placeholder-auth-token', JSON.stringify(session));
    localStorage.setItem('meddy_onboarded_v1', '1');
    localStorage.setItem('meddy_reduce_motion_v1', '1');
  })()`;

  const results = [];
  const snap = async (name) => {
    const current = await capture();
    if (UPDATE) {
      mkdirSync(BASELINE, { recursive: true });
      writeFileSync(join(BASELINE, `${name}.png`), current);
      results.push({ name, ok: true, note: 'محدَّث' });
      console.log(`updated ${name}`);
      return;
    }
    const basePath = join(BASELINE, `${name}.png`);
    if (!existsSync(basePath)) {
      mkdirSync(DIFF, { recursive: true });
      writeFileSync(join(DIFF, `${name}.png`), current);
      results.push({ name, ok: false, note: 'لا يوجد خط أساس — شغّل npm run snapshots:update' });
      console.log(`MISSING ${name}`);
      return;
    }
    const before = PNG.sync.read(readFileSync(basePath));
    const after = PNG.sync.read(current);
    if (before.width !== after.width || before.height !== after.height) {
      results.push({ name, ok: false, note: `الأبعاد تغيّرت: ${before.width}x${before.height} ← ${after.width}x${after.height}` });
      console.log(`FAIL ${name} (dims)`);
      return;
    }
    const diff = new PNG({ width: after.width, height: after.height });
    const changed = pixelmatch(before.data, after.data, diff.data, after.width, after.height, {
      threshold: 0.12,
      includeAA: false,
    });
    const ratio = changed / (after.width * after.height);
    const ok = ratio <= TOLERANCE;
    if (!ok) {
      mkdirSync(DIFF, { recursive: true });
      writeFileSync(join(DIFF, `${name}.png`), current);
      writeFileSync(join(DIFF, `${name}.diff.png`), PNG.sync.write(diff));
    }
    const pct = (ratio * 100).toFixed(2);
    results.push({ name, ok, note: `${pct}% اختلاف (${changed} بكسل)` });
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} — ${pct}%`);
  };

  // تنقّل كامل بمعرّف استعلام فريد بدل navigate+reload (يتجنّب سباق التحميل على الأجهزة البطيئة).
  // قد يرد Chrome بـ net::ERR_ABORTED أثناء إقلاعه على مضيف CI؛ نعيد المحاولة
  // مرتين إضافيتين بعنوان جديد بدل إسقاط الوظيفة من أول محاولة.
  let navSeq = 0;
  const open = async (hash = '') => {
    let lastFailure = '';
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      navSeq += 1;
      const url = hash ? `${BASE}/?shot=${navSeq}#/${hash}` : `${BASE}/?shot=${navSeq}`;
      const res = await send('Page.navigate', { url });
      const failure = res?.error?.message || res?.result?.errorText;
      if (!failure) return;
      lastFailure = failure;
      const retryable = /ERR_ABORTED|ERR_CONNECTION|ERR_EMPTY_RESPONSE|ERR_NETWORK|ERR_TIMED_OUT/i.test(failure);
      if (!retryable || attempt === 3) {
        throw new Error(`تعذّر فتح ${url}: ${failure}`);
      }
      console.warn(`إعادة محاولة فتح ${url} بعد ${failure} (${attempt}/3)`);
      try { await send('Page.stopLoading'); } catch {}
      await sleep(400 * attempt);
    }
    throw new Error(`تعذّر فتح الصفحة: ${lastFailure}`);
  };
  const SHELL_READY = `!!document.querySelector('main h1') && !!document.querySelector('.skip-link')`;
  const LANDING_READY = `!!document.querySelector('main h1') && !document.querySelector('.skip-link') && document.querySelector('main').innerText.includes('احجز مقعدك')`;

  const loggedIn = async (hash, theme = 'light') => {
    await evaluate(`localStorage.clear(); localStorage.setItem('theme', ${JSON.stringify(theme)});`);
    await evaluate(FAKE_SESSION);
    await open(hash);
    await waitFor(SHELL_READY, `شاشة ${hash} بالجلسة التجريبية`);
    await settle(250);
  };

  // 1) الترحيب (زائر)
  await setViewport(390, 844, true);
  await open();
  await waitFor('!!document.querySelector("main")', 'تحميل الصفحة الأولى');
  await evaluate('localStorage.clear(); localStorage.setItem("meddy_reduce_motion_v1", "1");');
  await open();
  await waitFor(LANDING_READY, 'شاشة الترحيب');
  await settle(300);
  await snap('landing-mobile-light');

  // 2) الرئيسية — فاتح
  await loggedIn('dashboard', 'light');
  await snap('dashboard-mobile-light');

  // 3) تعلّم — المسار مباشرة
  await loggedIn('learn', 'light');
  await snap('learn-mobile-light');

  // 4) تدرّب
  await loggedIn('practice', 'light');
  await snap('practice-mobile-light');

  // 5) سؤال التحدي اليومي + 6) بعد «لا أعرف»
  await waitFor(buttonShown('ابدأ التحدي'), 'زر «ابدأ التحدي»');
  if (await clickByText('ابدأ التحدي')) {
    await waitFor(buttonShown('لا أعرف'), 'شاشة السؤال');
    await settle(250);
    await snap('question-mobile-light');
    if (await clickByText('لا أعرف')) {
      await waitFor(`document.body.innerText.includes('الإجابة الصحيحة')`, 'شرح الإجابة بعد «لا أعرف»');
      await settle(250);
      await snap('question-feedback-mobile-light');
    } else {
      results.push({ name: 'question-feedback-mobile-light', ok: false, note: 'زر «لا أعرف» غير موجود' });
    }
  } else {
    results.push({ name: 'question-mobile-light', ok: false, note: 'زر «ابدأ التحدي» غير موجود' });
  }

  // 7) حسابي — جوال (السجل الأكاديمي ثم الإعدادات)
  await loggedIn('profile', 'light');
  await waitFor(`document.body.innerText.includes('لا توجد علامات مضافة')`, 'السجل الأكاديمي في حسابي');
  await settle(250);
  await snap('profile-mobile-light');
  if (await clickByText('الإعدادات')) {
    await waitFor(`document.body.innerText.includes('الأصوات')`, 'تبويب الإعدادات');
    await settle(250);
    await snap('profile-settings-mobile-light');
  } else {
    results.push({ name: 'profile-settings-mobile-light', ok: false, note: 'زر تبويب الإعدادات غير موجود' });
  }

  // 8) الرئيسية — داكن
  await loggedIn('dashboard', 'dark');
  await snap('dashboard-mobile-dark');

  // 8) الرئيسية — سطح المكتب
  await setViewport(1280, 900, false);
  await loggedIn('dashboard', 'light');
  await snap('dashboard-desktop-light');

  // 9) حسابي — سطح المكتب
  await loggedIn('profile', 'light');
  await waitFor(`document.body.innerText.includes('لا توجد علامات مضافة')`, 'السجل الأكاديمي على سطح المكتب');
  await settle(250);
  await snap('profile-desktop-light');

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} لقطة مطابقة${UPDATE ? ' (تحديث)' : ` (التسامح ${(TOLERANCE * 100).toFixed(1)}% · الدقة 1x)`}`);
  if (failed.length) {
    for (const f of failed) console.log(`  ✗ ${f.name}: ${f.note}`);
    exitCode = 1;
  }
} catch (err) {
  console.error('فشل التقاط اللقطات:', err?.message || err);
  exitCode = 1;
} finally {
  await cleanup();
}

process.exit(exitCode);
