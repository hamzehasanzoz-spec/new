import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  completeSession, getWeeklyPlan, getSubjectAccuracy, WEEKLY_SESSION_TARGET, recordAttempt,
} from '../src/features/learn/progress.js';
import { buildAskPrompt, requestAskCoach, consumeAskCoach } from '../src/lib/askCoach.js';
import {
  saveResume, getResume, clearResume, requestResumeIntent, consumeResumeIntent,
} from '../src/features/learn/sessionResume.js';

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
const sessionStore = makeStore();
globalThis.localStorage = local.api;
globalThis.sessionStorage = sessionStore.api;

const KEY = 'meddy_progress_v1';

test('الخطة الأسبوعية تحسب جلسات هذا الأسبوع فقط', () => {
  local.store.clear();
  completeSession('step1-cardiovascular#0', { score: 80, xp: 10, passed: true });
  completeSession('step1-renal#0', { score: 75, xp: 5, passed: true });

  const raw = JSON.parse(local.store.get(KEY));
  raw.completed['step1-msk#0'] = {
    score: 90,
    xp: 9,
    passed: true,
    at: new Date(Date.now() - 40 * 86400000).toISOString(),
  };
  local.store.set(KEY, JSON.stringify(raw));

  const plan = getWeeklyPlan();
  assert.equal(plan.done, 2);
  assert.equal(plan.target, WEEKLY_SESSION_TARGET);
  assert.equal(plan.left, 2);
  assert.equal(plan.pct, 50);
});

test('دقة المواد ترتّب الأضعف أولاً وتستثني التحدي اليومي', () => {
  local.store.clear();
  completeSession('step1-cardiovascular#0', { score: 60, xp: 10, passed: true });
  completeSession('step1-cardiovascular#1', { score: 80, xp: 10, passed: true });
  completeSession('step1-renal#0', { score: 75, xp: 10, passed: true });
  completeSession('daily#2026-12-12', { score: 20, xp: 5, passed: false });

  const rows = getSubjectAccuracy();
  assert.deepEqual(
    rows.map((r) => [r.subjectId, r.accuracy, r.count]),
    [['step1-cardiovascular', 70, 2], ['step1-renal', 75, 1]],
  );
});

test('المحاولة الفاشلة تُحتسب في الأسبوع وتُدخل في دقة المادة', () => {
  local.store.clear();
  recordAttempt({ sessionId: 'step1-renal#0', score: 40, passed: false });
  recordAttempt({ sessionId: 'step1-renal#0', score: 50, passed: false });

  // 2 محاولات هذا الأسبوع وإن لم تُجتَز
  assert.equal(getWeeklyPlan().done, 2);

  // الدقة من المحاولات الفعلية (45%) لا من الجلسات الناجحة فقط
  const rows = getSubjectAccuracy();
  assert.deepEqual(rows.map((r) => [r.subjectId, r.accuracy, r.count]), [['step1-renal', 45, 2]]);
});

test('سجل المحاولات يبقى محدوداً بـ100 عنصر', () => {
  local.store.clear();
  for (let i = 0; i < 105; i += 1) {
    recordAttempt({ sessionId: 'step1-msk#0', score: 50, passed: false });
  }
  const raw = JSON.parse(local.store.get(KEY));
  assert.equal(raw.attempts.length, 100);
});

test('نص «اسأل المدرّب» يبنى من بيانات السؤال', () => {
  const mcq = {
    type: 'mcq',
    prompt: 'ما التشخيص الأرجح؟',
    options: ['التهاب التامور', 'احتشاء عضلة القلب'],
    answer: 1,
  };
  const text = buildAskPrompt(mcq, { ar: 'القلب والأوعية' });
  assert.ok(text.includes('في مادة القلب والأوعية'));
  assert.ok(text.includes('«ما التشخيص الأرجح؟»'));
  assert.ok(text.includes('الإجابة الصحيحة: احتشاء عضلة القلب'));

  const tf = buildAskPrompt({ type: 'tf', prompt: 'الحمى علامة؟', answer: true }, null);
  assert.ok(tf.includes('الإجابة الصحيحة: صح'));
});

test('نيّة سؤال المدرّب تُستهلك مرة واحدة فقط', () => {
  sessionStore.store.clear();
  assert.equal(requestAskCoach({ question: { prompt: 'سؤال', type: 'tf', answer: false } }), true);
  const first = consumeAskCoach();
  assert.ok(first?.prompt.includes('سؤال'));
  assert.equal(consumeAskCoach(), null);
  assert.equal(requestAskCoach({ question: null }), false);
});

test('لقطة الاستئناف تُحفظ وتُقرأ وتُستهلك مرة واحدة', () => {
  local.store.clear();
  sessionStore.store.clear();

  saveResume({
    subjectId: 'step1-renal',
    subjectName: 'الكلية',
    sessionId: 'step1-renal#0',
    sessionTitle: 'الجلسة 1',
    answers: [{ qid: 'q1', correct: true }],
    nextIndex: 1,
    total: 9,
  });

  const r = getResume();
  assert.equal(r.subjectId, 'step1-renal');
  assert.equal(r.nextIndex, 1);
  assert.equal(r.total, 9);
  assert.equal(r.answers.length, 1);

  assert.equal(requestResumeIntent(r), true);
  const intent = consumeResumeIntent();
  assert.equal(intent.sessionId, 'step1-renal#0');
  assert.equal(consumeResumeIntent(), null);

  clearResume();
  assert.equal(getResume(), null);
});

test('لا لقطة استئناف بلا إجابات', () => {
  local.store.clear();
  saveResume({ subjectId: 's', sessionId: 's#0', answers: [], nextIndex: 0, total: 5 });
  assert.equal(getResume(), null);
});

