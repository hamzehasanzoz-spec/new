import { test } from 'node:test';
import assert from 'node:assert/strict';

const local = new Map();
const events = [];
globalThis.localStorage = {
  getItem: (k) => (local.has(k) ? local.get(k) : null),
  setItem: (k, v) => local.set(k, String(v)),
  removeItem: (k) => local.delete(k),
  clear: () => local.clear(),
};
globalThis.window = { dispatchEvent: (event) => events.push(event?.type || event) };
globalThis.CustomEvent = class CustomEvent {
  constructor(type, opts) { this.type = type; this.detail = opts?.detail; }
};

const { buildExport } = await import('../src/lib/exportData.js');
const { parseExport, restoreExport, IMPORT_ERRORS } = await import('../src/lib/importData.js');
const { getProgress } = await import('../src/features/learn/progress.js');
const { getReviewCards } = await import('../src/features/learn/srs.js');

function card(id = 'q1') {
  return {
    id,
    type: 'mcq',
    prompt: 'سؤال',
    options: ['أ', 'ب', 'ج', 'د'],
    answer: 0,
    explanation: 'شرح',
    subjectId: 'step1-cardio',
    step: 1,
    due: Date.now(),
    at: Date.now(),
  };
}

function exportText(overrides = {}) {
  return JSON.stringify(buildExport({
    progress: { xp: 320, completed: { s1: { score: 80 } }, challenges: { c1: { score: 90 } } },
    cards: [card()],
    now: 1700000000000,
    ...overrides,
  }));
}

test('parseExport يقبل ملفاً أنتجته النسخة الحالية', () => {
  const parsed = parseExport(exportText());
  assert.equal(parsed.ok, true);
  assert.equal(parsed.data.progress.xp, 320);
  assert.equal(parsed.data.cards.length, 1);
  assert.equal(parsed.data.exportedAt, new Date(1700000000000).toISOString());
});

test('parseExport يشرح سبب رفض الملفات غير الصالحة', () => {
  assert.equal(parseExport('{oops').reason, 'invalid-json');
  assert.equal(parseExport('[]').reason, 'invalid-json');
  assert.equal(parseExport(JSON.stringify({ app: 'OTHER', kind: 'local-progress', version: 1 })).reason, 'not-meddy');
  assert.equal(parseExport(JSON.stringify({ app: 'MEDDY BUDDY', kind: 'local-progress', version: 9 })).reason, 'bad-version');
  assert.equal(parseExport(JSON.stringify({ app: 'MEDDY BUDDY', kind: 'local-progress', version: 1 })).reason, 'empty');
  assert.equal(IMPORT_ERRORS['not-meddy'].includes('MEDDY BUDDY'), true);
});

test('restoreExport يستبدل التقدّم والبطاقات القديمة', () => {
  local.clear();
  events.length = 0;
  local.set('meddy_progress_v1', JSON.stringify({ xp: 999, completed: { old: {} } }));
  local.set('meddy_srs_v1', JSON.stringify({ version: 1, cards: { old: card('old') } }));

  const parsed = parseExport(exportText());
  const res = restoreExport(parsed.data);

  assert.deepEqual(res, { ok: true, cards: 1 });
  const progress = getProgress();
  assert.equal(progress.xp, 320);
  assert.deepEqual(Object.keys(progress.completed), ['s1']);
  assert.equal(progress.challenges.c1.score, 90);
  assert.equal(progress.completed.old, undefined);
  assert.deepEqual(getReviewCards().map((c) => c.id), ['q1']);
  assert.ok(events.includes('meddy-progress-change'));
});

test('restoreExport ينظّف القيم التالفة ويحدّ الطول', () => {
  local.clear();
  const parsed = parseExport(JSON.stringify({
    app: 'MEDDY BUDDY',
    kind: 'local-progress',
    version: 1,
    progress: {
      xp: 'bad',
      hearts: 99,
      freezes: 9,
      dailyGoal: 999,
      completed: [],
      mistakes: 'no',
      streak: 'bad',
      attempts: Array.from({ length: 150 }, (_, i) => ({ i })),
    },
    review: { cards: 'nope' },
  }));

  const res = restoreExport(parsed.data);
  assert.equal(res.ok, true);

  const p = getProgress();
  assert.equal(p.xp, 0);
  assert.ok(p.hearts <= 8);
  assert.equal(p.freezes, 2);
  assert.equal(p.dailyGoal, 30);
  assert.deepEqual(p.completed, {});
  assert.deepEqual(p.mistakes, {});
  assert.equal(p.attempts.length, 100);
  assert.equal(p.streak.current, 0);
  assert.deepEqual(getReviewCards(), []);
});

test('restoreExport يرفض المدخلات الفارغة', () => {
  assert.deepEqual(restoreExport(null), { ok: false });
  assert.deepEqual(restoreExport({}), { ok: false });
});
