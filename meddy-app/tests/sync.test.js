import { test } from 'node:test';
import assert from 'node:assert/strict';

/* ── بيئة متصفح وهمية ─────────────────────────────────────────────────────── */
const local = new Map();
globalThis.localStorage = {
  getItem: (k) => (local.has(k) ? local.get(k) : null),
  setItem: (k, v) => local.set(k, String(v)),
  removeItem: (k) => local.delete(k),
  clear: () => local.clear(),
};

const { enqueueLesson, readOutbox } = await import('../src/lib/outbox.js');
const { flushLessonQueue, PROGRESS_TABLE } = await import('../src/features/learn/sync.js');

function fakeClient(results) {
  const calls = [];
  return {
    calls,
    from(table) {
      assert.equal(table, PROGRESS_TABLE);
      return {
        upsert: async (row) => {
          calls.push(row);
          return results[calls.length - 1] || {};
        },
      };
    },
  };
}

test('flushLessonQueue يرفع كل الصادر ويفرّغه', async () => {
  local.clear();
  enqueueLesson({ userId: 'u1', lessonId: 's1', score: 80, xp: 10 });
  enqueueLesson({ userId: 'u1', lessonId: 's2', score: 90, xp: 12 });
  const client = fakeClient([{}, {}]);

  const res = await flushLessonQueue('u1', { client });

  assert.deepEqual(res, { sent: 2, left: 0 });
  assert.equal(client.calls.length, 2);
  assert.equal(client.calls[0].user_id, 'u1');
  assert.equal(client.calls[1].lesson_id, 's2');
  assert.deepEqual(readOutbox(), []);
});

test('flushLessonQueue يتوقف عند أول فشل ويحتفظ بالباقي', async () => {
  local.clear();
  enqueueLesson({ userId: 'u1', lessonId: 's1', score: 80, xp: 10 });
  enqueueLesson({ userId: 'u1', lessonId: 's2', score: 90, xp: 12 });
  const client = fakeClient([{ error: { message: 'offline' } }]);

  const res = await flushLessonQueue('u1', { client });

  assert.deepEqual(res, { sent: 0, left: 2 });
  assert.equal(client.calls.length, 1);
});

test('flushLessonQueue لا يرفع صادر مستخدم آخر', async () => {
  local.clear();
  enqueueLesson({ userId: 'u2', lessonId: 's9' });
  const client = fakeClient([{}]);

  const res = await flushLessonQueue('u1', { client });

  assert.deepEqual(res, { sent: 0, left: 0 });
  assert.equal(client.calls.length, 0);
  assert.equal(readOutbox().length, 1);
});

test('flushLessonQueue بلا مستخدم يعود بصفر بلا عمل', async () => {
  local.clear();
  const res = await flushLessonQueue('');
  assert.deepEqual(res, { sent: 0, left: 0 });
});
