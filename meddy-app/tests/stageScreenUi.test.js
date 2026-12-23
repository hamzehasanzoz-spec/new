import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('StageScreen منسّق رفيع: hook ورأس وتهيئة وجلسات وتدريب إضافي', () => {
  const screen = read('src/features/learn/StageScreen.jsx');
  assert.match(screen, /import useStageScreen from '\.\/useStageScreen'/);
  assert.match(screen, /import StageHeader from '\.\/StageHeader'/);
  assert.match(screen, /import StagePrimer from '\.\/StagePrimer'/);
  assert.match(screen, /import StageSessions from '\.\/StageSessions'/);
  assert.match(screen, /import StageExtras from '\.\/StageExtras'/);
  assert.match(screen, /useStageScreen\(\{ subject, progress \}\)/);
  for (const tag of ['StageHeader', 'StagePrimer', 'StageSessions', 'StageExtras']) {
    assert.match(screen, new RegExp(`<${tag}\\b`), `يعرض ${tag}`);
  }
  for (const name of ['useState', 'getSubjectPack', 'downloadSubjectPack', 'buildStageChallenge', 'AnimatePresence']) {
    assert.equal(screen.includes(name), false, `${name} خارج المنسّق`);
  }
  assert.match(screen, /st\.total > 0 && \(/);
  assert.ok(
    screen.indexOf('<StageSessions') < screen.indexOf('<StagePrimer'),
    'قائمة الجلسات قبل تهيئة المادة',
  );
});

test('useStageScreen يدير التهيئة والحزمة بلا إنترنت وبيانات المرحلة', () => {
  const hook = read('src/features/learn/useStageScreen.js');
  assert.match(hook, /export default function useStageScreen\(\{ subject, progress \}\)/);
  for (const name of [
    'useSubjectContent', 'getSubjectPack', 'downloadSubjectPack', 'removeSubjectPack',
    'buildStageChallenge', 'buildRapidActivity', 'buildMatchActivity', 'subjectProgress',
    'getChallengeResult', 'getPrimer', 'getSystem', 'toast',
  ]) {
    assert.ok(hook.includes(name), `المنطق يستخدم ${name}`);
  }
  assert.match(hook, /const \[pack, setPack\] = useState\(\(\) => getSubjectPack\(subject\?\.id\)\)/);
  assert.match(hook, /if \(packBusy\) return;/);
  assert.match(hook, /toast\.info\('أُزيلت الحزمة — تحتاج إنترنت لتحميل الأسئلة'\)/);
  assert.match(hook, /toast\.success\('الحزمة جاهزة — تعمل بلا إنترنت'\)/);
  assert.match(hook, /const canChallenge = st\.allPassed && chal && chal\.questions\.length >= 4/);
});

test('StageHeader يحفظ h1 والرابط والرجوع وزر الأخطاء وحزمة التنزيل', () => {
  const header = read('src/features/learn/StageHeader.jsx');
  assert.match(header, /export default function StageHeader\(\{/);
  assert.match(header, /<h1 className="text-lg font-bold text-content sm:text-xl">\{subject\.ar\}<\/h1>/);
  assert.equal(/<h3\b/.test(header), false, 'لا h3 تحت h1');
  assert.match(header, /<ArrowRight size=\{14\} \/> كل المراحل/);
  assert.match(header, /onClick=\{onOpenMistakes\}/);
  assert.match(header, /<Badge>\{TYPE_LABELS\[subject\.type\]\}<\/Badge>/);
  assert.match(header, /<Badge tone="success">/);
  assert.match(header, /content\.status === 'ready' && \(/);
  assert.match(header, /onClick=\{togglePack\}/);
  assert.match(header, /packBusy \? <Loader2 size=\{12\} className="animate-spin" \/>/);
  assert.match(header, /متاح بلا إنترنت/);
});

test('StagePrimer يحفظ زر التهيئة الموسّع وحركة الفتح', () => {
  const primer = read('src/features/learn/StagePrimer.jsx');
  assert.match(primer, /export default function StagePrimer\(\{ primer, open, onToggle \}\)/);
  assert.match(primer, /aria-expanded=\{open\}/);
  assert.match(primer, /onClick=\{onToggle\}/);
  assert.match(primer, /<AnimatePresence initial=\{false\}>/);
  assert.match(primer, /\{primer\.intro\}/);
  assert.match(primer, /\{primer\.topics\.map\(\(tp\) => \(/);
  assert.match(primer, /\{primer\.tip\}/);
});

test('StageSessions يحفظ حالات التحميل والفراغ والجلسات وفتحها', () => {
  const sessions = read('src/features/learn/StageSessions.jsx');
  assert.match(sessions, /export default function StageSessions\(\{/);
  assert.match(sessions, /import EmptyState from '.*EmptyState'/);
  assert.match(sessions, /import LoadingState from '.*LoadingState'/);
  assert.match(sessions, /import Pressable from '.*Pressable'/);
  assert.match(sessions, /if \(st\.total === 0\) \{/);
  assert.match(sessions, /content\.status === 'loading' \?/);
  assert.match(sessions, /variant="compact"/);
  assert.match(sessions, /title="أسئلة هذه المادة قادمة قريباً"/);
  assert.match(sessions, /onAction=\{onBack\}/);
  assert.match(sessions, /sessionState\(st\.sessions, progress\.completed, idx\)/);
  assert.match(sessions, /disabled=\{locked\}/);
  assert.match(sessions, /onClick=\{\(\) => !locked && onStartSession\(subject, sess\)\}/);
  assert.match(sessions, /\{current \? 'ابدأ' : 'مراجعة'\}/);
  assert.equal(/description=\{`\$\{st\.total\}/.test(sessions), false, 'لا تكرار لعدد الجلسات تحت العنوان');
  assert.equal(/النجاح 60%/.test(sessions), false, 'نسبة النجاح مذكورة مرة واحدة في الرأس');
});

test('StageExtras يحفظ التدريب الحر والتحدي والأنشطة السريعة والمطابقة', () => {
  const extras = read('src/features/learn/StageExtras.jsx');
  assert.match(extras, /export default function StageExtras\(\{/);
  assert.match(extras, /import Disclosure from '.*Disclosure'/);
  assert.match(extras, /import \{ Badge \} from '.*ui\/Page'/);
  assert.match(extras, /title="تدرّب أكثر"/);
  assert.equal(/description=/.test(extras), false, 'لا وصف تحت عنوان التدريب الإضافي');
  assert.match(extras, /onClick=\{\(\) => onStartFree\(subject\)\}/);
  assert.match(extras, /onClick=\{\(\) => onStartSession\(subject, chal, 'challenge'\)\}/);
  assert.match(extras, /onClick=\{\(\) => onStartActivity\(subject, 'rapid'\)\}/);
  assert.match(extras, /onClick=\{\(\) => onStartActivity\(subject, 'match'\)\}/);
  assert.match(extras, /\{canChallenge \? \(/);
  assert.match(extras, /\{rapid && \(/);
  assert.match(extras, /\{match && \(/);
});
