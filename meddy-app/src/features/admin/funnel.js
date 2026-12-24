// funnel.js — حساب قمع المنتج ومؤشراته من صفوف analytics_events المجهولة.
// وحدات نقية بلا React أو شبكة كي تُختبر مباشرة وتُقرأ بسهولة.
//
// ملاحظة قياس: الأحداث مجهولة تماماً (بلا معرّفات شخصية ولا كوكيز دائمة)،
// وتُجمع حسب معرّف جلسة المتصفح (sessionStorage). لذلك:
// - مراحل القمع الأربع تُحسب لجلسات المتصفح التي بدأت من صفحة الترحيب وتتدرّج حتى النجاح.
// - مؤشرا العودة تقديريان من قيمة السلسلة (streak.current) بعد إتمام الجلسات.

export const FUNNEL_PERIODS = [7, 30, 90];
export const TTFQ_TARGET_SECONDS = 90;
export const D1_TARGET_PCT = 40;
export const D7_TARGET_PCT = 20;

export const FUNNEL_STAGES = [
  { id: 'visit', label: 'زيارة', hint: 'فتح صفحة الترحيب' },
  { id: 'signup', label: 'تسجيل', hint: 'إنشاء حساب جديد' },
  { id: 'first_session', label: 'أول جلسة', hint: 'بدء أول جلسة دراسة' },
  { id: 'first_success', label: 'أول نجاح', hint: 'اجتياز جلسة' },
];

const FIRST_QUESTION_EVENTS = ['guest_trial_start', 'session_start', 'exam_start'];

function eventTime(event, fallback) {
  return Number.isFinite(event?.t) ? event.t : fallback;
}

