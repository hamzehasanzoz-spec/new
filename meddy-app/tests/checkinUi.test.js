import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...parts) => readFileSync(join(root, ...parts), 'utf8');

test('التقرير الأسبوعي منسّق رفيع: hook ونموذج وبطاقة تقرير مستقلة', () => {
  const screen = read('src/components/WeeklyCheckin.jsx');
  assert.match(screen, /import useWeeklyCheckin from '\.\.\/features\/checkin\/useWeeklyCheckin'/);
  assert.match(screen, /import WeeklyCheckinForm from '\.\.\/features\/checkin\/WeeklyCheckinForm'/);
  assert.match(screen, /import WeeklyReportCard from '\.\.\/features\/checkin\/WeeklyReportCard'/);
  assert.match(screen, /useWeeklyCheckin\(\{ session \}\)/);
  assert.match(screen, /<WeeklyCheckinForm/);
  assert.match(screen, /<WeeklyReportCard/);
  assert.match(screen, /reports\.length > 0 && \(currentWeekDone/, 'شريط الحالة يظهر فقط بعد وجود تقارير');
  assert.match(screen, /variant="compact"[\s\S]{0,160}title="لا توجد تقارير بعد"/, 'حالة فارغة مصغّرة');
  for (const fn of ['saveWeeklyReport', 'deleteWeeklyReport', 'confirmDialog', 'useState', 'friendlyAction']) {
    assert.equal(screen.includes(fn), false, `${fn} ليس في الشاشة`);
  }
});

test('useWeeklyCheckin يدير التحميل والنموذج والحفظ والحذف واتجاه الدقة', () => {
  const hook = read('src/features/checkin/useWeeklyCheckin.js');
  for (const name of [
    'listWeeklyReports', 'hasCurrentWeekReport', 'saveWeeklyReport',
    'deleteWeeklyReport', 'confirmDialog', 'friendlyAction',
  ]) {
    assert.ok(hook.includes(name), `المنطق يستخدم ${name}`);
  }
  assert.match(hook, /export default function useWeeklyCheckin\(\{ session \}\)/);
  assert.match(hook, /listWeeklyReports\(userId, 12\)/);
  assert.match(hook, /const \[form, setForm\] = useState\(EMPTY_FORM\)/);
  assert.match(hook, /toast\.warning\('الرجاء إدخال ساعات الدراسة أو عدد الأسئلة'\)/);
  assert.match(hook, /setStage\('list'\);\n      setForm\(EMPTY_FORM\);/);
  assert.match(hook, /confirmDialog\('حذف هذا التقرير\؟'\)/);
  assert.match(hook, /computeAccuracy\(reports\[index\]\) - computeAccuracy\(reports\[index \+ 1\]\)/);
  assert.match(hook, /text: 'ثابت'/);
});

test('WeeklyCheckinForm يحتفظ بكل الحقول والمزاج وزرّي الإلغاء والحفظ', () => {
  const form = read('src/features/checkin/WeeklyCheckinForm.jsx');
  for (const label of [
    'كم ساعة درست هذا الأسبوع؟', 'عدد الأسئلة', 'منها صحيحة',
    'المواد التي درستها', 'كيف كانت حالتك النفسية؟',
    'ما أهم إنجاز هذا الأسبوع؟ (اختياري)', 'ما أكبر تحدي واجهته؟ (اختياري)',
  ]) {
    assert.ok(form.includes(label), `حقل: ${label}`);
  }
  assert.match(form, /import \{ MOODS \} from '\.\/checkinMeta'/);
  assert.match(form, /\{MOODS\.map\(\(m\) => \{/);
  assert.match(form, /onClick=\{onSubmit\} disabled=\{saving\} loading=\{saving\}/);
  assert.match(form, /onClick=\{onCancel\}/);
});

test('WeeklyReportCard يعرض الاتجاه والإحصاءات والمواد والإنجاز والتحدي', () => {
  const card = read('src/features/checkin/WeeklyReportCard.jsx');
  assert.match(card, /export default function WeeklyReportCard\(\{ report: r, trend, onDelete \}\)/);
  assert.match(card, /const accuracy = computeAccuracy\(r\)/);
  assert.match(card, /MOODS\.find\(\(m\) => m\.value === r\.mood\) \|\| MOODS\[1\]/);
  assert.match(card, /aria-label="حذف التقرير"/);
  assert.match(card, /<MiniStat label="ساعات"/);
  assert.match(card, /<MiniStat label="أسئلة"/);
  assert.match(card, /<MiniStat label="صحيحة"/);
  assert.match(card, /label="الدقة"/);
  assert.match(card, /<Badge key=\{s\} tone="brand">\{s\}<\/Badge>/);
  assert.match(card, /<Trophy size=\{13\}/);
  assert.match(card, /<AlertTriangle size=\{13\}/);
});

test('checkinMeta مصدر واحد للمزاج والنموذج الفارغ', () => {
  const meta = read('src/features/checkin/checkinMeta.js');
  assert.match(meta, /export const MOODS = \[/);
  for (const mood of ['ممتاز', 'جيد', 'متوسط', 'سيء']) {
    assert.ok(meta.includes(mood), `المزاج: ${mood}`);
  }
  assert.match(meta, /export const EMPTY_FORM = \{/);
  assert.match(meta, /mood: 'جيد'/);
});
