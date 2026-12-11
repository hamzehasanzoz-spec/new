import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nextSchedule, recordReview, getDueItems, dueCount, getReviewSummary,
  buildReviewSession, removeReviewCard, clearSrs, getReviewCards,
  REVIEW_INTERVALS_MS, MAX_STEP, requestReviewIntent, consumeReviewIntent,
} from '../src/features/learn/srs.js';

/* ── بيئة اختبار بلا متصفح ────────────────────────────────────────────────── */
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
globalThis.sessionStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const MINUTE = 60000;
const DAY = 86400000;

function question(id = 'q1', extra = {}) {
  return {
    id,
    type: 'mcq',
    prompt: 'سؤال تجريبي؟',
    options: ['أ', 'ب', 'ج', 'د'],
    answer: 0,
    explanation: 'شرح',
    source: 'اختبار',
    ...extra,
  };
}

function reset() {
  clearSrs();
  store.clear();
}

/* ── جدولة ────────────────────────────────────────────────────────────────── */
test('الخطأ يعيد الخطوة إلى الصفر ويستحق بعد 10 دقائق', () => {
  const now = 1_000_000;
  assert.deepEqual(nextSchedule({ step: 3, correct: false, now }), {
    step: 0,
    due: now + REVIEW_INTERVALS_MS[0],
  });
});

test('الصحيح يزيد الخطوة والفواصل تصاعدية', () => {
  const now = 1_000_000;
  const s1 = nextSchedule({ step: 0, correct: true, now });
  assert.equal(s1.step, 1);
  assert.equal(s1.due, now + REVIEW_INTERVALS_MS[1]);

  const s2 = nextSchedule({ step: 1, correct: true, now });
  assert.equal(s2.step, 2);
  assert.ok(REVIEW_INTERVALS_MS[2] > REVIEW_INTERVALS_MS[1]);
});

test('الخطوة لا تتجاوز الحد الأقصى', () => {
  const now = 1_000_000;
  const s = nextSchedule({ step: MAX_STEP, correct: true, now });
  assert.equal(s.step, MAX_STEP);
  assert.equal(s.due, now + REVIEW_INTERVALS_MS[MAX_STEP]);
});

/* ── بنك المراجعة ─────────────────────────────────────────────────────────── */
test('الإجابة الصحيحة على سؤال غير محفوظ لا تنشئ بطاقة', () => {
  reset();
  assert.equal(recordReview(question('new'), true, { now: Date.now() }), null);
  assert.equal(getReviewCards().length, 0);
});

test('الخطأ يدخل السؤال إلى المراجعة ثم الصحيح يؤجّله يوماً', () => {
  reset();
  const now = Date.now();
  const card = recordReview(question('q1'), false, { now });
  assert.ok(card);
  assert.equal(card.step, 0);
  assert.equal(card.lapses, 1);
  assert.equal(card.due, now + 10 * MINUTE);
  assert.equal(dueCount(now), 0);
  assert.equal(dueCount(now + 11 * MINUTE), 1);

  const later = now + 11 * MINUTE;
  const updated = recordReview(question('q1'), true, { now: later });
  assert.equal(updated.step, 1);
  assert.equal(updated.due, later + DAY);
  assert.equal(updated.reviews, 2);
});

test('الأسئلة المستحقة مرتّبة بالأقرب وتُحترم الحدود', () => {
  reset();
  const now = Date.now();
  recordReview(question('a'), false, { now: now - 30 * MINUTE });
  recordReview(question('b'), false, { now: now - 20 * MINUTE });
  recordReview(question('c'), false, { now });

  const due = getDueItems({ now: now + 1, limit: 10 });
  assert.deepEqual(due.map((c) => c.id), ['a', 'b']);
  assert.equal(getDueItems({ now: now + 1, limit: 1 }).length, 1);
  assert.deepEqual(getReviewSummary(now + 1), {
    due: 2,
    total: 3,
    nextDue: now + 10 * MINUTE,
  });
});

test('جلسة المراجعة تُبنى من المستحق فقط', () => {
  reset();
  assert.equal(buildReviewSession(), null);

  const now = Date.now();
  recordReview(question('q1'), false, { now: now - 20 * MINUTE });
  recordReview(question('q2'), false, { now: now - 20 * MINUTE });
  recordReview(question('q3'), false, { now });

  const s = buildReviewSession({ now, limit: 12 });
  assert.ok(s);
  assert.equal(s.title, 'مراجعة اليوم');
  assert.equal(s.review, true);
  assert.equal(s.passScore, 60);
  assert.equal(s.questions.length, 2);
  assert.deepEqual(s.questions.map((q) => q.id).sort(), ['q1', 'q2']);
});

test('حذف بطاقة يزيلها من المستحق', () => {
  reset();
  const now = Date.now() - 20 * MINUTE;
  recordReview(question('q1'), false, { now });
  assert.equal(getReviewSummary().due, 1);
  removeReviewCard('q1');
  assert.equal(getReviewSummary().due, 0);
  assert.equal(getReviewCards().length, 0);
});

/* ── نيّة بدء المراجعة بين التبويبات ─────────────────────────────────────── */
test('نيّة المراجعة تُستهلك مرة واحدة فقط', () => {
  store.clear();
  requestReviewIntent();
  assert.equal(consumeReviewIntent(), true);
  assert.equal(consumeReviewIntent(), false);
});
