import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

test('الرئيسية تركّز على التالي ثم نبض اليوم ثم الحالة والتفاصيل المطويّة', () => {
  const src = safeRead(join(root, 'src/components/Dashboard.jsx'));
  const sidebar = safeRead(join(root, 'src/components/DashboardSidebar.jsx'));
  const details = safeRead(join(root, 'src/components/DashboardDetails.jsx'));
  assert.equal(/import DailyPlan/.test(src), false, 'لم تعد خطة اليوم المكرّرة مستوردة');
  assert.equal(/<h3\b/.test(src + sidebar + details), false, 'لا عناوين h3 تحت h1');

  const hero = src.indexOf('البطاقة المسيطرة: التالي في مسارك');
  const pulse = src.indexOf('نبض اليوم: هدف XP + مراجعة + تحدي');
  const status = src.indexOf('<DashboardSidebar');
  const detailsIdx = src.indexOf('<DashboardDetails');
  assert.ok(hero > 0 && pulse > hero, 'نبض اليوم بعد البطاقة المسيطرة');
  assert.ok(status > pulse, 'شريط الحالة بعد نبض اليوم');
  assert.ok(detailsIdx > status, 'التفاصيل المطويّة في آخر الصفحة');

  assert.equal(/<ExamCountdown/.test(sidebar), false, 'عدّاد الامتحان خرج من الشريط العلوي');
  assert.equal(/<WeeklyPlan/.test(sidebar), false, 'خطة الأسبوع خرجت من الشريط العلوي');
  assert.match(sidebar, /المستوى \{level\}/, 'شريط الحالة يعرض المستوى');
  assert.match(sidebar, /switchTab\?\.\(id\)/, 'الروابط السريعة تستخدم switchTab');

  assert.equal((details.match(/<Disclosure/g) || []).length, 1, 'قسم مطوي واحد فقط للتفاصيل');
  assert.match(details, /<Disclosure[\s\S]*?title="المزيد عن دراستك"/, 'عنوان القسم المطوي');
  assert.ok(details.indexOf('<ExamCountdown') > 0, 'عدّاد الامتحان داخل التفاصيل');
  assert.ok(details.indexOf('<ExamCountdown') < details.indexOf('<WeeklyPlan'), 'ترتيب الامتحان ثم الأسبوع');
  assert.match(details, /الإنجازات والمكافآت/);
  assert.match(details, /نشاطك وتفاصيلك/);
});

test('نبض اليوم ثلاث خلايا مضغوطة تجمع الهدف والمراجعة والتحدي', () => {
  const src = safeRead(join(root, 'src/components/Dashboard.jsx'));
  const pulse = safeRead(join(root, 'src/components/DashboardPulse.jsx'));
  assert.match(pulse, /grid grid-cols-3/, 'الخلايا الثلاث في صف واحد حتى على الجوال');
  for (const label of ['هدف اليوم', 'مراجعة اليوم', 'التحدي اليومي']) {
    assert.ok(pulse.includes(label), `خلية ${label}`);
  }
  assert.match(pulse, /disabled=\{reviewDue === 0\}/, 'خلية المراجعة تتعطّل عند عدم الاستحقاق');
  assert.match(pulse, /aria-expanded=\{goalOpen\}/, 'زر الهدف يعلن حالة الفتح');
  assert.match(src, /setGoalOpen\(\(v\) => !v\)/, 'تعديل الهدف من نفس الخلية');
  assert.match(pulse, /\[20, 30, 50, 100\]\.map/, 'خيارات الهدف اليومي');
});

test('نصوص الرئيسية مختصرة بلا شروح زائدة', () => {
  const exam = safeRead(join(root, 'src/components/ExamCountdown.jsx'));
  const weekly = safeRead(join(root, 'src/components/WeeklyPlan.jsx'));
  const details = safeRead(join(root, 'src/components/DashboardDetails.jsx'));
  assert.equal(exam.includes('حدّده لنذكّرك'), false, 'لا شرح تحت موعد الامتحان');
  assert.equal(weekly.includes('تُكمل أسبوعك'), false, 'جملة الأسبوع مختصرة');
  assert.equal(/description=/.test(details), false, 'لا وصف تحت عنوان القسم المطوي');
  assert.equal(/EmptyState/.test(details), false, 'الحالة الفارغة سطر واحد بدل كتلة كبيرة');
});
