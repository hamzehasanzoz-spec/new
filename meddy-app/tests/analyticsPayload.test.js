import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  cleanProps, cleanEvents, cleanAnalyticsRow, cleanEventTime,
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
  assert.equal(row.session_id, '', 'معرّف أطول من 64 أو بمحارف غير مسموحة يُرفض');
  assert.equal(row.path, '/learn');
  assert.equal(row.vitals.lcp, 1200);
  assert.equal(row.vitals.cls, 0.02);
  assert.equal('inp' in row.vitals, false, 'null لا يُخزَّن');
  assert.equal(row.events[0].p.subject.length, MAX_PROP_LEN);
  assert.equal(row.meta.evil, undefined);
  assert.equal(row.extra, undefined);
});

test('cleanSessionId و cleanPath يقبلان الصالح فقط', () => {
  const validSid = 'Ab12Cd34Ef56';
  assert.equal(cleanAnalyticsRow({ sid: validSid }).session_id, validSid);
  for (const bad of ['', 'short', 'has space here', 'x'.repeat(65), 'a/b/c/d/e', '<script>', 12345678]) {
    assert.equal(cleanAnalyticsRow({ sid: bad }).session_id, '', `sid غير صالح: ${bad}`);
  }
  assert.equal(cleanAnalyticsRow({ path: '/learn/step-1' }).path, '/learn/step-1');
  for (const bad of ['https://evil.test/x', '//evil.test', '/learn?x=1', '/learn#x', 'javascript:alert(1)', '']) {
    assert.equal(cleanAnalyticsRow({ path: bad }).path, '', `path غير صالح: ${bad}`);
  }
});

test('cleanEventTime يثق بوقت العميل ضمن نافذة ±5 دقائق فقط', () => {
  const now = 1_700_000_000_000;
  assert.equal(cleanEventTime(now - 60_000, now), now - 60_000);
  assert.equal(cleanEventTime(now + 300_000, now), now + 300_000);
  assert.equal(cleanEventTime(1, now), now, 'وقت قديم جداً يُستبدل بوقت الخادم');
  assert.equal(cleanEventTime(now + 300_001, now), now, 'وقت مستقبلي بعيد يُستبدل بوقت الخادم');
  assert.equal(cleanEventTime('123', now), now);
  assert.equal(cleanEventTime(Number.NaN, now), now);
});

test('cleanEvents يرفض أسماء الأحداث غير الصالحة ويقصّها', () => {
  const now = 1_700_000_000_000;
  const cleaned = cleanEvents([
    { n: 'session_start', t: now },
    { n: '<script>alert(1)</script>', t: now },
    { n: 'has spaces and stuff' },
    { n: 'x'.repeat(60) },
  ], now);
  assert.deepEqual(cleaned.map((e) => e.n), ['session_start', 'x'.repeat(40)]);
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
