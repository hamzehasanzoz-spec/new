#!/usr/bin/env node
// a11y-audit.mjs — فحص وصولية تفاعلي بـ axe-core على شاشات التطبيق الحقيقية.
//
// يشغّل dist محلياً + Chrome بلا واجهة مع اعتراض طلبات Supabase/توليد الأسئلة،
// ثم يحقن axe-core ويجمعه على معايير WCAG 2.0/2.1/2.2 (A/AA) لكل شاشة.
//
// الاستخدام:
//   npm run audit:a11y            # يتطلب dist مبنياً + CHROME_PATH عند الحاجة
//
// المخرجات: ملخص في الطرفية + تقرير مفصّل في a11y-report.json.
// يفشل الأمر عند وجود أي مخالفة WCAG.

import { writeFileSync, readFileSync, existsSync, rmSync, mkdtempSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize, dirname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const REPORT_PATH = join(ROOT, 'a11y-report.json');

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist غير مبني — شغّل npm run build أولاً.');
  process.exit(1);
}

const AXE_SOURCE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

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

const profileDir = mkdtempSync(join(tmpdir(), 'meddy-a11y-'));
const DEBUG_PORT = 9800 + Math.floor(Math.random() * 400);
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

const report = { generatedAt: new Date().toISOString(), screens: [] };
let auditRole = 'student';

