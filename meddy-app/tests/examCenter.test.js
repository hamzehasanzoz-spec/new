import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('مركز الامتحان: جاهزية وسجل محلي وتقرير مواد/زمن وإعادة على الأخطاء', () => {
  const src = read('src/components/Exam.jsx');
  const app = read('src/App.jsx');
  assert.match(app, /<Exam profile=\{profile\} session=\{session\} setActiveWork=\{setActiveWork\} switchTab=\{switchTab\} \/>/);

  assert.match(src, /export default function Exam\(\{ profile, session, setActiveWork, switchTab \}\)/);
  assert.match(src, /examReadiness\(\{/, 'حساب الجاهزية');
  assert.match(src, /جاهزيتك للامتحان/, 'بطاقة الجاهزية');
  assert.match(src, /reasons\.join\(' · '\)/, 'أسباب الجاهزية مختصرة');
  assert.match(src, /<Badge tone=\{readiness\.tone\}>\{readiness\.label\}<\/Badge>/);
  assert.match(src, /saveExamResult\(\{/, 'حفظ النتيجة محلياً');
  assert.match(src, /title="سجل المحاكاة"/, 'قسم السجل');
  assert.match(src, /تقرير المواد والزمن/, 'تقرير المواد والزمن');
  assert.match(src, /formatTime\(ex\.timeUsed\)/, 'زمن كل محاكاة في السجل');
  assert.match(src, /startRetryWrong/, 'إعادة المحاولة على الأخطاء');
  assert.match(src, /أعد المحاولة على الأخطاء \(\{result\.wrong\.length\}\)/);
  assert.match(src, /راجع أخطاءك \(\$\{result\.wrong\.length\}\)/, 'مراجعة الأخطاء بعد الامتحان');
  assert.match(src, /إجابتك:\{' '\}/, 'إظهار إجابة الطالب');
  assert.match(src, /الصحيح: \{w\.options\?\.\[w\.correctIndex\] \?\? '—'\}/, 'إظهار الإجابة الصحيحة');
  assert.equal(/<h3\b/.test(src), false, 'لا h3 تحت h1');
  // عناوين h1 لكل مرحلة ما زالت قائمة
  assert.match(src, /<h1[^>]*>تحضير الامتحان\.\.\.<\/h1>/);
  assert.match(src, /<h1 className="sr-only">محاكاة الامتحان<\/h1>/);
  assert.match(src, /<h1[^>]*>انتهى الامتحان!<\/h1>/);
});

test('إعادة الضبط المحلية تمسح سجل الامتحان أيضاً', () => {
  const src = read('src/lib/resetLocal.js');
  assert.match(src, /clearExamHistory\(\)/);
  assert.match(src, /meddy-exam-change/);
});
