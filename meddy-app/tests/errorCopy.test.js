import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead, walkSources } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

const sources = walkSources(join(root, 'src')).map((file) => ({
  file,
  rel: file.slice(root.length + 1).replace(/\\/g, '/'),
  text: safeRead(file),
}));

test('لا نص تقني من err.message يصل إلى الطالب', () => {
  const offenders = [];
  for (const { rel, text } of sources) {
    for (const line of text.split(/\r?\n/)) {
      if (!/(toast\.(error|info)|setError|setPreviewText)/.test(line)) continue;
      if (/err(or)?\.message/.test(line)) offenders.push(`${rel}: ${line.trim()}`);
    }
  }
  assert.deepEqual(offenders, [], 'استخدم friendlyAction بدل نص الخطأ الخام');
});

test('لا حوارات متصفح متزامنة (alert/confirm) في الواجهة', () => {
  const offenders = [];
  for (const { rel, text } of sources) {
    if (rel === 'src/lib/toast.js') continue;
    if (/\balert\(/.test(text)) offenders.push(`${rel}: alert`);
    if (/window\.confirm\(|(?<![.\w])confirm\(/.test(text)) offenders.push(`${rel}: confirm`);
    if (/(?<![.\w])prompt\(/.test(text)) offenders.push(`${rel}: prompt`);
  }
  assert.deepEqual(offenders, [], 'استخدم toast وconfirmDialog');
});

test('كل شاشة تشرح الإخفاق باسم العملية عبر friendlyAction', () => {
  const screens = [
    'src/features/admin/useAdminData.js',
    'src/components/Avatar.jsx',
    'src/features/chat/useChatCoach.js',
    'src/features/chat/useMyConversations.js',
    'src/features/profile/ProfileIdentity.jsx',
    'src/features/profile/AcademicRecords.jsx',
    'src/components/Questionnaire.jsx',
    'src/components/QuizBank.jsx',
    'src/components/Waitlist.jsx',
    'src/features/checkin/useWeeklyCheckin.js',
  ];
  for (const rel of screens) {
    assert.match(read(rel), /friendlyAction/, `${rel} يستخدم friendlyAction`);
  }
});

test('أخطاء Supabase التي تُعاد في error لا تُبتلع بصمت', () => {
  // supabase لا يرمي استثناءً بل يعيد { error }؛ تجاهله يعني نجاحاً وهمياً.
  const checks = [
    ['src/features/profile/ProfileIdentity.jsx', /from\('profiles'\)[\s\S]{0,80}\.update\(clean\)[\s\S]{0,120}if \(saveError\) throw saveError/],
    ['src/features/profile/AcademicRecords.jsx', /from\('student_grades'\)\.delete[\s\S]{0,80}if \(error\) throw error/],
    ['src/features/profile/AcademicRecords.jsx', /from\('student_grades'\)\.insert[\s\S]{0,420}if \(error\) throw error/],
    ['src/features/admin/useAdminData.js', /from\('profiles'\)\.update[\s\S]{0,220}if \(error\) throw error/],
    ['src/features/admin/useAdminData.js', /fetch\(apiUrl\('\/api\/admin-delete-user'\)[\s\S]{0,600}if \(!response\.ok\) throw new Error/],
    ['src/features/admin/useAdminData.js', /from\('subjects'\)\.update[\s\S]{0,120}if \(error\) throw error/],
    ['src/features/admin/useAdminData.js', /from\('subjects'\)\.delete[\s\S]{0,80}if \(error\) throw error/],
    ['src/features/admin/useAdminData.js', /from\('professors'\)\.delete[\s\S]{0,80}if \(error\) throw error/],
    ['src/features/chat/useChatCoach.js', /from\('conversations'\)\.delete[\s\S]{0,80}if \(error\) throw error/],
  ];
  for (const [rel, pattern] of checks) {
    assert.match(read(rel), pattern, rel);
  }
});

test('رسائل الخطأ المضمّنة تُعلَن لقارئ الشاشة', () => {
  for (const rel of [
    'src/features/profile/ProfileIdentity.jsx',
    'src/features/profile/AcademicRecords.jsx',
    'src/features/profile/ProfileSettings.jsx',
    'src/components/Waitlist.jsx',
    'src/components/Avatar.jsx',
  ]) {
    assert.match(read(rel), /role="alert"/, `${rel} يعلن الخطأ`);
  }
});

test('شاشة الامتحان لا تخلط بين الخطأ النصي والخطأ الكائني', () => {
  const hook = read('src/features/exam/useExam.js');
  const setupHook = read('src/features/exam/useExamSetup.js');
  const setup = read('src/features/exam/ExamSetup.jsx');
  // SubjectSelect يرسم {error} كنص، وErrorState يقرأ .message/.title/.retryable.
  assert.equal(/error=\{error\}/.test(setup), false, 'لا تمرير لكائن الخطأ إلى قائمة المواد');
  assert.match(setup, /error=\{subjectError\}/);
  assert.match(setup, /error=\{error\.message\}/);
  assert.match(hook, /setError\(friendlyError\(err\)\)/);
  assert.equal(/setError\('[^']*'\)/.test(hook), false, 'حالة error كائنية دائماً');
  // supabase يعيد { error } بدل أن يرمي؛ بلا الفحص يُعرض نجاح وهمي بقائمة فارغة.
  assert.match(setupHook, /if \(subError\) throw subError/);
  assert.match(setupHook, /if \(profError\) throw profError/);
  // فشل توليد الأسئلة وزر إعادته؛ فشل تحميل القوائم بلا زر «بدء الامتحان» مضلّل.
  assert.match(setupHook, /setSetupError\(\{ \.\.\.friendlyError\(err\), retryable: false \}\)/);
});

test('الدردشة تعرض خطأ التحميل عبر friendlyError بلا عبارة قديمة', () => {
  const chat = read('src/features/chat/useChatCoach.js');
  assert.equal(chat.includes('فشل تحميل المحادثة'), false);
  assert.match(chat, /setChatError\(friendlyError\(err\)\)/);
});
