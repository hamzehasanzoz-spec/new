import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
};

const {
  OUTBOX_KEY, MAX_QUEUE, readOutbox, enqueueLesson, removeFromOutbox, pendingFor, outboxSize,
} = await import('../src/lib/outbox.js');
const { flushLessonQueue, PROGRESS_TABLE } = await import('../src/features/learn/sync.js');

function fakeClient({ failAfter = Infinity } = {}) {
  const calls = [];
  let count = 0;
  return {
    calls,
    from(table) {
      calls.push({ table, rows: [] });
      return {
        upsert(row, opts) {
          count += 1;
          calls[calls.length - 1].rows.push({ row, opts });
          if (count > failAfter) return Promise.resolve({ error: new Error('offline') });
          return Promise.resolve({ error: null });
        },
        select() { return this; },
        eq() { return Promise.resolve({ data: [], error: null }); },
      };
    },
  };
}

test('enqueueLesson يستبدل نفس الدرس ويحفظ المختلف', () => {
  mem.clear();
  assert.equal(enqueueLesson({ userId: 'u1', lessonId: 'a', score: 60, xp: 5 }), true);
  assert.equal(enqueueLesson({ userId: 'u1', lessonId: 'b', score: 80, xp: 9 }), true);
  assert.equal(enqueueLesson({ userId: 'u1', lessonId: 'a', score: 100, xp: 20 }), true);

  const rows = readOutbox();
  assert.equal(rows.length, 2);
  const a = rows.find((r) => r.lessonId === 'a');
  assert.equal(a.score, 100);
  assert.equal(a.xp, 20);

  assert.equal(enqueueLesson({ userId: '', lessonId: 'x' }), false);
  assert.equal(enqueueLesson({ userId: 'u1' }), false);
  assert.equal(enqueueLesson(null), false);
});

test('readOutbox يتحمل التلف وoutboxSize يحسب لمستخدم واحد', () => {
  mem.clear();
  mem.set(OUTBOX_KEY, '{ليس json');
  assert.deepEqual(readOutbox(), []);

  mem.set(OUTBOX_KEY, JSON.stringify([{ userId: 'u1', lessonId: 'a' }, { nope: true }]));
  assert.equal(readOutbox().length, 1);

  mem.set(OUTBOX_KEY, JSON.stringify([
    { userId: 'u1', lessonId: 'a' }, { userId: 'u2', lessonId: 'b' },
  ]));
  assert.equal(outboxSize('u1'), 1);
  assert.equal(pendingFor('u2')[0].lessonId, 'b');
  assert.equal(pendingFor('u3').length, 0);
});

test('removeFromOutbox يحذف الصف الصحيح فقط', () => {
  mem.clear();
  enqueueLesson({ userId: 'u1', lessonId: 'a' });
  enqueueLesson({ userId: 'u2', lessonId: 'a' });
  assert.equal(removeFromOutbox('u1', 'a'), true);
  assert.equal(removeFromOutbox('u1', 'a'), false);
  assert.deepEqual(pendingFor('u1'), []);
  assert.equal(pendingFor('u2').length, 1);
});

test('الصادر يحتفظ بآخر MAX_QUEUE صفاً فقط', () => {
  mem.clear();
  for (let i = 0; i < MAX_QUEUE + 10; i += 1) {
    enqueueLesson({ userId: 'u1', lessonId: `l${i}` });
  }
  const rows = readOutbox();
  assert.equal(rows.length, MAX_QUEUE);
  assert.equal(rows[rows.length - 1].lessonId, `l${MAX_QUEUE + 9}`);
  assert.equal(rows[0].lessonId, 'l10');
});

test('flushLessonQueue يرفع الناجح ويحتفظ بالفاشل', async () => {
  mem.clear();
  enqueueLesson({ userId: 'u1', lessonId: 'a', score: 60, xp: 5 });
  enqueueLesson({ userId: 'u1', lessonId: 'b', score: 80, xp: 9 });
  enqueueLesson({ userId: 'u2', lessonId: 'c', score: 90, xp: 10 });

  const client = fakeClient();
  const res = await flushLessonQueue('u1', { client });
  assert.deepEqual(res, { sent: 2, left: 0 });
  assert.equal(client.calls[0].table, PROGRESS_TABLE);
  assert.equal(client.calls[0].rows[0].opts.onConflict, 'user_id,lesson_id');
  assert.equal(outboxSize('u1'), 0);
  // مستخدم آخر لم يُمس
  assert.equal(outboxSize('u2'), 1);
});

test('flushLessonQueue يتوقف عند الفشل ويترك الباقي', async () => {
  mem.clear();
  enqueueLesson({ userId: 'u1', lessonId: 'a' });
  enqueueLesson({ userId: 'u1', lessonId: 'b' });
  enqueueLesson({ userId: 'u1', lessonId: 'c' });

  const client = fakeClient({ failAfter: 1 });
  const res = await flushLessonQueue('u1', { client });
  assert.deepEqual(res, { sent: 1, left: 2 });
  assert.equal(outboxSize('u1'), 2);
});

test('flushLessonQueue بلا صادر أو بلا مستخدم لا يفعل شيئاً', async () => {
  mem.clear();
  assert.deepEqual(await flushLessonQueue('u1', { client: fakeClient() }), { sent: 0, left: 0 });
  enqueueLesson({ userId: 'u1', lessonId: 'a' });
  assert.deepEqual(await flushLessonQueue('', { client: fakeClient() }), { sent: 0, left: 0 });
  assert.equal(outboxSize('u1'), 1);
});
