import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('طلب التذكير لا يظهر إلا بعد أول إنجاز وبشروط الإشعارات كاملة', () => {
  const prompt = read('src/components/ReminderPrompt.jsx');
  assert.match(prompt, /!isPushDeliveryEnabled\(\)/, 'لا يظهر قبل تفعيل تسليم الإشعارات');
  assert.match(prompt, /!isPushSupported\(\)/);
  assert.match(prompt, /!isPushConfigured\(\)/);
  assert.match(prompt, /isIOSNotInstalled\(\)/, 'لا يظهر إن لم تكن الإشعارات جاهزة');
  assert.match(prompt, /Notification\.permission !== 'default'/, 'لا يظهر إن سبق الحظر أو السماح');
  assert.match(prompt, /hasAskedPush\(\)/, 'مرة واحدة فقط');
  assert.match(prompt, /markPushAsked\(\)/, 'يُعلَّم بعد السؤال');
  assert.match(prompt, /enableDailyPush\(userId, \{ hour \}\)/, 'يستخدم وقت التذكير المحفوظ');
  assert.match(prompt, /فعّل التذكير/);
});

test('طلب التذكير يظهر بعد نجاح الجلسة أو المحاكاة فقط', () => {
  const session = read('src/features/learn/SessionPlayer.jsx');
  const result = read('src/features/learn/SessionResult.jsx');
  assert.match(session, /userId=\{userId\}/, 'النتيجة تعرف صاحب الحساب');
  assert.match(result, /import ReminderPrompt from '\.\.\/\.\.\/components\/ReminderPrompt'/);
  assert.match(result, /\{passed && <ReminderPrompt userId=\{userId\} \/>\}/);

  const exam = read('src/components/Exam.jsx');
  const examResults = read('src/components/ExamResults.jsx');
  assert.match(exam, /userId=\{session\?\.user\?\.id\}/);
  assert.match(examResults, /import ReminderPrompt from '\.\/ReminderPrompt'/);
  assert.match(examResults, /\{percentage >= 60 && <ReminderPrompt userId=\{userId\} \/>\}/);
});

test('إعدادات الإشعارات تعرض وقت التذكير وتسمح بتغييره', () => {
  const src = read('src/components/PushToggle.jsx');
  assert.match(src, /getReminderHour/);
  assert.match(src, /setReminderHour/);
  assert.match(src, /REMINDER_HOUR_OPTIONS/);
  assert.match(src, /formatReminderHour\(hour\)/);
  assert.match(src, /aria-pressed=\{hour === option\}/);
  assert.match(src, /enableDailyPush\(userId, \{ hour \}\)/, 'التفعيل يستخدم الوقت المختار');
  assert.match(src, /enableDailyPush\(userId, \{ hour: nextHour \}\)/, 'تغيير الوقت يحدّث الاشتراك');
  assert.match(src, /isIOSNotInstalled/, 'فحص iOS من المصدر الموحّد');
});