function rowFallbackTime(row) {
  const parsed = Date.parse(row?.created_at);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * يدمج صفوف analytics_events في جلسات متصفح فريدة مرتّبة الأحداث زمنياً.
 * الصفوف بلا session_id تُعامل كجلسات مستقلة (لكل صف مفتاح خاص).
 */
export function normalizeSessions(rows) {
  if (!Array.isArray(rows)) return [];
  const sessions = new Map();
  rows.forEach((row, index) => {
    if (!row || typeof row !== 'object') return;
    const sid = typeof row.session_id === 'string' ? row.session_id.trim() : '';
    const key = sid || `row:${row.id ?? index}`;
    let session = sessions.get(key);
    if (!session) {
      session = { id: key, events: [] };
      sessions.set(key, session);
    }
    const fallback = rowFallbackTime(row);
    const incoming = Array.isArray(row.events) ? row.events : [];
    for (const event of incoming) {
      if (!event || typeof event !== 'object') continue;
      const name = typeof event.n === 'string' ? event.n.trim().slice(0, 40) : '';
      if (!name) continue;
      session.events.push({
        n: name,
        p: event.p && typeof event.p === 'object' && !Array.isArray(event.p) ? event.p : {},
        t: eventTime(event, fallback),
      });
    }
  });
  return [...sessions.values()]
    .filter((session) => session.events.length > 0)
    .map((session) => ({
      ...session,
      events: session.events.sort((a, b) => a.t - b.t),
    }));
}

function hasEvent(session, name, predicate) {
  return session.events.some((e) => e.n === name && (!predicate || predicate(e)));
}

function earliest(session, names) {
  let best = null;
  for (const event of session.events) {
    if (!names.includes(event.n) || !Number.isFinite(event.t)) continue;
    if (best === null || event.t < best) best = event.t;
  }
  return best;
}

function maxNumberProp(session, eventName, prop) {
  let best = 0;
  for (const event of session.events) {
    if (event.n !== eventName) continue;
    const value = Number(event.p?.[prop]);
    if (Number.isFinite(value) && value > best) best = value;
  }
  return best;
}

function stageMet(stageId, session) {
  switch (stageId) {
    case 'visit':
      return hasEvent(session, 'landing_view');
    case 'signup':
      return hasEvent(session, 'auth_signup');
    case 'first_session':
      return hasEvent(session, 'session_start');
    case 'first_success':
      return hasEvent(session, 'session_complete', (e) => e.p?.passed === true);
    default:
      return false;
  }
}

/** وسيط مجموعة أرقام (أو null إن كانت فارغة). */
export function median(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** تنسيق نسبة مئوية بمنزلة عشرية واحدة كحد أقصى، و«—» عند غياب البيانات. */
export function formatPct(value) {
  if (value == null || !Number.isFinite(value)) return '—';
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
}

/**
 * يلخّص صفوف analytics_events في مراحل قمع ومؤشرات أهداف وإشارات مساندة.
 * المراحل متداخلة (كل مرحلة تتطلب اجتياز ما قبلها في الجلسة نفسها).
 */
export function summarizeFunnel(rows) {
  const sessions = normalizeSessions(rows);
  const counts = FUNNEL_STAGES.map(() => 0);

  for (const session of sessions) {
    let alive = true;
    FUNNEL_STAGES.forEach((stage, index) => {
      if (!alive) return;
      if (stageMet(stage.id, session)) counts[index] += 1;
      else alive = false;
    });
  }

  const visitCount = counts[0];
  const stages = FUNNEL_STAGES.map((stage, index) => {
    const count = counts[index];
    const prev = index === 0 ? null : counts[index - 1];
    return {
      ...stage,
      count,
      ofPrev: prev === null ? null : prev > 0 ? (count / prev) * 100 : null,
      ofVisit: visitCount > 0 ? (count / visitCount) * 100 : null,
    };
  });

  // زمن أول سؤال: من أول ظهور لصفحة الترحيب حتى أول حدث يفتح سؤالاً.
  const ttfqDeltas = [];
  for (const session of sessions) {
    const landing = earliest(session, ['landing_view']);
    if (landing === null) continue;
    const firstQuestion = earliest(session, FIRST_QUESTION_EVENTS);
    if (firstQuestion === null) continue;
    const delta = firstQuestion - landing;
    if (Number.isFinite(delta) && delta >= 0) ttfqDeltas.push(delta);
  }
  const medianMs = median(ttfqDeltas);
  const ttfqSeconds = medianMs === null ? null : Math.round(medianMs / 1000);

  // مؤشرا العودة: نسبة جلسات الدراسة التي بلغت فيها السلسلة 2 / 7.
  const studySessions = sessions.filter((session) => hasEvent(session, 'session_start'));
  let d1Count = 0;
  let d7Count = 0;
  for (const session of studySessions) {
    const streak = maxNumberProp(session, 'streak', 'current');
    if (streak >= 2) d1Count += 1;
    if (streak >= 7) d7Count += 1;
  }
  const studyCount = studySessions.length;
  const d1Value = studyCount > 0 ? (d1Count / studyCount) * 100 : null;
  const d7Value = studyCount > 0 ? (d7Count / studyCount) * 100 : null;

  const countSessions = (predicate) => sessions.filter(predicate).length;
  const countEvents = (predicate) => sessions.reduce(
    (total, session) => total + session.events.filter(predicate).length,
    0,
  );

  const signals = [
    {
      id: 'guest_trial',
      label: 'تجربة الضيف',
      value: countSessions((s) => hasEvent(s, 'guest_trial_start')),
      unit: 'جلسة',
    },
    {
      id: 'waitlist',
      label: 'قائمة الانتظار',
      value: countSessions((s) => hasEvent(s, 'waitlist_join')),
      unit: 'جلسة',
    },
    {
      id: 'login',
      label: 'تسجيل الدخول',
      value: countSessions((s) => hasEvent(s, 'auth_login')),
      unit: 'جلسة',
    },
    {
      id: 'exam',
      label: 'محاكاة الامتحان',
      value: countSessions((s) => hasEvent(s, 'exam_start') || hasEvent(s, 'exam_complete')),
      unit: 'جلسة',
    },
    {
      id: 'review',
      label: 'جلسات المراجعة',
      value: countSessions((s) => hasEvent(s, 'review_start') || hasEvent(s, 'review_complete')),
      unit: 'جلسة',
    },
    {
      id: 'hearts',
      label: 'شراء قلوب ناجح',
      value: countEvents((e) => e.n === 'hearts_purchase' && e.p?.ok === true),
      unit: 'عملية',
    },
  ];

  const totalEvents = sessions.reduce((total, session) => total + session.events.length, 0);

  return {
    totals: {
      sessions: sessions.length,
      events: totalEvents,
      landing: visitCount,
    },
    stages,
    goals: {
      ttfq: {
        value: ttfqSeconds,
        targetSeconds: TTFQ_TARGET_SECONDS,
        samples: ttfqDeltas.length,
        met: ttfqSeconds === null ? null : ttfqSeconds < TTFQ_TARGET_SECONDS,
      },
      d1: {
        value: d1Value,
        targetPct: D1_TARGET_PCT,
        sessions: studyCount,
        count: d1Count,
        met: d1Value === null ? null : d1Value >= D1_TARGET_PCT,
      },
      d7: {
        value: d7Value,
        targetPct: D7_TARGET_PCT,
        sessions: studyCount,
        count: d7Count,
        met: d7Value === null ? null : d7Value >= D7_TARGET_PCT,
      },
    },
    signals,
  };
}
