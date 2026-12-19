import { test } from 'node:test';
import assert from 'node:assert/strict';

/* ── بيئة متصفح وهمية ─────────────────────────────────────────────────────── */
const local = new Map();
const session = new Map();
const events = [];
globalThis.localStorage = {
  getItem: (k) => (local.has(k) ? local.get(k) : null),
  setItem: (k, v) => local.set(k, String(v)),
  removeItem: (k) => local.delete(k),
  clear: () => local.clear(),
};
globalThis.sessionStorage = {
  getItem: (k) => (session.has(k) ? session.get(k) : null),
  setItem: (k, v) => session.set(k, String(v)),
  removeItem: (k) => session.delete(k),
  clear: () => session.clear(),
};
globalThis.window = {
  dispatchEvent: (e) => events.push(e?.type || e),
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, opts) { this.type = type; this.detail = opts?.detail; }
};

const { resetProgress } = await import('../src/features/learn/progress.js');
const { recordReview, getReviewCards } = await import('../src/features/learn/srs.js');
const { saveResume, getResume, requestResumeIntent } = await import('../src/features/learn/sessionResume.js');
const { enqueueLesson, readOutbox } = await import('../src/lib/outbox.js');
const { saveExamResult, getExamHistory } = await import('../src/features/learn/examHistory.js');
const { resetLocalProgress } = await import('../src/lib/resetLocal.js');

function question(id = 'q1') {
  return {
    id,
    type: 'mcq',
    prompt: 'سؤال',
    options: ['أ', 'ب', 'ج', 'د'],
    answer: 0,
    explanation: 'شرح',
    subjectId: 'step1-cardio',
  };
}

test('resetLocalProgress يمسح التقدّم والمراجعة والاستئناف والصادر', () => {
  local.clear();
  session.clear();
  events.length = 0;

  // تقدّم غير افتراضي
  resetProgress();
  const raw = JSON.parse(local.get('meddy_progress_v1'));
  local.set('meddy_progress_v1', JSON.stringify({ ...raw, xp: 320, completed: { s1: { score: 90 } } }));

  recordReview(question(), false, { subject: 'step1-cardio' });
  assert.equal(getReviewCards().length, 1);

  saveResume({
    subjectId: 'step1-cardio', sessionId: 's1', answers: [{ qid: 'q1', correct: true }], nextIndex: 1, total: 2,
  });
  requestResumeIntent({ subjectId: 'step1-cardio', sessionId: 's1' });
  enqueueLesson({ userId: 'u1', lessonId: 's1' });
  saveExamResult({ subject: 'تشريح', score: 24, total: 30, percentage: 80, timeUsed: 1500 });
  local.set('meddy_push_last_v1', '2026-12-13');
  local.set('meddy_daily_minutes_v1', '40');
  local.set('meddy_exam_date', '2027-01-15');
  local.set('meddy_reminder_hour_v1', '21');

  const res = resetLocalProgress(globalThis);
  assert.deepEqual(res, { ok: true });

  const p = JSON.parse(local.get('meddy_progress_v1'));
  assert.equal(p.xp, 0);
  assert.deepEqual(p.completed, {});
  assert.equal(getReviewCards().length, 0);
  assert.equal(getResume(), null);
  assert.deepEqual(readOutbox(), []);
  assert.deepEqual(getExamHistory(), []);
  assert.equal(session.has('meddy_resume_intent'), false);
  assert.equal(local.has('meddy_push_last_v1'), false);
  assert.equal(local.has('meddy_daily_minutes_v1'), false, 'دقائق المذاكرة تُمسح مع هدف XP');
  assert.equal(local.get('meddy_exam_date'), '2027-01-15', 'موعد الامتحان تفضيل شخصي يبقى');
  assert.equal(local.get('meddy_reminder_hour_v1'), '21', 'ساعة التذكير تفضيل شخصي يبقى');
  assert.ok(events.includes('meddy-progress-change'));
});

test('resetLocalProgress يتحمّل غياب التخزين', () => {
  const bare = {};
  const res = resetLocalProgress(bare);
  assert.equal(res.ok, true);
});