const ANALYTICS_BASE = Date.UTC(2026, 2, 1, 9, 0, 0);
const auditEvent = (n, seconds, p = {}) => ({ n, p, t: ANALYTICS_BASE + seconds * 1000 });
const ANALYTICS_MOCK = [
  {
    id: 1,
    session_id: 'audit-a',
    created_at: new Date(ANALYTICS_BASE).toISOString(),
    events: [
      auditEvent('landing_view', 0),
      auditEvent('auth_signup', 20, { confirmed_now: true }),
      auditEvent('session_start', 40, { kind: 'normal' }),
      auditEvent('session_complete', 120, { passed: true, score: 80 }),
      auditEvent('streak', 120, { current: 2 }),
    ],
  },
  {
    id: 2,
    session_id: 'audit-b',
    created_at: new Date(ANALYTICS_BASE).toISOString(),
    events: [
      auditEvent('landing_view', 0),
      auditEvent('guest_trial_start', 15),
      auditEvent('waitlist_join', 20, { year: '5' }),
    ],
  },
];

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
  let send;
  ws = new WebSocket(target.webSocketDebuggerUrl);
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
      return;
    }
    if (msg.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = msg.params;
    const url = request.url || '';
    let body;
    if (url.includes('/api/generate-quiz')) {
      body = {
        questions: Array.from({ length: 10 }, (_, i) => ({
          q: `سؤال تجريبي ${i + 1}: ما التركيب المسؤول عن النقل في الخلية؟`,
          options: ['الخيار الأول', 'الخيار الثاني', 'الخيار الثالث', 'الخيار الرابع'],
          correct: 1,
          explanation: 'شرح تجريبي قصير لتغذية المراجعة.',
        })),
      };
    } else if (url.includes('/rest/v1/profiles')) {
      const profile = {
        id: '00000000-0000-0000-0000-000000000001',
        full_name: 'طالب تجريبي',
        faculty_slug: 'medicine',
        year: '5',
        target_subjects: ['Cardiology', 'Anatomy'],
        role: auditRole,
        questionnaire_completed: true,
      };
      const idParam = new URL(url).searchParams.get('id') || '';
      body = idParam.startsWith('eq.') ? profile : [profile];
    } else if (url.includes('/rest/v1/analytics_events')) {
      body = ANALYTICS_MOCK;
    } else if (url.includes('/rest/v1/documents')) {
      body = [{
        id: '00000000-0000-0000-0000-0000000000d1',
        user_id: '00000000-0000-0000-0000-000000000001',
        title: 'محاضرة الفيزيولوجيا',
        filename: 'محاضرة الفيزيولوجيا.pdf',
        mime_type: 'application/pdf',
        size_bytes: 245760,
        status: 'pending',
        chunk_count: 12,
        created_at: '2026-02-28T09:00:00.000Z',
      }];
    } else if (url.includes('/auth/v1/user')) {
      body = { id: '00000000-0000-0000-0000-000000000001', email: 'qa@example.test', aud: 'authenticated' };
    } else {
      body = [];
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
  };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  send = (method, params = {}) => new Promise((resolveMessage) => {
    id += 1;
    pending.set(id, resolveMessage);
    ws.send(JSON.stringify({ id, method, params }));
  });

  await send('Fetch.enable', {
    patterns: [
      { urlPattern: '*supabase.co*', requestStage: 'Request' },
      { urlPattern: '*api/generate-quiz*', requestStage: 'Request' },
    ],
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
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
        style.setAttribute('data-a11y-freeze', '1');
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
  const waitFor = async (expression, label, timeoutMs = 25000) => {
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const ok = await evaluate(`(() => { try { return !!(${expression}); } catch { return false; } })()`).catch(() => false);
      if (ok) return;
      if (Date.now() > deadline) throw new Error(`انتهت مهلة الانتظار: ${label}`);
      await sleep(120);
    }
  };
  // ينتظر انتهاء حركات Framer Motion (WAAPI) ثم يستقرّ قبل القياس.
  const settle = async (wait = 250) => {
    await evaluate(`(async () => {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const animations = document.getAnimations ? document.getAnimations({ subtree: true }) : [];
      await Promise.race([
        Promise.all(animations.map((a) => a.finished.catch(() => {}))),
        new Promise((r) => setTimeout(r, 2500)),
      ]);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return true;
    })()`).catch(() => {});
    await sleep(wait);
  };
  const clickByText = (text) => evaluate(`(() => {
    const b = [...document.querySelectorAll('main button, main [role="tab"]')].find((el) => (el.textContent || '').includes(${JSON.stringify(text)}) && !el.disabled);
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

  let navSeq = 0;
  const open = async (hash = '') => {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      navSeq += 1;
      const url = hash ? `${BASE}/?audit=${navSeq}#/${hash}` : `${BASE}/?audit=${navSeq}`;
      const res = await send('Page.navigate', { url });
      const failure = res?.error?.message || res?.result?.errorText;
      if (!failure) return;
      if (attempt === 3) throw new Error(`تعذّر فتح ${url}: ${failure}`);
      await sleep(300 * attempt);
    }
  };
  const SHELL_READY = `!!document.querySelector('main h1') && !!document.querySelector('.skip-link')`;
  const LANDING_READY = `!!document.querySelector('main h1') && !document.querySelector('.skip-link') && document.querySelector('main').innerText.includes('احجز مقعدك')`;

  const loggedIn = async (hash, theme = 'light') => {
    await evaluate(`localStorage.clear(); localStorage.setItem('theme', ${JSON.stringify(theme)});`);
    await evaluate(FAKE_SESSION);
    await open(hash);
    await waitFor(SHELL_READY, `شاشة ${hash} بالجلسة التجريبية`);
    await settle(350);
  };

  const audit = async (name, { dark = false } = {}) => {
    await evaluate(AXE_SOURCE);
    const raw = await evaluate(`(async () => {
      const r = await axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'] },
        resultTypes: ['violations', 'incomplete'],
      });
      return JSON.stringify({
        violations: r.violations.map((v) => ({
          id: v.id, impact: v.impact, help: v.help, helpUrl: v.helpUrl,
          nodes: v.nodes.map((n) => ({ target: n.target, html: n.html, failureSummary: n.failureSummary })),
        })),
        incomplete: r.incomplete.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({ target: n.target, html: n.html, failureSummary: n.failureSummary })),
        })),
      });
    })()`);
    const parsed = JSON.parse(raw || '{"violations":[],"incomplete":[]}');
    const count = parsed.violations.reduce((n, v) => n + v.nodes.length, 0);
    report.screens.push({ name, theme: dark ? 'dark' : 'light', violations: parsed.violations, incomplete: parsed.incomplete });
    if (count === 0) {
      console.log(`ok   ${name}`);
    } else {
      console.log(`FAIL ${name} — ${parsed.violations.length} قاعدة / ${count} عنصر`);
      for (const v of parsed.violations) {
        console.log(`  [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length})`);
        for (const n of v.nodes.slice(0, 4)) {
          console.log(`    - ${n.target.join(' ')}`);
        }
        if (v.nodes.length > 4) console.log(`    … و${v.nodes.length - 4} أخرى`);
      }
      exitCode = 1;
    }
  };

  const suffixFor = (theme) => (theme === 'dark' ? 'dark' : 'light');

  const auditDailyChallenge = async (theme) => {
    const suffix = suffixFor(theme);
    await loggedIn('practice', theme);
    await audit(`practice-mobile-${suffix}`, { dark: theme === 'dark' });
    await waitFor(`[...document.querySelectorAll('main button')].some((el) => (el.textContent || '').includes('ابدأ التحدي'))`, 'زر ابدأ التحدي');
    if (!(await clickByText('ابدأ التحدي'))) return;
    await waitFor(`[...document.querySelectorAll('main button')].some((el) => (el.textContent || '').includes('لا أعرف'))`, 'شاشة السؤال');
    await settle(300);
    await audit(`question-mobile-${suffix}`, { dark: theme === 'dark' });
    if (await clickByText('لا أعرف')) {
      await waitFor(`document.body.innerText.includes('الإجابة الصحيحة')`, 'تغذية راجعة بعد لا أعرف');
      await settle(300);
      await audit(`question-feedback-mobile-${suffix}`, { dark: theme === 'dark' });
    }
  };

  const auditExam = async (theme) => {
    const suffix = suffixFor(theme);
    await loggedIn('exam', theme);
    await waitFor(`document.body.innerText.includes('بدء الامتحان')`, 'مركز الامتحان');
    await audit(`exam-setup-mobile-${suffix}`, { dark: theme === 'dark' });
    if (!(await clickByText('اختر المادة الدراسية'))) return;
    await waitFor(`document.body.innerText.includes('مادة مخصصة')`, 'قائمة المواد');
    if (!(await clickByText('مادة مخصصة'))) return;
    await waitFor(`!!document.querySelector('input[aria-label="اسم المادة"]')`, 'حقل المادة المخصصة');
    await evaluate(`(() => {
      const input = document.querySelector('input[aria-label="اسم المادة"]');
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'تشريح');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    })()`);
    await sleep(120);
    if (!(await clickByText('بدء الامتحان'))) return;
    await waitFor(`document.body.innerText.includes('السؤال 1 من')`, 'شاشة حل الامتحان');
    await settle(400);
    await audit(`exam-running-mobile-${suffix}`, { dark: theme === 'dark' });
  };

  // 1) الترحيب (زائر) — جوال فاتح ثم داكن
  await setViewport(390, 844, true);
  await open();
  await waitFor('!!document.querySelector("main")', 'تحميل الصفحة الأولى');
  await evaluate('localStorage.clear()');
  await open();
  await waitFor(LANDING_READY, 'شاشة الترحيب');
  await settle(300);
  await audit('landing-mobile-light');

  // 1ب) السؤال التجريبي للضيف بعد الإجابة (حالة موسّعة)
  if (await clickByText('جرّب سؤالاً الآن')) {
    await waitFor('!!document.querySelector("#guest-trial")', 'ظهور السؤال التجريبي');
    await clickByText('العقدة الجيبية → العقدة الأذينية البطينية → حزمة هيز');
    await waitFor('!!document.querySelector("#guest-trial") && document.querySelector("#guest-trial").innerText.includes("إجابة صحيحة.")', 'كشف إجابة السؤال التجريبي');
    await settle(250);
    await audit('landing-trial-mobile-light');
  } else {
    console.log('skip landing-trial-mobile-light — لم يُعثر على زر التجربة');
  }

  await evaluate(`localStorage.setItem('theme', 'dark')`);
  await open();
  await waitFor(LANDING_READY, 'شاشة الترحيب الداكنة');
  await settle(300);
  await audit('landing-mobile-dark', { dark: true });

  // 2) شاشة الدخول (بالوضع الداكن الموروث من شاشة الترحيب)
  if (await clickByText('تسجيل الدخول')) {
    await waitFor('!!document.querySelector("input[type=email]")', 'حقول تسجيل الدخول');
    await settle(200);
    await audit('auth-mobile-dark', { dark: true });
  } else {
    console.log('skip auth-mobile-dark — لم يُعثر على زر تسجيل الدخول');
  }

  // 3) الرئيسية — فاتح وداكن
  await loggedIn('dashboard', 'light');
  await audit('dashboard-mobile-light');
  await loggedIn('dashboard', 'dark');
  await audit('dashboard-mobile-dark', { dark: true });

  // 4) تعلّم
  await loggedIn('learn', 'light');
  await audit('learn-mobile-light');

  // 5) تدرّب + سؤال التحدي اليومي + التغذية الراجعة — فاتح وداكن
  await auditDailyChallenge('light');
  await auditDailyChallenge('dark');

  // 6) حسابي — السجل ثم الإعدادات (فاتح وداكن)
  await loggedIn('profile', 'light');
  await waitFor(`document.body.innerText.includes('لا توجد علامات مضافة')`, 'السجل الأكاديمي');
  await settle(250);
  await audit('profile-mobile-light');
  if (await clickByText('الإعدادات')) {
    await waitFor(`document.body.innerText.includes('الأصوات')`, 'تبويب الإعدادات');
    await settle(250);
    await audit('profile-settings-mobile-light');
  }
  await loggedIn('profile', 'dark');
  await waitFor(`document.body.innerText.includes('لا توجد علامات مضافة')`, 'السجل الأكاديمي الداكن');
  if (await clickByText('الإعدادات')) {
    await waitFor(`document.body.innerText.includes('الأصوات')`, 'تبويب الإعدادات الداكن');
    await settle(250);
    await audit('profile-settings-mobile-dark', { dark: true });
  }

  // 7) الامتحان — الإعداد ثم أثناء الحل (فاتح وداكن)
  await auditExam('light');
  await auditExam('dark');

  // 7.5) المكتبة + لوحة فهرسة الملفات
  await loggedIn('files', 'light');
  await waitFor(`document.body.innerText.includes('المكتبة')`, 'شاشة المكتبة');
  await waitFor(`document.body.innerText.includes('محاضرة الفيزيولوجيا')`, 'بطاقة الملف المفهرس');
  await settle(250);
  await audit('files-mobile-light');
  if (await clickByText('فهرسة للمدرّب')) {
    await waitFor(`!!document.querySelector('#index-document-file')`, 'لوحة فهرسة الملفات');
    await settle(200);
    await audit('files-index-mobile-light');
  }

  // 8) المدرّب
  await loggedIn('chat', 'light');
  await waitFor(`document.body.innerText.includes('MEDDY BUDDY')`, 'شاشة المدرّب');
  await settle(500);
  await audit('chat-mobile-light');

  // 9) الرئيسية — سطح المكتب (فاتح وداكن)
  await setViewport(1280, 900, false);
  await loggedIn('dashboard', 'light');
  await audit('dashboard-desktop-light');
  await loggedIn('dashboard', 'dark');
  await audit('dashboard-desktop-dark', { dark: true });

  // 10) لوحة الإدارة — قمع المنتج (جوال، فاتح)
  await setViewport(390, 844, true);
  auditRole = 'admin';
  await loggedIn('admin', 'light');
  await waitFor(`!!document.querySelector('[role="tablist"][aria-label="أقسام لوحة الإدارة"]')`, 'تبويبات لوحة الإدارة');
  if (await clickByText('القمع')) {
    await waitFor(`document.body.innerText.includes('قمع المنتج') && document.body.innerText.includes('زمن أول سؤال (TTFQ)') && document.body.innerText.includes('يحقق الهدف') && document.body.innerText.includes('إشارات مساندة')`, 'قمع المنتج');
    await settle(300);
    await audit('admin-funnel-mobile-light');
  } else {
    console.log('skip admin-funnel-mobile-light — لم يُعثر على تبويب القمع');
  }
  auditRole = 'student';

  const totalViolations = report.screens.reduce((n, s) => n + s.violations.length, 0);
  const totalNodes = report.screens.reduce((n, s) => n + s.violations.reduce((m, v) => m + v.nodes.length, 0), 0);
  report.summary = { screens: report.screens.length, rules: totalViolations, nodes: totalNodes };
  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(`\n${report.screens.length - report.screens.filter((s) => s.violations.length).length}/${report.screens.length} شاشة بلا مخالفات WCAG (${totalViolations} قاعدة / ${totalNodes} عنصر)`);
  if (totalViolations > 0) {
    console.log(`التقرير الكامل: ${REPORT_PATH}`);
    exitCode = 1;
  }
} catch (err) {
  console.error(`فشل فحص الوصولية: ${err?.message || err}`);
  exitCode = 1;
} finally {
  await cleanup();
  process.exit(exitCode);
}
