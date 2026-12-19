import { test } from 'node:test';
import assert from 'node:assert/strict';

const {
  DAILY_MINUTE_OPTIONS, MINUTES_TO_XP, REMINDER_HOUR_OPTIONS, DEFAULT_REMINDER_HOUR,
  EXAM_DATE_KEY, DAILY_MINUTES_KEY, REMINDER_HOUR_KEY,
  isValidExamDate, todayISO, getExamDate, setExamDate, daysUntilExam,
  xpForMinutes, minutesForXp, getDailyMinutes, setDailyMinutes,
  getReminderHour, setReminderHour, formatReminderHour,
} = await import('../src/lib/setupPrefs.js');

const {
  isIOSNotInstalled, hasAskedPush, markPushAsked, PUSH_ASK_KEY,
} = await import('../src/lib/push.js');

function memStore() {
  const mem = new Map();
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    key: (k) => mem.get(k),
  };
}

test('تاريخ الامتحان: تحقق صارم وتخزين نظيف', () => {
  assert.equal(isValidExamDate('2026-12-31'), true);
  assert.equal(isValidExamDate('2026-02-29'), false, 'ليست سنة كبيسة');
  assert.equal(isValidExamDate('2028-02-29'), true);
  assert.equal(isValidExamDate('2026-02-31'), false, 'لا نقبل تاريخاً يُصحّح نفسه');
  assert.equal(isValidExamDate(''), false);
  assert.equal(isValidExamDate('31-12-2026'), false);

  const store = memStore();
  assert.equal(getExamDate(store), '');
  assert.equal(setExamDate('2026-12-25', store), '2026-12-25');
  assert.equal(store.key(EXAM_DATE_KEY), '2026-12-25');
  assert.equal(getExamDate(store), '2026-12-25');

  assert.equal(setExamDate('not-a-date', store), '2026-12-25', 'قيمة غير صالحة لا تمسح المحفوظ');
  assert.equal(setExamDate('', store), '', 'الفارغ يمسح');
  assert.equal(getExamDate(store), '');
  assert.equal(store.key(EXAM_DATE_KEY), undefined);

  store.setItem(EXAM_DATE_KEY, 'garbage');
  assert.equal(getExamDate(store), '', 'قيمة قديمة تالفة تُتجاهل');
});

test('الأيام المتبقية على الامتحان وتاريخ اليوم المحلي', () => {
  const now = new Date(2026, 11, 18, 15, 30).getTime();
  assert.equal(daysUntilExam('2026-12-25', now), 7);
  assert.equal(daysUntilExam('2026-12-18', now), 0);
  assert.equal(daysUntilExam('2026-12-10', now), -8);
  assert.equal(daysUntilExam('', now), null);
  assert.equal(todayISO(new Date(2026, 0, 5, 8).getTime()), '2026-01-05');
});

test('دقائق المذاكرة تُحوَّل إلى هدف XP والعكس', () => {
  assert.deepEqual(DAILY_MINUTE_OPTIONS, [10, 15, 25, 40]);
  assert.deepEqual(MINUTES_TO_XP, { 10: 20, 15: 30, 25: 50, 40: 100 });
  assert.equal(xpForMinutes(10), 20);
  assert.equal(xpForMinutes(15), 30);
  assert.equal(xpForMinutes(25), 50);
  assert.equal(xpForMinutes(40), 100);
  assert.equal(xpForMinutes(30), 50, 'قيمة بينية تأخذ أقرب خيار');
  assert.equal(minutesForXp(20), 10);
  assert.equal(minutesForXp(30), 15);
  assert.equal(minutesForXp(50), 25);
  assert.equal(minutesForXp(100), 40);
  assert.equal(minutesForXp(70), 25, 'أقرب خيار لهدف غير معتاد (50 XP فرقها 20)');

  const store = memStore();
  assert.equal(getDailyMinutes(store), 15, 'الافتراضي 15 دقيقة = 30 XP');
  assert.equal(setDailyMinutes(40, store), 40);
  assert.equal(store.key(DAILY_MINUTES_KEY), '40');
  assert.equal(getDailyMinutes(store), 40);
  assert.equal(setDailyMinutes(17, store), 15, 'قيمة غير معتمدة تعود للافتراضي');
});

test('وقت التذكير: افتراضي وصياغة عربية وقصّ آمن', () => {
  assert.equal(DEFAULT_REMINDER_HOUR, 20);
  assert.deepEqual(REMINDER_HOUR_OPTIONS, [18, 19, 20, 21, 22]);
  assert.equal(formatReminderHour(20), '8:00 مساءً');
  assert.equal(formatReminderHour(18), '6:00 مساءً');
  assert.equal(formatReminderHour(7), '7:00 صباحاً');
  assert.equal(formatReminderHour(0), '12:00 منتصف الليل');
  assert.equal(formatReminderHour(12), '12:00 ظهراً');

  const store = memStore();
  assert.equal(getReminderHour(store), 20);
  assert.equal(setReminderHour(22, store), 22);
  assert.equal(store.key(REMINDER_HOUR_KEY), '22');
  assert.equal(getReminderHour(store), 22);
  assert.equal(setReminderHour(31, store), 23, 'يقصّ للحد الأعلى');
  assert.equal(setReminderHour(-3, store), 0, 'يقصّ للحد الأدنى');
  assert.equal(setReminderHour('bad', store), 20, 'غير الرقمي يعود للافتراضي');
});

test('طلب الإشعارات بعد أول إنجاز: يُسأل مرة واحدة وعلى iOS المثبّت فقط', () => {
  const store = memStore();
  assert.equal(hasAskedPush(store), false);
  assert.equal(markPushAsked(store), true);
  assert.equal(store.key(PUSH_ASK_KEY), '1');
  assert.equal(hasAskedPush(store), true);
  assert.equal(markPushAsked(null), false);

  assert.equal(isIOSNotInstalled({}), false);
  assert.equal(isIOSNotInstalled({
    navigator: { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)', platform: 'iPhone' },
  }), true, 'آيفون في المتصفح: نؤجّل الطلب');
  assert.equal(isIOSNotInstalled({
    navigator: {
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)',
      platform: 'iPhone',
      standalone: true,
    },
  }), false, 'داخل التطبيق المثبّت يعمل');
  assert.equal(isIOSNotInstalled({
    navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 14)', platform: 'Linux armv8l' },
  }), false, 'أندرويد غير متأثر');
});
