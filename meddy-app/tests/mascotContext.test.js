import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('الماسكوت يعود محايداً عند التنقل والعودة من الجلسة', () => {
  const app = read('src/App.jsx');
  assert.match(app, /import \{ coachMascotAPI \} from '\.\/lib\/mascotApi'/);
  assert.match(app, /coachMascotAPI\.idle\(\);\s*\n\s*setActiveTab\(target\)/, 'التنقل بين التبويبات يصفّر الحالة');
  assert.match(app, /const onHash = \(\) => \{[\s\S]{0,220}coachMascotAPI\.idle\(\);/, 'الرجوع/التقدم في المتصفح يصفّر الحالة');

  const dashboard = read('src/components/Dashboard.jsx');
  assert.match(dashboard, /import \{ coachMascotAPI \} from '\.\.\/lib\/mascotApi'/);
  assert.match(dashboard, /coachMascotAPI\.idle\(\)/, 'الرئيسية تعيد الحالة المحايدة');

  const learn = read('src/features/learn/LearnPath.jsx');
  assert.match(learn, /import \{ coachMascotAPI \} from '\.\.\/\.\.\/lib\/mascotApi'/);
  assert.match(learn, /const leavePlayer = \(kind\) => \{\s*coachMascotAPI\.idle\(\)/);
  assert.match(learn, /onBack=\{\(\) => leavePlayer\('activity'\)\}/);
  assert.match(learn, /onBack=\{\(\) => leavePlayer\('session'\)\}/);

  const practice = read('src/features/challenge/ChallengeHub.jsx');
  assert.match(practice, /import \{ coachMascotAPI \} from '\.\.\/\.\.\/lib\/mascotApi'/);
  assert.match(practice, /setActive\(null\); coachMascotAPI\.idle\(\);/, 'الخروج من الجلسة يصفّر الحالة');
  assert.match(practice, /setActivity\(null\); coachMascotAPI\.idle\(\);/, 'الخروج من النشاط يصفّر الحالة');
});

test('الامتحان يعكس السياق: تفكير أثناء التوليد، وفرح/نجاح/حزن بحسب النتيجة', () => {
  const exam = read('src/features/exam/useExam.js');
  assert.match(exam, /coachMascotAPI\.thinking\(\)/, 'تفكير أثناء تجهيز الأسئلة');
  assert.match(exam, /if \(percentage >= 80\) coachMascotAPI\.celebrate\(\);/);
  assert.match(exam, /else if \(percentage >= 60\) coachMascotAPI\.success\(\);/);
  assert.match(exam, /else coachMascotAPI\.sad\(\);/);
  assert.match(exam, /isCurrentRun\(runId\)\) coachMascotAPI\.idle\(\)/, 'التوليد المتأخر لا يمسح حالة النتيجة');
  assert.match(exam, /coachMascotAPI\.error\(\)/, 'فشل التوليد يعرض تعاطفاً لا نجاحاً');
  assert.match(exam, /handleReset = \(\) => \{[\s\S]{0,600}coachMascotAPI\.idle\(\)/);

  const run = read('src/features/exam/useExamRun.js');
  assert.match(run, /useRef\(0\)/);
  assert.match(run, /const beginRun = \(\) => \{/);
  assert.match(run, /const isCurrentRun = \(runId\) =>/);
  assert.match(run, /const invalidateRun = \(\) => \{/);
});
