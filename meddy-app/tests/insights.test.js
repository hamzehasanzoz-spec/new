import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildActivityHeatmap,
  buildWeeklyTrend,
  buildReviewQueue,
  buildSubjectPerformance,
  examReadiness,
  startOfLocalDay,
  addLocalDays,
} from '../src/features/learn/insights.js';

// تاريخ ثابت: الخميس 17 ديسمبر 2026 ظهراً بالتوقيت المحلي.
const NOW = new Date(2026, 11, 17, 12, 0, 0).getTime();
const at = (y, m, d, h = 10) => new Date(y, m - 1, d, h, 0, 0).toISOString();
const iso = (ms) => new Date(ms).toISOString();

test('buildActivityHeatmap: 12 أسبوعاً كاملة تبدأ بالاثنين وتُحصي النشاط والدقة', () => {
  const attempts = [
    { sessionId: 's1#0', score: 60, at: at(2026, 12, 17, 9) },
    { sessionId: 's1#1', score: 80, at: at(2026, 12, 17, 10) },
    { sessionId: 's1#2', score: 100, at: at(2026, 12, 17, 11) },
    { sessionId: 's2#0', score: 70, at: at(2026, 12, 16) },
    { sessionId: 's2#1', score: 90, at: at(2026, 12, 16) },
    { sessionId: 's3#0', score: 50, at: at(2026, 11, 20) },
    // خارج النافذة (أقدم من 12 أسبوعاً) — يُتجاهل
    { sessionId: 'old#0', score: 10, at: at(2026, 8, 1) },
  ];

  const map = buildActivityHeatmap(attempts, { now: NOW, weeks: 12 });
  assert.equal(map.weeks, 12);
  assert.equal(map.cells.length, 84);
  assert.equal(new Date(map.cells[0].date).getDay(), 1, 'أول خلية اثنين');
  assert.equal(new Date(map.cells[6].date).getDay(), 0, 'سابع خلية أحد');
  assert.equal(map.total, 6);
  assert.equal(map.activeDays, 3);
  assert.equal(map.maxCount, 3);

  const today = map.cells.find((c) => c.key === '2026-12-17');
  assert.equal(today.count, 3);
  assert.equal(today.accuracy, 80);
  assert.equal(today.level, 2, '3 محاولات = المستوى 2');
  assert.equal(today.future, false);

  const yesterday = map.cells.find((c) => c.key === '2026-12-16');
  assert.equal(yesterday.count, 2);
  assert.equal(yesterday.level, 2);
  assert.equal(yesterday.accuracy, 80);

  const tomorrow = map.cells.find((c) => c.key === '2026-12-18');
  assert.equal(tomorrow.future, true);
  assert.equal(tomorrow.count, 0);

  // خلية قديمة خارج النافذة ليست موجودة
  assert.equal(map.cells.some((c) => c.key === '2026-08-01'), false);
});

test('buildActivityHeatmap: بلا محاولات يعطي خريطة فارغة صالحة', () => {
  const map = buildActivityHeatmap([], { now: NOW });
  assert.equal(map.total, 0);
  assert.equal(map.activeDays, 0);
  assert.equal(map.cells.length, 84);
  assert.ok(map.cells.every((c) => c.level === 0));
});

test('buildWeeklyTrend: يجمع المحاولات وXP حسب الأسبوع ويبدأ الاثنين', () => {
  const rows = buildWeeklyTrend({
    attempts: [
      { sessionId: 's1#0', score: 80, at: at(2026, 12, 17) },
      { sessionId: 's1#1', score: 60, at: at(2026, 12, 15) },
      { sessionId: 's2#0', score: 50, at: at(2026, 11, 25) },
    ],
    completed: {
      a: { score: 80, xp: 30, at: at(2026, 12, 15) },
      old: { score: 90, xp: 100, at: at(2026, 9, 1) },
    },
    challenges: {
      c1: { score: 70, xp: 10, at: at(2026, 12, 16) },
    },
  }, { now: NOW, weeks: 8 });

  assert.equal(rows.length, 8);
  const current = rows[rows.length - 1];
  assert.equal(current.key, '2026-12-14');
  assert.equal(current.sessions, 2);
  assert.equal(current.accuracy, 70);
  assert.equal(current.xp, 40);

  const previous = rows.find((r) => r.key === '2026-11-23');
  assert.ok(previous, 'أسبوع 23 نوفمبر موجود');
  assert.equal(previous.sessions, 1);
  assert.equal(previous.accuracy, 50);

  assert.equal(rows.reduce((sum, r) => sum + r.sessions, 0), 3);
  assert.equal(rows.reduce((sum, r) => sum + r.xp, 0), 40, 'XP الأقدم من النافذة لا يُحتسب');
});

