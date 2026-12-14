import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  cleanProps, cleanEvents, cleanAnalyticsRow,
  MAX_EVENTS, MAX_PROPS, MAX_PROP_LEN,
} from '../server/analyticsPayload.js';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('cleanProps يبقي البدائيات فقط ويقصّ النصوص', () => {
  const props = cleanProps({
    ok: true,
    score: 7,
    subject: 'x'.repeat(200),
    nested: { email: 'a@b.c' },
    list: [1, 2, 3],
    nan: Number.NaN,
    inf: Infinity,
    nothing: null,
  });
  assert.deepEqual(Object.keys(props).sort(), ['ok', 'score', 'subject']);
  assert.equal(props.subject.length, MAX_PROP_LEN);
  assert.equal(props.ok, true);
  assert.equal(props.score, 7);
});

test('cleanProps يحدّ عدد الخصائص', () => {
  const source = {};
  for (let i = 0; i < 40; i += 1) source[`k${i}`] = i;
  assert.equal(Object.keys(cleanProps(source)).length, MAX_PROPS);
});

test('cleanProps يتجاهل ما ليس كائناً', () => {
  for (const value of [null, undefined, 'text', 12, [1, 2]]) {
    assert.deepEqual(cleanProps(value), {});
  }
});

test('cleanEvents يقصّ العدد ويُسقط الأحداث بلا اسم', () => {
  const numbered = MAX_EVENTS - 2;
  const events = Array.from({ length: numbered }, (_, i) => ({ n: `e${i}`, p: { i }, t: i }));
  events.push({ n: '', p: {} }, { n: 'ok-without-time' }, null, 'junk');

  const cleaned = cleanEvents(events, 1234);

  assert.equal(cleaned.length, numbered + 1, 'بلا اسم يُسقط، والباقي بعد الحد يُقصّ');
  assert.equal(cleaned[0].n, 'e0');
  assert.equal(cleaned[cleaned.length - 1].n, 'ok-without-time');
  assert.equal(cleaned[cleaned.length - 1].t, 1234);
});

test('cleanAnalyticsRow يبني صفاً ثابت الشكل مهما كان المدخل', () => {
  const row = cleanAnalyticsRow({
    sid: 's'.repeat(100),
    path: '/learn',
    vitals: { lcp: 1200, cls: 0.02, inp: null },
    events: [{ n: 'session_start', p: { size: 8, kind: 'normal', subject: 'x'.repeat(200) } }],
    meta: { conn: '4g', dpr: 2, vw: 390, vh: 844, lang: 'ar', evil: { deep: true } },
    extra: 'ignored',
  });
  assert.equal(Object.keys(row).sort().join(','), 'events,meta,path,session_id,vitals');
  assert.equal(row.session_id.length, 64);
  assert.equal(row.path, '/learn');
  assert.equal(row.vitals.lcp, 1200);
  assert.equal(row.vitals.cls, 0.02);
  assert.equal('inp' in row.vitals, false, 'null لا يُخزَّن');
  assert.equal(row.events[0].p.subject.length, MAX_PROP_LEN);
  assert.equal(row.meta.evil, undefined);
  assert.equal(row.extra, undefined);
});

test('cleanAnalyticsRow لا ينهار على جسم غير صالح', () => {
  for (const value of [null, undefined, [], 'text', 42]) {
    const row = cleanAnalyticsRow(value);
    assert.equal(row.session_id, '');
    assert.deepEqual(row.events, []);
    assert.deepEqual(row.vitals, {});
    assert.deepEqual(row.meta, {});
  }
});

test('المستقبل يستخدم المُنقّي المشترك بدل نسخته الخاصة', () => {
  const endpoint = read('functions/api/analytics.js');
  assert.match(endpoint, /from '\.\.\/\.\.\/server\/analyticsPayload\.js'/);
  assert.match(endpoint, /cleanAnalyticsRow\(body\)/);
  assert.equal(/const MAX_EVENTS = 50/.test(endpoint), false, 'لا نسخة محلية من الحدود');
});
