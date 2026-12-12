import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dayKey, utcDayKey, shiftDayKey, weekStartKey, isDayKeyToday,
} from '../src/lib/dateKey.js';

function makeStore() {
  const store = new Map();
  return {
    store,
    api: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    },
  };
}

const local = makeStore();
globalThis.localStorage = local.api;
globalThis.window = {
  dispatchEvent: () => {},
  addEventListener: () => {},
  removeEventListener: () => {},
};

const { completeSession, getWeeklyPlan } = await import('../src/features/learn/progress.js');

const KEY = 'meddy_progress_v1';

test('مفتاح اليوم يتبع التاريخ المحلي للجهاز لا UTC', () => {
  const lateNight = new Date(2026, 0, 5, 0, 30, 0);
  assert.equal(dayKey(lateNight), '2026-01-05');
  const evening = new Date(2026, 11, 31, 23, 59, 0);
  assert.equal(dayKey(evening), '2026-12-31');
});

test('إزاحة الأيام تعبر الشهر والسنة والكبيسة', () => {
  assert.equal(shiftDayKey('2026-01-31', 1), '2026-02-01');
  assert.equal(shiftDayKey('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftDayKey('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDayKey('2026-01-01', -1), '2025-12-31');
  assert.equal(shiftDayKey('2024-02-28', 1), '2024-02-29');
  assert.equal(shiftDayKey('2026-01-07', -30), '2025-12-08');
});

test('بداية الأسبوع يوم الاثنين', () => {
  assert.equal(weekStartKey(new Date(2026, 0, 5, 9, 0, 0)), '2026-01-05'); // الاثنين
  assert.equal(weekStartKey(new Date(2026, 0, 11, 9, 0, 0)), '2026-01-05'); // الأحد
  assert.equal(weekStartKey(new Date(2026, 0, 8, 23, 30, 0)), '2026-01-05'); // الخميس مساءً
});

test('isDayKeyToday يقبل مفتاح اليوم المحلي ومفتاح UTC للبيانات القديمة', () => {
  assert.equal(isDayKeyToday(dayKey()), true);
  // مفتاح UTC = اليوم المحلي في معظم ساعات اليوم، ويُقبل فقط إن لم يكن أمس.
  const utc = utcDayKey();
  assert.equal(isDayKeyToday(utc), utc === dayKey() || utc >= dayKey());
  assert.equal(isDayKeyToday('2000-01-01'), false);
});

/* ── تكامل السلسلة والخطة الأسبوعية ───────────────────────────────────────── */
function seed(overrides = {}) {
  local.store.clear();
  const base = {
    version: 2,
    completed: {},
    mistakes: {},
    challenges: {},
    dailyChallenge: {},
    attempts: [],
    xp: 100,
    gems: 10,
    hearts: 5,
    dailyGoal: 30,
    freezes: 0,
    streak: { current: 4, longest: 6, lastActive: shiftDayKey(dayKey(), -1), freezeUsedAt: null },
    daily: { date: dayKey(), lessons: 0, highScores: 0, xp: 0, claimed: {} },
    weekly: { weekStart: weekStartKey(), xp: 0 },
  };
  local.store.set(KEY, JSON.stringify({ ...base, ...overrides }));
}

test('السلسلة تزيد بعد يوم محلي متتالٍ وتبدأ من 1 بعد ثلاثة أيام', () => {
  seed();
  completeSession('step1-cardio#0', { score: 80, xp: 10, passed: true });
  let raw = JSON.parse(local.store.get(KEY));
  assert.equal(raw.streak.current, 5);
  assert.equal(raw.streak.lastActive, dayKey());

  seed({ streak: { current: 7, longest: 9, lastActive: shiftDayKey(dayKey(), -3) } });
  completeSession('step1-cardio#1', { score: 80, xp: 10, passed: true });
  raw = JSON.parse(local.store.get(KEY));
  assert.equal(raw.streak.current, 1);
});

test('إكمال جلستين في اليوم لا يضاعف السلسلة', () => {
  seed({ streak: { current: 5, longest: 9, lastActive: dayKey() } });
  completeSession('step1-cardio#2', { score: 80, xp: 10, passed: true });
  completeSession('step1-cardio#3', { score: 80, xp: 10, passed: true });
  const raw = JSON.parse(local.store.get(KEY));
  assert.equal(raw.streak.current, 5);
  assert.equal(raw.daily.lessons, 2);
});

test('مفتاح UTC القديم لا يُصفّر السلسلة', () => {
  seed({ streak: { current: 3, longest: 5, lastActive: utcDayKey() } });
  completeSession('step1-cardio#4', { score: 70, xp: 10, passed: true });
  const raw = JSON.parse(local.store.get(KEY));
  // قد يعدّه التطبيق «اليوم» أو «أمس» حسب المنطقة الزمنية، لكنه لا يصفّره أبداً.
  assert.ok(raw.streak.current >= 3, 'السلسلة لا تتراجع بفعل مفتاح UTC قديم');
  assert.equal(raw.streak.lastActive, dayKey());
});

test('isDayKeyToday يرفض مفتاح أمس في المناطق شرق UTC', () => {
  const now = new Date(2026, 11, 13, 0, 30, 0); // 00:30 محلياً
  const local = dayKey(now);
  assert.equal(isDayKeyToday(local, now), true);
  if (utcDayKey(now) < local) {
    assert.equal(isDayKeyToday(utcDayKey(now), now), false);
  }
  assert.equal(isDayKeyToday(shiftDayKey(local, -1), now), false);
});

test('الخطة الأسبوعية تبدأ من منتصف ليل الاثنين المحلي', () => {
  const weekStart = weekStartKey();
  const mondayNoon = new Date(`${weekStart}T00:00:00`);
  mondayNoon.setHours(0, 5, 0, 0); // بعد بداية الأسبوع بدقائق
  seed({
    attempts: [
      { sessionId: 's#0', score: 70, passed: true, kind: 'normal', at: mondayNoon.toISOString() },
      { sessionId: 's#1', score: 60, passed: false, kind: 'normal', at: mondayNoon.toISOString() },
      { sessionId: 's#2', score: 90, passed: true, kind: 'normal', at: new Date(mondayNoon.getTime() - 8 * 86400000).toISOString() },
    ],
  });
  const plan = getWeeklyPlan();
  assert.equal(plan.weekStart, weekStart);
  assert.equal(plan.done, 2);
});
