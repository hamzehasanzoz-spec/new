import { test } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
const events = [];
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
globalThis.window = {
  dispatchEvent: (e) => events.push(e?.type || e),
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.CustomEvent = class CustomEvent {
  constructor(type, opts) { this.type = type; this.detail = opts?.detail; }
};

const {
  saveExamResult, getExamHistory, getLastExam, getExamSummary, clearExamHistory,
  EXAM_HISTORY_KEY, MAX_EXAM_HISTORY,
} = await import('../src/features/learn/examHistory.js');

test('saveExamResult يحفظ النتيجة ويشتق النسبة ويُنظّف القيم', () => {
  store.clear();
  clearExamHistory();
  events.length = 0;

  const entry = saveExamResult({
    subject: '  تشريح  ',
    score: 24,
    total: 30,
    timeUsed: 1500.6,
    answered: 28,
    flagged: 2,
    at: '2026-12-17T09:00:00.000Z',
  });

  assert.equal(entry.subject, 'تشريح');
  assert.equal(entry.score, 24);
  assert.equal(entry.total, 30);
  assert.equal(entry.percentage, 80);
  assert.equal(entry.timeUsed, 1501);
  assert.equal(entry.answered, 28);
  assert.equal(entry.flagged, 2);
  assert.equal(entry.at, '2026-12-17T09:00:00.000Z');
  assert.ok(events.includes('meddy-exam-change'));

  const list = getExamHistory();
  assert.equal(list.length, 1);
  assert.deepEqual(list[0], entry);
  assert.equal(store.has(EXAM_HISTORY_KEY), true);
});

test('saveExamResult: قيم شاذة لا تنتج نتيجة سالبة أو نسبة فوق 100', () => {
  clearExamHistory();
  const entry = saveExamResult({ score: 999, total: 10, percentage: 250, timeUsed: -50 });
  assert.equal(entry.score, 10);
  assert.equal(entry.total, 10);
  assert.equal(entry.percentage, 100);
  assert.equal(entry.timeUsed, 0);

  assert.equal(saveExamResult({}), null);
  assert.equal(saveExamResult(null), null);
});

test('getExamSummary: العدد والمتوسط والأفضل والأخير', () => {
  clearExamHistory();
  saveExamResult({ subject: 'A', score: 18, total: 30, timeUsed: 600, at: '2026-12-10T09:00:00.000Z' });
  saveExamResult({ subject: 'B', score: 27, total: 30, timeUsed: 900, at: '2026-12-12T09:00:00.000Z' });
  saveExamResult({ subject: 'A', score: 21, total: 30, timeUsed: 720, at: '2026-12-15T09:00:00.000Z' });

  const summary = getExamSummary();
  assert.equal(summary.count, 3);
  assert.equal(summary.average, 73);
  assert.equal(summary.best.subject, 'B');
  assert.equal(summary.best.percentage, 90);
  assert.equal(summary.last.subject, 'A');
  assert.equal(summary.last.percentage, 70);
  assert.equal(getLastExam().subject, 'A');
});

test('السجل يحتفظ بآخر 20 محاكاة فقط', () => {
  clearExamHistory();
  for (let i = 0; i < MAX_EXAM_HISTORY + 5; i += 1) {
    saveExamResult({
      subject: `مادة ${i}`,
      score: i,
      total: 100,
      at: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
    });
  }
  const list = getExamHistory();
  assert.equal(list.length, MAX_EXAM_HISTORY);
  assert.equal(list[0].subject, 'مادة 5');
  assert.equal(list[list.length - 1].subject, `مادة ${MAX_EXAM_HISTORY + 4}`);
});

test('clearExamHistory يمسح السجل ويُطلق الحدث', () => {
  saveExamResult({ subject: 'X', score: 5, total: 10 });
  events.length = 0;
  clearExamHistory();
  assert.deepEqual(getExamHistory(), []);
  assert.equal(getLastExam(), null);
  assert.deepEqual(getExamSummary(), { count: 0, average: null, best: null, last: null });
  assert.ok(events.includes('meddy-exam-change'));
  assert.equal(store.has(EXAM_HISTORY_KEY), false);
});
