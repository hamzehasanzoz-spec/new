import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('الرئيسية تركّز على التالي ثم نبض اليوم ثم التفاصيل خلف الفتح', () => {
  const src = safeRead(join(root, 'src/components/Dashboard.jsx'));
  assert.equal(/import DailyPlan/.test(src), false, 'لم تعد خطة اليوم المكرّرة مستوردة');
  assert.equal(/<h3\b/.test(src), false, 'لا عناوين h3 تحت h1');

  const hero = src.indexOf('البطاقة المسيطرة: التالي في مسارك');
  const pulse = src.indexOf('نبض اليوم: هدف XP + مراجعة + تحدي');
  const details = src.indexOf('خطتك وتقدّمك: كل التفاصيل خلف فتحة واحدة');
  assert.ok(hero > 0 && pulse > hero, 'نبض اليوم بعد البطاقة المسيطرة');
  assert.ok(details > pulse, 'التفاصيل بعد نبض اليوم');
  assert.ok(src.indexOf('<ExamCountdown') > details, 'عدّاد الامتحان داخل التفاصيل القابلة للفتح');
  assert.ok(src.indexOf('<WeeklyPlan') > details, 'خطة الأسبوع داخل التفاصيل القابلة للفتح');
  assert.ok(src.indexOf('title="الإنجازات والمكافآت"') > details, 'الإنجازات قسم ثالث');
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
