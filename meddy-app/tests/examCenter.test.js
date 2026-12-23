import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('مركز الامتحان: جاهزية وسجل محلي وتقرير مواد/زمن وإعادة على الأخطاء', () => {
  const src = read('src/components/Exam.jsx');
  const hook = read('src/features/exam/useExam.js');
  const readiness = read('src/features/exam/ExamReadiness.jsx');
  const history = read('src/features/exam/ExamHistory.jsx');
  const loading = read('src/features/exam/ExamLoading.jsx');
  const running = read('src/features/exam/ExamRunning.jsx');
  const paused = read('src/features/exam/ExamPaused.jsx');
  const results = read('src/components/ExamResults.jsx');
  const app = read('src/App.jsx');
  assert.match(app, /<Exam profile=\{profile\} session=\{session\} setActiveWork=\{setActiveWork\} switchTab=\{switchTab\} \/>/);

  assert.match(src, /export default function Exam\(\{ profile, session, setActiveWork, switchTab \}\)/);
  assert.match(src, /useExam\(\{ profile, setActiveWork \}\)/);
  assert.match(hook, /examReadiness\(\{/, 'حساب الجاهزية');
  assert.match(readiness, /جاهزيتك للامتحان/, 'بطاقة الجاهزية');
  assert.match(readiness, /reasons\.join\(' · '\)/, 'أسباب الجاهزية مختصرة');
  assert.match(readiness, /<Badge tone=\{readiness\.tone\}>\{readiness\.label\}<\/Badge>/);
  assert.match(readiness, /size=\{52\}/, 'بطاقة الجاهزية مضغوطة');
  const setup = read('src/features/exam/ExamSetup.jsx');
  assert.equal(/description=/.test(setup), false, 'لا وصف تحت عنوان محاكاة الامتحان');
  assert.match(setup, /title="محاكاة الامتحان"/);
  assert.match(hook, /saveExamResult\(\{/, 'حفظ النتيجة محلياً');
  assert.match(history, /title="سجل المحاكاة"/, 'قسم السجل');
  assert.match(history, /تقرير المواد والزمن/, 'تقرير المواد والزمن');
  assert.match(history, /formatClock\(ex\.timeUsed\)/, 'زمن كل محاكاة في السجل');
  assert.match(hook, /startRetryWrong/, 'إعادة المحاولة على الأخطاء');
  assert.match(src, /<ExamResults[\s\S]{0,220}onRetryWrong=\{exam\.startRetryWrong\}/, 'نتيجة المحاكاة مفصولة في ExamResults');
  assert.match(results, /أعد المحاولة على الأخطاء \(\{result\.wrong\.length\}\)/);
  assert.match(results, /راجع أخطاءك \(\$\{result\.wrong\.length\}\)/, 'مراجعة الأخطاء بعد الامتحان');
  assert.match(results, /إجابتك:\{' '\}/, 'إظهار إجابة الطالب');
  assert.match(results, /الصحيح: \{w\.options\?\.\[w\.correctIndex\] \?\? '—'\}/, 'إظهار الإجابة الصحيحة');
  assert.equal(/uppercase">الأداء/.test(results), false, 'لا تكرار للأداء بين البطاقات');
  assert.equal(/description=/.test(results), false, 'لا شروح تحت عناوين النتيجة');
  assert.equal(/لمتابعة تحسّنك/.test(history), false, 'نص السجل الفارغ سطر واحد');
  for (const [name, text] of [
    ['Exam.jsx', src],
    ['ExamSetup.jsx', read('src/features/exam/ExamSetup.jsx')],
    ['ExamRunning.jsx', running],
    ['ExamHistory.jsx', history],
    ['ExamResults.jsx', results],
  ]) {
    assert.equal(/<h3\b/.test(text), false, `لا h3 تحت h1 في ${name}`);
  }
  // عناوين h1 لكل مرحلة ما زالت قائمة
  assert.match(loading, /<h1[^>]*>تحضير الامتحان\.\.\.<\/h1>/);
  assert.match(running, /<h1 className="sr-only">محاكاة الامتحان<\/h1>/);
  assert.match(paused, /<h1[^>]*>الامتحان متوقف<\/h1>/);
  assert.match(results, /<h1[^>]*>انتهى الامتحان!<\/h1>/);
});

test('إعادة الضبط المحلية تمسح سجل الامتحان أيضاً', () => {
  const src = read('src/lib/resetLocal.js');
  assert.match(src, /clearExamHistory\(\)/);
  assert.match(src, /meddy-exam-change/);
});
