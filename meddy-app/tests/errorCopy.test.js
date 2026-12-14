import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, files);
    else if (/\.jsx?$/.test(name)) files.push(full);
  }
  return files;
}

const sources = walk(join(root, 'src')).map((file) => ({
  file,
  rel: file.slice(root.length + 1).replace(/\\/g, '/'),
  text: readFileSync(file, 'utf8'),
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
  }
  assert.deepEqual(offenders, [], 'استخدم toast وconfirmDialog');
});

test('كل شاشة تشرح الإخفاق باسم العملية عبر friendlyAction', () => {
  const screens = [
    'src/components/AdminDashboard.jsx',
    'src/components/Avatar.jsx',
    'src/components/ChatCoach.jsx',
    'src/components/MyConversations.jsx',
    'src/components/Profile.jsx',
    'src/components/Questionnaire.jsx',
    'src/components/QuizBank.jsx',
    'src/components/Waitlist.jsx',
    'src/components/WeeklyCheckin.jsx',
  ];
  for (const rel of screens) {
    const text = readFileSync(join(root, rel), 'utf8');
    assert.match(text, /friendlyAction/, `${rel} يستخدم friendlyAction`);
  }
});

test('أخطاء Supabase التي تُعاد في error لا تُبتلع بصمت', () => {
  // supabase لا يرمي استثناءً بل يعيد { error }؛ تجاهله يعني نجاحاً وهمياً.
  const checks = [
    ['src/components/Profile.jsx', /from\('profiles'\)\.update[\s\S]{0,80}if \(error\) throw error/],
    ['src/components/Profile.jsx', /from\('student_grades'\)\.delete[\s\S]{0,80}if \(error\) throw error/],
    ['src/components/ChatCoach.jsx', /from\('conversations'\)\.delete[\s\S]{0,80}if \(error\) throw error/],
  ];
  for (const [rel, pattern] of checks) {
    assert.match(readFileSync(join(root, rel), 'utf8'), pattern, rel);
  }
});

test('رسائل الخطأ المضمّنة تُعلَن لقارئ الشاشة', () => {
  for (const rel of ['src/components/Profile.jsx', 'src/components/Waitlist.jsx', 'src/components/Avatar.jsx']) {
    const text = readFileSync(join(root, rel), 'utf8');
    assert.match(text, /role="alert"/, `${rel} يعلن الخطأ`);
  }
});
