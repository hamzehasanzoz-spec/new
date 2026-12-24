import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(safeRead(join(root, 'package.json')));
const script = safeRead(join(root, 'scripts', 'e2e-journeys.mjs'));

test('أمر e2e مضاف إلى أوامر المشروع بلا اعتماديات متصفح جديدة', () => {
  assert.equal(pkg.scripts.e2e, 'node scripts/e2e-journeys.mjs');
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const banned of ['playwright', 'puppeteer', 'cypress', '@playwright/test']) {
    assert.equal(banned in deps, false, `لا اعتمادية ${banned}`);
  }
});

test('سكربت الرحلات حتمي: تاريخ ووقت ثابتان، Chrome CDP، واعتراض الشبكة', () => {
  assert.match(script, /Date\.UTC\(2026, 2, 1, 10, 0, 0\)/, 'تاريخ ثابت');
  assert.match(script, /Emulation\.setTimezoneOverride', \{ timezoneId: 'UTC' \}/, 'منطقة زمنية ثابتة');
  assert.match(script, /Page\.addScriptToEvaluateOnNewDocument/, 'تثبيت الوقت وتعطيل الحركات قبل التحميل');
  assert.match(script, /Fetch\.enable/, 'اعتراض الشبكة عبر CDP');
  assert.match(script, /urlPattern: '\*supabase\.co\*'/, 'اعتراض Supabase');
  for (const api of ['ingest-document', 'langgraph', 'analytics']) {
    assert.ok(script.includes(`*/api/${api}*`), `اعتراض /api/${api}`);
  }
  assert.match(script, /mkdtempSync/, 'ملف تعريف Chrome مؤقت ومعزول');
  assert.match(script, /rmSync\(profileDir, \{ recursive: true, force: true \}\)/, 'تنظيف ملف التعريف');
});

test('الرحلات الحرجة الخمس مغطاة وتتحقق من التوكن والمخرجات', () => {
  for (const name of ['guest-to-auth', 'daily-challenge', 'library-indexing', 'coach-chat', 'admin-funnel']) {
    assert.ok(script.includes(`'${name}'`), `الرحلة ${name}`);
  }
  assert.match(script, /analytics_events/, 'محاكاة قراءة جدول القياس للوحة الإدارة');
  assert.match(script, /Bearer \$\{FAKE_TOKEN\}/, 'إرسال توكن الجلسة');
  assert.match(script, /json\(401,/, 'رفض الطلبات بلا توكن صحيح');
  assert.match(script, /e2e-report\.json/, 'تقرير E2E');
  assert.match(script, /process\.exit\(exitCode\)/, 'فشل الأمر عند فشل أي رحلة');
});

test('CI يشغّل E2E بعد فحص الإتاحة ويحفظ التقرير عند الفشل', () => {
  const ci = safeRead(join(root, '..', '.github', 'workflows', 'ci.yml'));
  assert.match(ci, /run: npm run e2e/, 'تشغيل npm run e2e');
  assert.match(ci, /path: meddy-app\/e2e-report\.json/, 'رفع تقرير E2E');
  const visual = ci.slice(ci.indexOf('  visual:'));
  assert.ok(visual.includes('run: npm run e2e'), 'E2E ضمن وظيفة visual');
  assert.ok(visual.indexOf('run: npm run audit:a11y') < visual.indexOf('run: npm run e2e'), 'بعد فحص الإتاحة');
  assert.match(visual, /CHROME_PATH: \$\{\{ steps\.chrome\.outputs\.chrome-path \}\}/, 'تمرير مسار Chrome المثبّت');
});

test('تقرير E2E مستثنى من Git', () => {
  assert.ok(safeRead(join(root, '.gitignore')).includes('e2e-report.json'));
});
