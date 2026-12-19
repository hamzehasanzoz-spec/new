import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('بطاقة المشاركة حوار متاح: فخ تركيز + أدوار + إغلاق', () => {
  const src = read('src/components/ui/ShareCard.jsx');
  assert.match(src, /import useDialogA11y from '\.\.\/\.\.\/hooks\/useDialogA11y'/);
  assert.match(src, /const ref = useDialogA11y\(open, onClose\)/);
  assert.match(src, /role="dialog"/);
  assert.match(src, /aria-modal="true"/);
  assert.match(src, /aria-labelledby="share-card-title"/);
  assert.match(src, /<h2 id="share-card-title"/);
  assert.match(src, /aria-label="إغلاق"/);
});

test('تصدير الصورة يُحمّل html2canvas عند الطلب فقط', () => {
  const src = read('src/components/ui/ShareCard.jsx');
  assert.match(src, /await import\('html2canvas'\)/);
  assert.equal(/import html2canvas from 'html2canvas'/.test(src), false, 'لا استيراد ثابت');
  assert.equal(/from 'jspdf'/.test(src), false, 'لا PDF في بطاقة المشاركة');
});

test('المشاركة تفضّل Web Share ثم النسخ بلا مكتبات', () => {
  const src = read('src/components/ui/ShareCard.jsx');
  assert.match(src, /shareText\(\{/);
  assert.match(src, /copyText\(body/);
  assert.match(src, /typeof navigator\.share === 'function'/);
  assert.equal(/window\.open\(/.test(src), false, 'لا نوافذ منبثقة');
});

test('الاحتفال محصور في أول اجتياز أو مراجعة اليوم', () => {
  const src = read('src/features/learn/SessionPlayer.jsx');
  const result = read('src/features/learn/SessionResult.jsx');
  assert.match(src, /const celebrate = passed && !isFree && !isRetry && \(result\.firstPass \|\| isReview\)/);
  assert.match(src, /celebrate=\{celebrate\}/);
  assert.match(result, /\{celebrate && <Celebration \/>\}/);
  assert.equal(/\{passed && <Celebration \/>\}/.test(result), false, 'لا احتفال على كل إجادة');
});

test('نتيجة الجلسة والامتحان والسلسلة تعرض بطاقة المشاركة', () => {
  const session = read('src/features/learn/SessionPlayer.jsx');
  const result = read('src/features/learn/SessionResult.jsx');
  assert.match(session, /import SessionResult from '\.\/SessionResult'/);
  assert.match(session, /<SessionResult/);
  assert.match(result, /import ShareCard from '\.\.\/\.\.\/components\/ui\/ShareCard'/);
  assert.match(result, /شارك إنجازك/);
  assert.match(result, /<ShareCard[\s\S]{0,120}open=\{shareOpen\}/);

  const exam = read('src/components/ExamResults.jsx');
  assert.match(exam, /import ShareCard from '\.\/ui\/ShareCard'/);
  assert.match(exam, /شارك نتيجتك/);
  assert.match(exam, /<ShareCard[\s\S]{0,120}title="نتيجة المحاكاة"/);

  const streak = read('src/components/StreakCard.jsx');
  assert.match(streak, /import ShareCard from '\.\/ui\/ShareCard'/);
  assert.match(streak, /streakMilestone\(current\)/);
  assert.match(streak, /شارك إنجاز السلسلة/);
});

test('معالم السلسلة تأتي من مصدر واحد', () => {
  const streak = read('src/components/StreakCard.jsx');
  assert.match(streak, /STREAK_MILESTONES, nextStreakMilestone, streakMilestone/);
  assert.equal(/\[3, 7, 14, 30, 60, 100, 365\]/.test(streak), false, 'لا قائمة مكرّرة');
  assert.equal(/\[0, 3, 7, 14, 30, 60, 100\]/.test(streak), false);
});

test('الاعتماديات الميتة لا تعود', () => {
  const pkg = JSON.parse(read('package.json'));
  const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
  assert.equal(Boolean(deps.gsap), false, 'gsap غير مستخدم');
  assert.equal(Boolean(deps.lenis), false, 'lenis غير مستخدم');
  assert.equal(/ReactLenis|from 'lenis/.test(read('src/App.jsx')), false);
  assert.equal(/vendor-lenis/.test(read('vite.config.js')), false);
  for (const rel of ['src/components/ChatCoach.jsx', 'src/features/chat/ChatSidebar.jsx', 'src/features/chat/ChatComposer.jsx', 'src/components/ui/Navigation.jsx', 'src/components/ui/SubjectSelect.jsx']) {
    assert.equal(/data-lenis-prevent/.test(read(rel)), false, `${rel} بلا مخلفات lenis`);
  }
});
