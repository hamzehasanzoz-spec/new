import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('التهيئة الأولى تجمع موعد الامتحان والدقائق ووقت التذكير', () => {
  const src = read('src/components/Onboarding.jsx');
  for (const piece of [
    'getExamDate', 'setExamDate', 'getDailyMinutes', 'setDailyMinutes',
    'getReminderHour', 'setReminderHour', 'xpForMinutes', 'formatReminderHour',
  ]) {
    assert.ok(src.includes(piece), `التهيئة تستخدم ${piece}`);
  }
  assert.match(src, /id="onboarding-exam-date"/, 'حقل تاريخ الامتحان');
  assert.match(src, /<label htmlFor="onboarding-exam-date"/, 'ملصق الحقل');
  assert.match(src, /aria-pressed=\{goalMinutes === minutes\}/, 'اختيار الدقائق معلن');
  assert.match(src, /aria-pressed=\{reminderHour === hour\}/, 'اختيار الوقت معلن');
  assert.match(src, /id: 'exam'/);
  assert.match(src, /id: 'minutes'/);
  assert.match(src, /id: 'reminder'/);
  assert.match(src, /setDailyGoal\(xp\)/, 'الدقائق تضبط هدف XP');
  assert.match(src, /useDialogA11y\(true, skip\)/, 'فخ التركيز باقٍ');
  assert.equal(/requestPermission|enableDailyPush/.test(src), false, 'لا طلب إذن إشعارات أثناء التهيئة');
});
