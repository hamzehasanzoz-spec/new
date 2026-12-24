import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';
import {
  FUNNEL_PERIODS, TTFQ_TARGET_SECONDS, D1_TARGET_PCT, D7_TARGET_PCT,
  FUNNEL_STAGES, normalizeSessions, median, formatPct, summarizeFunnel,
} from '../src/features/admin/funnel.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

const T0 = Date.UTC(2026, 2, 20, 9, 0, 0);
const at = (offsetSeconds, name, props = {}) => ({ n: name, p: props, t: T0 + offsetSeconds * 1000 });
const iso = (ms) => new Date(ms).toISOString();

function sampleRows() {
  return [
    {
      id: 1,
      session_id: 's1',
      created_at: iso(T0),
      events: [
        at(0, 'landing_view'),
        at(20, 'guest_trial_start'),
        at(40, 'auth_signup', { confirmed_now: true }),
        at(60, 'session_start', { kind: 'normal' }),
        at(180, 'session_complete', { passed: true, score: 80 }),
        at(180, 'streak', { current: 1 }),
        at(200, 'hearts_purchase', { ok: true }),
        at(210, 'hearts_purchase', { ok: false }),
      ],
    },
    {
      id: 2,
      session_id: 's2',
      created_at: iso(T0),
      events: [
        at(0, 'landing_view'),
        at(120, 'session_start', { kind: 'daily' }),
        at(200, 'session_complete', { passed: false, score: 40 }),
        at(200, 'streak', { current: 1 }),
      ],
    },
    {
      id: 3,
      session_id: 's3',
      created_at: iso(T0),
      events: [
        at(0, 'landing_view'),
        at(5, 'waitlist_join', { year: '5' }),
      ],
    },
    {
      id: 4,
      session_id: 's4',
      created_at: iso(T0),
      events: [
        at(0, 'auth_login'),
        at(30, 'session_start', { kind: 'review' }),
        at(90, 'session_complete', { passed: true, score: 95 }),
        at(95, 'exam_complete'),
        at(90, 'streak', { current: 7 }),
      ],
    },
    // s5 موزّعة على صفّين (جلستان مختلفتان في التدفق) — يجب دمجهما بمعرّف الجلسة.
    {
      id: 5,
      session_id: 's5',
      created_at: iso(T0),
      events: [
        at(0, 'landing_view'),
        at(10, 'auth_signup', { confirmed_now: true }),
        at(60, 'session_start', { kind: 'normal' }),
      ],
    },
    {
      id: 6,
      session_id: 's5',
      created_at: iso(T0 + 120000),
      events: [
        at(120, 'session_complete', { passed: true, score: 70 }),
        at(120, 'streak', { current: 2 }),
        at(130, 'review_start'),
        at(140, 'exam_start'),
        at(150, 'hearts_purchase', { ok: true }),
      ],
    },
    // صفوف بلا أحداث صالحة تُتجاهل.
    { id: 7, session_id: 'empty', created_at: iso(T0), events: [] },
    { id: 8, session_id: 'blank', created_at: iso(T0), events: [{ n: '', t: T0 }] },
  ];
}

test('ثوابت القمع وأهدافه معرّفة بوضوح', () => {
  assert.deepEqual(FUNNEL_PERIODS, [7, 30, 90]);
  assert.equal(TTFQ_TARGET_SECONDS, 90);
  assert.equal(D1_TARGET_PCT, 40);
  assert.equal(D7_TARGET_PCT, 20);
  assert.deepEqual(FUNNEL_STAGES.map((s) => s.id), ['visit', 'signup', 'first_session', 'first_success']);
});

test('normalizeSessions يدمج الصفوف حسب session_id ويرتّب الأحداث ويتجاهل غير الصالح', () => {
  const sessions = normalizeSessions(sampleRows());
  assert.equal(sessions.length, 5, 'خمس جلسات صالحة فقط');
  const s5 = sessions.find((s) => s.id === 's5');
  assert.equal(s5.events.length, 8, 'أحداث الصفّين مدموجة في جلسة واحدة');
  assert.equal(s5.events[0].n, 'landing_view');
  assert.equal(s5.events[s5.events.length - 1].n, 'hearts_purchase');
  for (let i = 1; i < s5.events.length; i += 1) {
    assert.ok(s5.events[i].t >= s5.events[i - 1].t, 'الأحداث مرتّبة زمنياً');
  }
  assert.deepEqual(normalizeSessions(null), []);
  // صف بلا session_id يصبح جلسة مستقلة بمفتاح من id.
  const fallback = normalizeSessions([{ id: 99, session_id: '', events: [{ n: 'landing_view', t: T0 }] }]);
  assert.equal(fallback.length, 1);
  assert.equal(fallback[0].id, 'row:99');
  // حدث بلا t يأخذ وقت الصف من created_at.
  const timed = normalizeSessions([{ id: 1, session_id: 'x', created_at: iso(T0), events: [{ n: 'landing_view' }] }]);
  assert.equal(timed[0].events[0].t, T0);
});

