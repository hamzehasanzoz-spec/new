import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildExport, EXPORT_VERSION } from '../src/lib/exportData.js';

test('buildExport يبني ملفاً منظّماً بلا معرّفات شخصية', () => {
  const out = buildExport({
    progress: {
      xp: 320,
      gems: 12,
      hearts: 4,
      freezes: 1,
      dailyGoal: 50,
      streak: { current: 6, longest: 9, lastActive: '2026-12-13', freezeUsedAt: 'x' },
      completed: { 's1': { score: 80, passed: true } },
      mistakes: { q1: { prompt: 'س' } },
      challenges: { 'c1': { score: 90 } },
      attempts: [{ sessionId: 's1', score: 80 }],
    },
    cards: [{ id: 'q1', step: 2 }],
    outbox: [{ userId: 'secret-uuid', lessonId: 's2', score: 70, xp: 10, at: 5 }],
    now: 1700000000000,
  });

  assert.equal(out.app, 'MEDDY BUDDY');
  assert.equal(out.version, EXPORT_VERSION);
  assert.equal(out.exportedAt, new Date(1700000000000).toISOString());
  assert.deepEqual(out.progress.streak, { current: 6, longest: 9, lastActive: '2026-12-13' });
  assert.equal(out.progress.xp, 320);
  assert.equal(out.progress.dailyGoal, 50);
  assert.deepEqual(out.progress.challenges, { c1: { score: 90 } });
  assert.equal(out.review.cards.length, 1);
  assert.deepEqual(out.pendingSync, [{ lessonId: 's2', score: 70, xp: 10, at: 5 }]);
  assert.ok(!JSON.stringify(out).includes('secret-uuid'), 'لا معرّف مستخدم في الملف');
});

test('buildExport يعطي قيماً افتراضية آمنة للحالة الفارغة', () => {
  const out = buildExport();
  assert.equal(out.progress.xp, 0);
  assert.equal(out.progress.hearts, 5);
  assert.equal(out.progress.dailyGoal, 30);
  assert.equal(out.progress.streak, null);
  assert.deepEqual(out.progress.completed, {});
  assert.deepEqual(out.review.cards, []);
  assert.deepEqual(out.pendingSync, []);
});

test('buildExport لا يتأثر بالمدخلات التالفة', () => {
  const out = buildExport({
    progress: { xp: 'NaN', gems: null, hearts: 'x', dailyGoal: '20', completed: [], streak: 'bad' },
    cards: 'nope',
    outbox: { a: 1 },
  });
  assert.equal(out.progress.xp, 0);
  assert.equal(out.progress.gems, 0);
  assert.equal(out.progress.hearts, 5);
  assert.equal(out.progress.dailyGoal, 20);
  assert.deepEqual(out.progress.completed, {});
  assert.equal(out.progress.streak, null);
  assert.deepEqual(out.review.cards, []);
  assert.deepEqual(out.pendingSync, []);
});
