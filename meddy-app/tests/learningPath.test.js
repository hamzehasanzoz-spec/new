import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import { activeUnitFor, subjectProgress } from '../src/features/learn/sessions.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function subject(id) {
  return {
    id,
    ar: `مادة ${id}`,
    questions: Array.from({ length: 10 }, (_, i) => ({
      id: `${id}-q${i}`,
      type: 'mcq',
      prompt: `سؤال ${i}`,
      options: ['أ', 'ب', 'ج', 'د'],
      answer: 0,
      explanation: 'لأن',
    })),
  };
}

test('activeUnitFor يختار أول وحدة فيها مادة غير مكتملة', () => {
  const u1 = { id: 'u1', title: 'السنة 1', subjects: [subject('s1')] };
  const u2 = { id: 'u2', title: 'السنة 2', subjects: [subject('s2')] };
  const u3 = { id: 'u3', title: 'السنة 3', subjects: [] };
  const empty = {};

  // بلا تقدّم: أول وحدة فيها مواد
  assert.equal(activeUnitFor([u3, u1, u2], empty).id, 'u1');

  // إكمال كل جلسات u1 → تنتقل الحالية إلى u2
  const s1 = subjectProgress(subject('s1'), empty);
  const completed = {};
  s1.sessions.forEach((s) => { completed[s.id] = { passed: true }; });
  assert.equal(activeUnitFor([u1, u2], completed).id, 'u2');

  // كل الوحدات مكتملة → نبقى على أول وحدة فيها مواد
  const s2 = subjectProgress(subject('s2'), empty);
  s2.sessions.forEach((s) => { completed[s.id] = { passed: true }; });
  assert.equal(activeUnitFor([u3, u1, u2], completed).id, 'u1');

  // بلا وحدات
  assert.equal(activeUnitFor([], empty), null);
});

test('تبويب تعلّم يفتح على المسار مباشرة بلا شاشة اختيار وسيطة', () => {
  const learn = safeRead(join(root, 'src/features/learn/LearnPath.jsx'));
  assert.equal(/UnitCarousel/.test(learn), false, 'لم يعد هناك مستوى L0 منفصل');
  assert.match(learn, /import UnitSwitcher from '\.\/UnitSwitcher'/, 'شريط تبديل الوحدات المضغوط');
  assert.match(learn, /activeUnitFor\(selectedTrack\.units, progress\.completed\)/, 'الوحدة الحالية تُحسب من التقدّم');
  assert.match(learn, /<UnitSwitcher[\s\S]{0,220}<UnitPath/, 'المسار يظهر مباشرة تحت شريط الوحدات');
  assert.match(learn, /onOpenStage=\{\(subj\) => setSubjectId\(subj\.id\)\}/, 'عقدة المرحلة تفتح شاشة المادة');
});

test('LearnPath: النوايا في hook مستقل وشريط الحالة في مكوّن مستقل', () => {
  const learn = safeRead(join(root, 'src/features/learn/LearnPath.jsx'));
  assert.match(learn, /import \{ useLearnPathIntents \} from '\.\/useLearnPathIntents'/);
  assert.match(learn, /import LearnPathStatusActions from '\.\/LearnPathStatusActions'/);
  assert.match(learn, /useLearnPathIntents\(\{ faculty, setActive, setSubjectId \}\)/);
  assert.match(learn, /<LearnPathStatusActions/);
  assert.equal(/consumeResumeIntent|consumeReviewIntent|consumeContinueIntent|consumeStartFirstIntent/.test(learn), false,
    'نوايا الدخول ليست في الشاشة');
  assert.equal(/buildReviewSession/.test(learn), false, 'بناء جلسة المراجعة في الـhook');

  const intents = safeRead(join(root, 'src/features/learn/useLearnPathIntents.js'));
  for (const name of ['consumeReviewIntent', 'consumeContinueIntent', 'consumeStartFirstIntent', 'consumeResumeIntent']) {
    assert.ok(intents.includes(name), `النية ${name} في الـhook`);
  }
  assert.match(intents, /export function useLearnPathIntents\(\{ faculty, setActive, setSubjectId \}\)/);

  const actions = safeRead(join(root, 'src/features/learn/LearnPathStatusActions.jsx'));
  assert.match(actions, /<StreakCard userId=\{userId\} \/>/);
  assert.match(actions, /reviewDue > 0/);
  assert.match(actions, /mistakesCount > 0/);
  assert.match(actions, /onClick=\{onReview\}/);
  assert.match(actions, /onClick=\{onMistakes\}/);
});

test('UnitPath يمكن تضمينه في الصفحة بلا زر رجوع', () => {
  const path = safeRead(join(root, 'src/features/learn/UnitPath.jsx'));
  assert.match(path, /typeof onBack === 'function' \?/, 'زر «كل الوحدات» اختياري');
  assert.equal(/<Badge\b/.test(path), false, 'لا شارة نسبة مكرّرة فوق بطاقة الوحدة');
});

test('UnitSwitcher أزرار مضغوطة بحالة محددة وتركيز مرئي', () => {
  const sw = safeRead(join(root, 'src/features/learn/UnitSwitcher.jsx'));
  assert.match(sw, /aria-pressed=\{active\}/);
  assert.match(sw, /aria-label="اختيار الوحدة"/);
  assert.match(sw, /focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand\/60/);
  assert.match(sw, /overflow-x-auto/, 'شريط أفقي قابل للتمرير على الجوال');
  assert.match(sw, /units\.length <= 1\) return null/, 'لا يظهر شريطاً لوحدة واحدة');
});