test('buildReviewQueue: المستحق والمتأخر و7 أيام والنضج', () => {
  const now = NOW;
  const cards = [
    { due: now - 2 * 86400000, step: 4 }, // متأخرة وراسخة
    { due: now - 3600000, step: 2 }, // مستحقة اليوم وغير متأخرة
    { due: now + 5 * 3600000, step: 0 }, // اليوم لكن ليست مستحقة بعد
    { due: addLocalDays(now, 1) + 2 * 3600000, step: 5 }, // غداً وراسخة
    { due: addLocalDays(now, 3) + 3600000, step: 1 }, // بعد 3 أيام
    { due: addLocalDays(now, 10), step: 1 }, // خارج النافذة
    { due: 'bad', step: 2 }, // تُتجاهل
  ];

  const q = buildReviewQueue(cards, { now, days: 7 });
  assert.equal(q.total, 6);
  assert.equal(q.dueNow, 2);
  assert.equal(q.dueToday, 3);
  assert.equal(q.overdue, 1);
  assert.equal(q.nextDue, cards[2].due);
  assert.deepEqual(q.maturity, { fresh: 1, learning: 3, mature: 2 });
  assert.equal(q.days.length, 7);
  assert.equal(q.days[0].due, 2, 'اليوم: المستحقة الآن + المستحقة لاحقاً اليوم');
  assert.equal(q.days[1].due, 1, 'غداً');
  assert.equal(q.days[3].due, 1, 'بعد 3 أيام');
  assert.equal(q.days[2].due, 0);
  assert.equal(q.days[6].due, 0);
});

test('examReadiness: بلا بيانات = صفر ورسالة البدء', () => {
  const r = examReadiness({ attempts: [], cards: [], exams: [], now: NOW });
  assert.equal(r.score, 0);
  assert.equal(r.hasData, false);
  assert.equal(r.label, 'ابدأ أول جلسة');
  assert.equal(r.tone, 'danger');
  assert.equal(r.examScore, null);
  assert.equal(r.reviewHealth, null);
});

test('examReadiness: يعيد معايرة الأوزان عند غياب مكوّن ولا يعاقب الطالب', () => {
  const r = examReadiness({
    attempts: [{ sessionId: 'cardio#0', score: 90, at: at(2026, 12, 12) }],
    cards: [],
    exams: [],
    now: NOW,
  });
  assert.equal(r.accuracy, 90);
  assert.equal(r.score, 90, 'الدقة وحدها تصبح 100% من الوزن');
  assert.equal(r.label, 'جاهز للامتحان');
  assert.equal(r.tone, 'success');
  assert.equal(r.sessions, 1);
  assert.match(r.reasons.join(' '), /دقة آخر 30 يوماً 90%/);
});