test('median وformatPct يتعاملان مع الفردي والزوجي والفراغ', () => {
  assert.equal(median([]), null);
  assert.equal(median([5]), 5);
  assert.equal(median([10, 1, 5]), 5);
  assert.equal(median([1, 2, 3, 4]), 2.5);
  assert.equal(formatPct(null), '—');
  assert.equal(formatPct(Number.NaN), '—');
  assert.equal(formatPct(50), '50%');
  assert.equal(formatPct(33.333), '33.3%');
  assert.equal(formatPct(66.666), '66.7%');
});

test('summarizeFunnel يحسب المراحل المتداخلة والتحويلات وزمن أول سؤال ومؤشرات العودة والإشارات', () => {
  const summary = summarizeFunnel(sampleRows());

  assert.equal(summary.totals.sessions, 5);
  assert.equal(summary.totals.events, 27);
  assert.equal(summary.totals.landing, 4);

  const counts = Object.fromEntries(summary.stages.map((s) => [s.id, s.count]));
  assert.deepEqual(counts, { visit: 4, signup: 2, first_session: 2, first_success: 2 });

  const [visit, signup, firstSession, firstSuccess] = summary.stages;
  assert.equal(visit.ofPrev, null);
  assert.equal(visit.ofVisit, 100);
  assert.equal(signup.ofPrev, 50);
  assert.equal(signup.ofVisit, 50);
  assert.equal(firstSession.ofPrev, 100, 'كل من سجّل بدأ جلسة');
  assert.equal(firstSession.ofVisit, 50);
  assert.equal(firstSuccess.ofPrev, 100);
  assert.equal(firstSuccess.ofVisit, 50);

  assert.equal(summary.goals.ttfq.value, 60, 'وسيط [20, 120, 60] ثانية');
  assert.equal(summary.goals.ttfq.samples, 3);
  assert.equal(summary.goals.ttfq.met, true);

  assert.equal(summary.goals.d1.sessions, 4);
  assert.equal(summary.goals.d1.count, 2);
  assert.equal(summary.goals.d1.value, 50);
  assert.equal(summary.goals.d1.met, true);

  assert.equal(summary.goals.d7.count, 1);
  assert.equal(summary.goals.d7.value, 25);
  assert.equal(summary.goals.d7.met, true);

  const signals = Object.fromEntries(summary.signals.map((s) => [s.id, s.value]));
  assert.deepEqual(signals, { guest_trial: 1, waitlist: 1, login: 1, exam: 2, review: 1, hearts: 2 });
  for (const signal of summary.signals) {
    assert.ok(signal.label && signal.unit, 'لكل إشارة تسمية ووحدة');
  }
});

test('summarizeFunnel بلا بيانات يعيد أصفاراً و«بلا بيانات» بدل أرقام مضللة', () => {
  const summary = summarizeFunnel([]);
  assert.equal(summary.totals.sessions, 0);
  assert.equal(summary.totals.events, 0);
  assert.ok(summary.stages.every((s) => s.count === 0 && s.ofVisit === null && s.ofPrev === null));
  assert.equal(summary.goals.ttfq.value, null);
  assert.equal(summary.goals.ttfq.met, null);
  assert.equal(summary.goals.d1.value, null);
  assert.equal(summary.goals.d1.met, null);
  assert.equal(summary.goals.d7.value, null);
  assert.equal(summary.goals.d7.met, null);
  assert.ok(summary.signals.every((s) => s.value === 0));
  assert.deepEqual(summarizeFunnel(null).totals, { sessions: 0, events: 0, landing: 0 });
});

