import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead, walkSources } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => safeRead(join(root, ...parts));
const walk = (dir) => walkSources(dir);

test('شاشة الانتظار المشتركة تُعلن نفسها لقارئ الشاشة', () => {
  const source = read('src/components/ui/LoadingState.jsx');
  assert.match(source, /role="status"/);
  assert.match(source, /aria-live="polite"/);
  assert.match(source, /aria-hidden="true"/, 'الدوّار زينة لا تُقرأ');
  assert.match(source, /جارٍ التحميل/);
  assert.match(source, /export default function LoadingState/);
});

test('الإقلاع والاستعادة والتبويبات تستخدم حالة انتظار واحدة لا نسخاً مكررة', () => {
  const app = read('src/App.jsx');
  const layout = read('src/features/app/AppLayout.jsx');
  assert.match(app, /import LoadingState from '\.\/components\/ui\/LoadingState'/);
  assert.match(app, /if \(loading\) \{\s*return <LoadingState full \/>;/);
  assert.match(app, /fallback=\{<LoadingState full label=/);
  const fallbackCount = (app.match(/<ScreenFallback \/>/g) || []).length
    + (layout.match(/<ScreenFallback \/>/g) || []).length;
  assert.equal(fallbackCount >= 3, true, 'كل Suspense يستخدم الهيكل الموحّد');
  assert.equal(app.includes('border-t-brand rounded-full animate-spin'), false, 'لا دوّار مكرر داخل App');
  assert.match(read('src/features/app/ScreenFallback.jsx'), /label = 'جارٍ تحميل الصفحة\.\.\.'/, 'النص يُمرَّر مرة واحدة من ScreenFallback');
});

test('هيكل التحميل المؤجّل يعلن الانتظار ويخفي الزينة', () => {
  const app = read('src/features/app/ScreenFallback.jsx');
  const start = app.indexOf('function ScreenFallback');
  const block = app.slice(start, start + 600);
  assert.match(block, /role="status"/);
  assert.match(block, /aria-live="polite"/);
  assert.match(block, /className="sr-only">\{label\}/);
  assert.match(block, /aria-hidden="true"/);
});

test('نصوص الانتظار موحّدة بصيغة «جارٍ» في كل الشاشات', () => {
  const offenders = [];
  for (const file of walk(join(root, 'src'))) {
    const source = safeRead(file);
    if (/'جاري (التحميل|التفكير|تحميل|الإرسال)/.test(source)) offenders.push(file);
  }
  assert.deepEqual(offenders, [], 'لا صيغة «جاري» بلا تنوين');
});

test('لوحة الإدارة وشاشة الأسئلة تعلنان حالات الانتظار الحيّة', () => {
  const admin = read('src/features/admin/AdminModals.jsx');
  assert.match(admin, /<span role="status">جارٍ تحميل المعاينة\.\.\.<\/span>/);

  const exam = read('src/features/exam/ExamRunning.jsx');
  assert.match(exam, /جارٍ تحميل السؤال\.\.\./);
  assert.match(exam, /<p role="status"[^>]*>جارٍ تحميل المزيد من الأسئلة\.\.\.<\/p>/);

  const chat = read('src/features/chat/ChatHeader.jsx');
  assert.match(chat, /role="status" aria-live="polite"/);
  assert.match(chat, /جارٍ التفكير\.\.\./);
});
