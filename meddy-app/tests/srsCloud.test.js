import { test } from 'node:test';
import assert from 'node:assert/strict';

/* ── بيئة localStorage وهمية ──────────────────────────────────────────────── */
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
  clear: () => store.clear(),
};
globalThis.window = { dispatchEvent: () => {}, addEventListener: () => {}, removeEventListener: () => {} };

const { mergeCards, getReviewCards } = await import('../src/features/learn/srs.js');
const {
  cardToRow, rowToCard, pushReviewCards, fetchReviewCards, syncReviewCards, SRS_TABLE,
} = await import('../src/features/learn/srsCloud.js');

const KEY = 'meddy_srs_v1';

function card(overrides = {}) {
  return {
    id: 'q1',
    type: 'mcq',
    prompt: 'ما التشخيص؟',
    options: ['أ', 'ب', 'ج', 'د'],
    answer: 0,
    explanation: 'لأن…',
    source: 'داخلي',
    subjectId: 'step1-cardio',
    step: 1,
    due: 1700000000000,
    lapses: 0,
    reviews: 1,
    createdAt: 1700000000000,
    at: 1700000000000,
    ...overrides,
  };
}

function seed(cards) {
  store.clear();
  store.set(KEY, JSON.stringify({ version: 1, cards }));
}

function fakeClient({ rows = [], fail = null } = {}) {
  const calls = { upserts: [], tables: [] };
  const builder = {
    _table: null,
    select() { return this; },
    eq() { return this; },
    upsert(payload, options) {
      if (fail === 'upsert') return Promise.resolve({ error: new Error('nope') });
      calls.upserts.push({ payload, options });
      return Promise.resolve({ error: null });
    },
    then(resolve) {
      if (fail === 'fetch') return Promise.resolve({ data: null, error: new Error('nope') }).then(resolve);
      return Promise.resolve({ data: rows, error: null }).then(resolve);
    },
  };
  return {
    calls,
    from(table) { calls.tables.push(table); builder._table = table; return builder; },
  };
}

test('cardToRow يحوّل البطاقة إلى صف صالح ويقصّ الخطوة', () => {
  const row = cardToRow(card({ step: 99 }), 'user-1');
  assert.equal(row.user_id, 'user-1');
  assert.equal(row.question_id, 'q1');
  assert.equal(row.subject_id, 'step1-cardio');
  assert.equal(row.step, 6);
  assert.equal(row.due_at, new Date(1700000000000).toISOString());
  assert.equal(row.updated_at, new Date(1700000000000).toISOString());
  assert.equal(row.payload.id, 'q1');
  assert.equal(cardToRow(null, 'u'), null);
  assert.equal(cardToRow(card(), null), null);
});

test('rowToCard يستعيد البطاقة ويعتمد الحمولة الكاملة', () => {
  const original = card();
  const restored = rowToCard(cardToRow(original, 'user-1'));
  assert.deepEqual(restored, original);

  const fromColumns = rowToCard({
    question_id: 'q2', subject_id: 's', step: 2, due_at: new Date(1700000000000).toISOString(),
    updated_at: new Date(1690000000000).toISOString(), payload: null,
  });
  assert.equal(fromColumns.id, 'q2');
  assert.equal(fromColumns.step, 2);
  assert.equal(fromColumns.due, 1700000000000);
});

test('mergeCards: الأحدث زمنياً يفوز ولا تتراجع المراجعة', () => {
  seed({ q1: card({ at: 2000, step: 4 }) });
  const changed = mergeCards([
    card({ at: 1000, step: 1 }),                       // أقدم → يُتجاهل
    card({ id: 'q2', at: 3000, step: 2 }),             // جديد → يُضاف
    card({ id: 'q3', prompt: '', options: [] }),         // لقطة ناقصة → تُتجاهل
  ]);
  assert.equal(changed, 1);
  const cards = getReviewCards();
  assert.equal(cards.find((c) => c.id === 'q1').step, 4);
  assert.ok(cards.find((c) => c.id === 'q2'));
  assert.equal(cards.find((c) => c.id === 'q3'), undefined);
});

test('pushReviewCards يرسل صفوفاً فقط ويتحمّل الفشل', async () => {
  const client = fakeClient();
  const res = await pushReviewCards('user-1', [card(), card({ id: 'q2' })], { client });
  assert.deepEqual(res, { ok: true, count: 2 });
  assert.equal(client.calls.tables[0], SRS_TABLE);
  assert.equal(client.calls.upserts[0].options.onConflict, 'user_id,question_id');

  const failing = fakeClient({ fail: 'upsert' });
  const bad = await pushReviewCards('user-1', [card()], { client: failing });
  assert.equal(bad.ok, false);

  assert.equal((await pushReviewCards(null, [card()])).ok, false);
  assert.equal((await pushReviewCards('user-1', [])).count, 0);
});

test('fetchReviewCards يرجع مصفوفة فارغة عند الخطأ', async () => {
  assert.deepEqual(await fetchReviewCards('user-1', { client: fakeClient({ fail: 'fetch' }) }), []);
  assert.deepEqual(await fetchReviewCards(null), []);
  const ok = await fetchReviewCards('user-1', { client: fakeClient({ rows: [cardToRow(card(), 'user-1')] }) });
  assert.equal(ok.length, 1);
  assert.equal(ok[0].id, 'q1');
});

test('syncReviewCards يدمج السحابة ويرفع الأحدث فقط', async () => {
  seed({ q1: card({ at: 5000, step: 5 }) });
  const cloudRow = cardToRow(card({ at: 1000, step: 1 }), 'user-1');
  const newRow = cardToRow(card({ id: 'q9', at: 900, step: 0 }), 'user-1');
  const client = fakeClient({ rows: [cloudRow, newRow] });

  const res = await syncReviewCards('user-1', { client });
  assert.equal(res.merged, 1); // q9 فقط أُضيفت؛ q1 المحلية أحدث
  assert.equal(res.pushed, 1); // q1 المحلية أحدث من نسختها السحابية
  assert.equal(client.calls.upserts[0].payload.length, 1);
  assert.equal(client.calls.upserts[0].payload[0].question_id, 'q1');
});