test('حدود الأهداف صارمة: TTFQ = 90 ثانية لا يحقق الهدف والعودة تحت الهدف لا تحققه', () => {
  const rows = [
    {
      id: 1,
      session_id: 'a',
      events: [
        at(0, 'landing_view'),
        at(90, 'session_start', {}),
        at(120, 'session_complete', { passed: true }),
        at(120, 'streak', { current: 1 }),
      ],
    },
    {
      id: 2,
      session_id: 'b',
      events: [
        at(0, 'landing_view'),
        at(60, 'session_start', {}),
        at(80, 'session_complete', { passed: true }),
        at(80, 'streak', { current: 1 }),
      ],
    },
    {
      id: 3,
      session_id: 'c',
      events: [
        at(0, 'landing_view'),
        at(30, 'session_start', {}),
        at(80, 'session_complete', { passed: true }),
        at(80, 'streak', { current: 1 }),
      ],
    },
  ];
  const summary = summarizeFunnel(rows);
  assert.equal(summary.goals.ttfq.value, 60);
  assert.equal(summary.goals.ttfq.met, true);
  assert.equal(summary.goals.d1.value, 0);
  assert.equal(summary.goals.d1.met, false, '0% أقل من 40%');
  assert.equal(summary.goals.d7.value, 0);
  assert.equal(summary.goals.d7.met, false, '0% أقل من 20%');

  const boundary = summarizeFunnel([{
    id: 4,
    session_id: 'z',
    events: [at(0, 'landing_view'), at(90, 'session_start', {})],
  }]);
  assert.equal(boundary.goals.ttfq.value, 90);
  assert.equal(boundary.goals.ttfq.met, false, 'الهدف أقل من 90 ثانية وليس 90 أو أقل');
});

test('وحدات القمع نقية بلا React أو شبكة', () => {
  const src = read('src/features/admin/funnel.js');
  assert.equal(/from ['"]react['"]/.test(src), false);
  assert.equal(/supabase/.test(src), false);
  assert.equal(/fetch\(/.test(src), false);
  assert.match(src, /export function summarizeFunnel/);
});

test('لوحة الإدارة تعرض تبويب القمع ضمن مجموعة tablist القائمة', () => {
  const dash = read('src/components/AdminDashboard.jsx');
  assert.match(dash, /import AdminFunnel from '\.\.\/features\/admin\/AdminFunnel'/);
  assert.match(dash, /\{ id: 'funnel', label: 'القمع', icon: Filter \}/);
  assert.match(dash, /activeTab === 'funnel' && <AdminFunnel \/>/);
});

test('لوحة القمع توضح الفترة والتحميل والخطأ والفراغ والمنهجية بوصولية كاملة', () => {
  const src = read('src/features/admin/AdminFunnel.jsx');
  assert.match(src, /role="group"/);
  assert.match(src, /aria-label="فترة القياس"/);
  assert.match(src, /aria-pressed=\{active\}/);
  assert.match(src, /loading && !funnel\.loaded/);
  assert.match(src, /label="جارٍ تحميل قمع المنتج\.\.\."/);
  assert.match(src, /role="alert"/);
  assert.match(src, /إعادة المحاولة/);
  assert.match(src, /aria-live="polite"/);
  assert.match(src, /لا توجد أحداث قياس في هذه الفترة بعد\./);
  assert.match(src, /المنهجية:/);
  assert.match(src, /sessionStorage/);
  assert.equal(src.includes('err.message'), false, 'لا نص خطأ خام');
  assert.equal(/<h3\b/.test(src), false, 'لا قفز في ترتيب العناوين');
  for (const label of ['زيارة', 'تسجيل', 'أول جلسة', 'أول نجاح']) {
    assert.ok(src.includes(label) || read('src/features/admin/funnel.js').includes(label), `مرحلة ${label}`);
  }
});

test('جلب القمع يقرأ analytics_events فقط بفترة محددة وصفحات وبلا مفاتيح خدمة', () => {
  const src = read('src/features/admin/useFunnelData.js');
  assert.match(src, /from\('analytics_events'\)/);
  assert.match(src, /select\('id, session_id, events, created_at'\)/);
  assert.match(src, /\.gte\('created_at', since\)/);
  assert.match(src, /\.range\(from, to\)/);
  assert.match(src, /FUNNEL_PAGE_SIZE = 1000/);
  assert.match(src, /FUNNEL_MAX_ROWS = 5000/);
  assert.match(src, /friendlyAction\('تحميل قمع المنتج', err\)/);
  assert.match(src, /setLoaded\(true\)/);
  assert.match(src, /return \(\) => \{ cancelled = true; \}/);
  assert.equal(/service_role|SERVICE_ROLE|Buffer|process\.env/.test(src), false, 'لا مفاتيح خدمة ولا واجهات Node في العميل');
});

test('سياسة القراءة الإدارية لـ analytics_events للقراءة فقط وللمدير الموثّق وحده', () => {
  const sql = read('supabase-funnel.sql');
  assert.match(sql, /alter table public\.analytics_events enable row level security/);
  assert.match(sql, /create policy analytics_events_admin_select on public\.analytics_events/);
  assert.match(sql, /for select/);
  assert.match(sql, /to authenticated/);
  assert.match(sql, /p\.id = auth\.uid\(\) and p\.role = 'admin'/);
  assert.equal(/for (insert|update|delete|all)/i.test(sql), false, 'لا تمنح السياسة أي كتابة');
  assert.equal(/to anon/i.test(sql), false, 'لا وصول للمجهول');
});
