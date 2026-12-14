import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  track, getAnalyticsSnapshot, setAnalyticsEnabled, isAnalyticsEnabled,
} from '../src/lib/analytics.js';

/* ── عميل القياس ──────────────────────────────────────────────────────────── */
test('track يقتصر على الخصائص البدائية ويقصّ النصوص', () => {
  setAnalyticsEnabled(true);
  track('answer', {
    correct: true,
    score: 42,
    note: 'ن'.repeat(200),
    nested: { secret: 'x' },
    fn: () => {},
  });
  const snapshot = getAnalyticsSnapshot();
  const event = snapshot.events[snapshot.events.length - 1];
  assert.equal(event.n, 'answer');
  assert.equal(event.p.correct, true);
  assert.equal(event.p.score, 42);
  assert.equal(event.p.note.length, 80);
  assert.equal(event.p.nested, undefined);
  assert.equal(event.p.fn, undefined);
});

test('تعطيل التحليلات يمنع جمع الأحداث', () => {
  setAnalyticsEnabled(true);
  track('before_disable');
  const before = getAnalyticsSnapshot().events.length;
  setAnalyticsEnabled(false);
  assert.equal(isAnalyticsEnabled(), false);
  track('after_disable');
  assert.equal(getAnalyticsSnapshot().events.length, 0);
  assert.ok(before >= 1);
  setAnalyticsEnabled(true);
});

test('السجل يحتفظ بآخر 50 حدثاً فقط والأحدث يبقى', () => {
  setAnalyticsEnabled(true);
  for (let i = 0; i < 60; i += 1) track('bulk', { i });
  const events = getAnalyticsSnapshot().events;
  assert.equal(events.length, 50);
  assert.equal(events[events.length - 1].p.i, 59);
});

test('اسم الحدث الفارغ يُتجاهل والطويل يُقصّ إلى 40 حرفاً', () => {
  setAnalyticsEnabled(true);
  const before = getAnalyticsSnapshot().events.length;
  track('');
  assert.equal(getAnalyticsSnapshot().events.length, before);

  track('y'.repeat(100), { a: 1 });
  const events = getAnalyticsSnapshot().events;
  assert.equal(events[events.length - 1].n.length, 40);
});