test('examReadiness: يجمع الدقة وآخر 3 محاكاة وصحة المراجعة', () => {
  const r = examReadiness({
    attempts: [
      { sessionId: 's1#0', score: 100, at: at(2026, 12, 10) },
      { sessionId: 'daily#0', score: 0, at: at(2026, 12, 10) },
      { sessionId: 'retry#0', score: 0, at: at(2026, 12, 10) },
      { sessionId: 'review#0', score: 0, at: at(2026, 12, 10) },
      { sessionId: 's1#1', score: 0, at: at(2026, 10, 1) },
    ],
    cards: [
      { due: startOfLocalDay(NOW) - 3600000, step: 1 },
      { due: addLocalDays(NOW, 2), step: 5 },
    ],
    exams: [
      { at: at(2026, 12, 1), percentage: 40 }, // خارج آخر 3
      { at: at(2026, 12, 5), percentage: 70 },
      { at: at(2026, 12, 8), percentage: 80 },
      { at: at(2026, 12, 11), percentage: 90 },
      { at: at(2026, 1, 1), percentage: 10 }, // أقدم من 90 يوماً
    ],
    now: NOW,
  });

  assert.equal(r.accuracy, 100, 'تجاهل daily/retry/review والأقدم من 30 يوماً');
  assert.equal(r.examScore, 80, 'متوسط آخر 3 محاكاة');
  assert.equal(r.reviewHealth, 50, 'بطاقة متأخرة من أصل 2');
  assert.equal(r.score, Math.round((100 * 0.55 + 80 * 0.30 + 50 * 0.15) / 1), 'الوزن الكامل 100%');
  assert.equal(r.sessions, 1);
  assert.equal(r.exams, 3);
  assert.equal(r.label, 'جاهز للامتحان');
});

test('examReadiness: عتبات التسمية واللون', () => {
  const near = examReadiness({
    attempts: [{ sessionId: 's1#0', score: 70, at: at(2026, 12, 12) }],
    now: NOW,
  });
  assert.equal(near.label, 'قريب من الجاهزية');
  assert.equal(near.tone, 'warn');

  const needs = examReadiness({
    attempts: [{ sessionId: 's1#0', score: 50, at: at(2026, 12, 12) }],
    cards: [{ due: startOfLocalDay(NOW) - 1000, step: 0 }],
    now: NOW,
  });
  assert.equal(needs.label, 'يحتاج مراجعة');
  assert.equal(needs.tone, 'danger');
  assert.match(needs.reasons.join(' '), /1 بطاقة متأخرة/);
});

test('buildSubjectPerformance: متوسط واتجاه وترتيب من الأضعف', () => {
  const rows = buildSubjectPerformance([
    // مادة تتحسن: آخر 3 = 90، ما قبلها = 60
    { sessionId: 'a#0', score: 50, at: at(2026, 12, 1) },
    { sessionId: 'a#1', score: 60, at: at(2026, 12, 2) },
    { sessionId: 'a#2', score: 70, at: at(2026, 12, 3) },
    { sessionId: 'a#3', score: 80, at: at(2026, 12, 4) },
    { sessionId: 'a#4', score: 90, at: at(2026, 12, 5) },
    { sessionId: 'a#5', score: 100, at: at(2026, 12, 6) },
    // مادة ضعيفة ثابتة
    { sessionId: 'b#0', score: 40, at: at(2026, 12, 7) },
    // تُستبعد
    { sessionId: 'daily#0', score: 10, at: at(2026, 12, 7) },
    { sessionId: 'c#0', score: NaN, at: at(2026, 12, 7) },
  ]);

  assert.equal(rows.length, 2);
  assert.equal(rows[0].subjectId, 'b');
  assert.equal(rows[0].accuracy, 40);
  assert.equal(rows[0].weak, true);
  assert.equal(rows[0].count, 1);

  const a = rows[1];
  assert.equal(a.subjectId, 'a');
  assert.equal(a.count, 6);
  assert.equal(a.accuracy, 75);
  assert.equal(a.trend, 30);
  assert.equal(a.improving, true);
  assert.equal(a.lastDay, '2026-12-06');
  assert.equal(a.weak, false);
});

test('startOfLocalDay وaddLocalDays يحافظان على منتصف الليل المحلي', () => {
  const start = startOfLocalDay(NOW);
  assert.equal(new Date(start).getHours(), 0);
  assert.equal(new Date(start).getMinutes(), 0);
  const next = addLocalDays(start, 1);
  assert.equal(new Date(next).getHours(), 0);
  assert.equal(new Date(next).getDate(), 18);
  assert.equal(iso(next).length > 0, true);
});
