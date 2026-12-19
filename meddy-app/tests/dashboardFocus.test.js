import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('الرئيسية تركّز على التالي ثم نبض اليوم ثم التفاصيل في شبكة سطح المكتب', () => {
  const src = safeRead(join(root, 'src/components/Dashboard.jsx'));
  assert.equal(/import DailyPlan/.test(src), false, 'لم تعد خطة اليوم المكرّرة مستوردة');
  assert.equal(/<h3\b/.test(src), false, 'لا عناوين h3 تحت h1');

  const hero = src.indexOf('البطاقة المسيطرة: التالي في مسارك');
  const pulse = src.indexOf('نبض اليوم: هدف XP + مراجعة + تحدي');
  const grid = src.indexOf('lg:grid-cols-[minmax(0,1fr)_320px]');
  const aside = src.indexOf('<aside');
  const asideEnd = src.indexOf('</aside>');
  const achievements = src.indexOf('title="الإنجازات والمكافآت"');
  assert.ok(grid > 0, 'شبكة سطح المكتب بعمودين');
  assert.ok(hero > grid && pulse > hero, 'نبض اليوم بعد البطاقة المسيطرة داخل العمود الرئيسي');
  assert.ok(aside > pulse && asideEnd > aside, 'اللمحة الجانبية بعد المحتوى العلوي');
  assert.ok(src.indexOf('<ExamCountdown') > aside && src.indexOf('<ExamCountdown') < asideEnd, 'عدّاد الامتحان في اللمحة الجانبية');
  assert.ok(src.indexOf('<WeeklyPlan') > aside && src.indexOf('<WeeklyPlan') < asideEnd, 'خطة الأسبوع في اللمحة الجانبية');
  assert.ok(achievements > asideEnd, 'الإنجازات في العمود الرئيسي أسفل الشريط');
  assert.match(src, /lg:col-start-2 lg:row-span-2 lg:row-start-1/, 'اللمحة تمتد بجانب العمودين');
  assert.match(src, /lg:sticky lg:top-6/, 'اللمحة تثبت أثناء التمرير');
});

test('نبض اليوم يجمع الهدف والمراجعة والتحدي في شريط واحد', () => {
  const src = safeRead(join(root, 'src/components/Dashboard.jsx'));
  for (const label of ['هدف اليوم', 'مراجعة اليوم', 'التحدي اليومي']) {
    assert.ok(src.includes(label), `خلية ${label}`);
  }
  assert.match(src, /disabled=\{reviewDue === 0\}/, 'خلية المراجعة تتعطّل عند عدم الاستحقاق');
  assert.match(src, /aria-expanded=\{goalOpen\}/, 'زر الهدف يعلن حالة الفتح');
  assert.match(src, /setGoalOpen\(\(v\) => !v\)/, 'تعديل الهدف من نفس الخلية');
  assert.match(src, /\[20, 30, 50, 100\]\.map/, 'خيارات الهدف اليومي');
});
