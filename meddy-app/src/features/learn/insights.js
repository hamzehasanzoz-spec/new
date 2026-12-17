// insights.js — دوال نقية لرؤى التعلّم ومركز الامتحان.
//
// كل شيء هنا يُحسب من بيانات محلية موجودة أصلاً:
//   • سجل المحاولات (`attempts`) والجلسات المكتملة (`completed`).
//   • بطاقات المراجعة المتباعدة (`srs cards`).
//   • سجل محاكاة الامتحان (`examHistory`).
// لا نضيف أي تخزين جديد هنا، كي تبقى الرؤى قابلة للاختبار وبلا آثار جانبية.
import { dayKey } from '../../lib/dateKey.js';

const DAY_MS = 86400000;

/** بداية اليوم المحلي بالمللي ثانية. */
export function startOfLocalDay(ms) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** يضيف أياماً إلى طابع زمني مع احترام التوقيت المحلي والتحويل الصيفي. */
export function addLocalDays(ms, days) {
  const d = new Date(ms);
  d.setDate(d.getDate() + Number(days || 0));
  return d.getTime();
}

function toTime(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value) {
    const t = new Date(value).getTime();
    return Number.isFinite(t) ? t : null;
  }
  return null;
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function isAttempt(row) {
  return row && typeof row === 'object';
}

/** معرف المادة من معرف الجلسة (`subjectId#sessionIndex`). */
function sessionSubjectId(sessionId) {
  return String(sessionId || '').split('#')[0];
}

/* ── خريطة النشاط (آخر 12 أسبوعاً) ─────────────────────────────────────────── */
/**
 * يبني خريطة حرارية يومية للنشاط، تبدأ من الاثنين (تقاليد التطبيق) وتنتهي
 * بالأحد القادم كي تبقى الأعمدة أسابيع كاملة. المستقبل يظهر فارغاً.
 *
 * @returns {{
 *   cells: Array<{key:string,date:number,weekday:number,count:number,accuracy:number|null,level:0|1|2|3|4,future:boolean}>,
 *   weeks:number,total:number,activeDays:number,maxCount:number,startKey:string,endKey:string
 * }}
 */
export function buildActivityHeatmap(attempts = [], { now = Date.now(), weeks = 12 } = {}) {
  const safeWeeks = Math.max(1, Math.min(52, Math.round(Number(weeks) || 12)));
  const today = startOfLocalDay(now);
  const mondayOffset = (new Date(today).getDay() + 6) % 7; // الاثنين = 0
  const currentMonday = addLocalDays(today, -mondayOffset);
  const firstMonday = addLocalDays(currentMonday, -(safeWeeks - 1) * 7);
  const lastSunday = addLocalDays(currentMonday, 6);

  const buckets = new Map();
  for (const row of toArray(attempts)) {
    if (!isAttempt(row)) continue;
    const at = toTime(row.at);
    if (at === null) continue;
    const key = dayKey(at);
    const cur = buckets.get(key) || { count: 0, scoreSum: 0, scored: 0 };
    cur.count += 1;
    if (typeof row.score === 'number' && Number.isFinite(row.score)) {
      cur.scoreSum += row.score;
      cur.scored += 1;
    }
    buckets.set(key, cur);
  }

  const cells = [];
  let total = 0;
  let activeDays = 0;
  let maxCount = 0;
  for (let i = 0; i < safeWeeks * 7; i += 1) {
    const date = addLocalDays(firstMonday, i);
    const key = dayKey(date);
    const bucket = buckets.get(key);
    const count = bucket?.count || 0;
    total += count;
    if (count > 0) activeDays += 1;
    if (count > maxCount) maxCount = count;
    const level = count === 0 ? 0 : count >= 7 ? 4 : count >= 4 ? 3 : count >= 2 ? 2 : 1;
    cells.push({
      key,
      date,
      weekday: i % 7,
      count,
      accuracy: bucket?.scored ? Math.round(bucket.scoreSum / bucket.scored) : null,
      level,
      future: date > today,
    });
  }

  return {
    cells,
    weeks: safeWeeks,
    total,
    activeDays,
    maxCount,
    startKey: cells[0]?.key || '',
    endKey: dayKey(lastSunday),
  };
}

/* ── اتجاه الأداء الأسبوعي ─────────────────────────────────────────────────── */
/**
 * اتجاه آخر N أسابيع: عدد الجلسات، متوسط الدقة، وXP المكتسبة من أول نجاح.
 * الأسابيع تبدأ الاثنين وتنتهي الأحد (الأسبوع الحالي غير مكتمل).
 */
export function buildWeeklyTrend({
  attempts = [],
  completed = {},
  challenges = {},
} = {}, { now = Date.now(), weeks = 8 } = {}) {
  const safeWeeks = Math.max(1, Math.min(26, Math.round(Number(weeks) || 8)));
  const today = startOfLocalDay(now);
  const mondayOffset = (new Date(today).getDay() + 6) % 7;
  const currentMonday = addLocalDays(today, -mondayOffset);
  const firstMonday = addLocalDays(currentMonday, -(safeWeeks - 1) * 7);

  const rows = Array.from({ length: safeWeeks }, (_, i) => {
    const start = addLocalDays(firstMonday, i * 7);
    return {
      key: dayKey(start),
      start,
      sessions: 0,
      scored: 0,
      scoreSum: 0,
      xp: 0,
      accuracy: null,
    };
  });

  const weekIndexFor = (t) => {
    const day = startOfLocalDay(t);
    for (let i = rows.length - 1; i >= 0; i -= 1) {
      if (day >= rows[i].start && day < addLocalDays(rows[i].start, 7)) return i;
    }
    return -1;
  };

  for (const row of toArray(attempts)) {
    if (!isAttempt(row)) continue;
    const at = toTime(row.at);
    if (at === null) continue;
    const idx = weekIndexFor(at);
    if (idx < 0) continue;
    rows[idx].sessions += 1;
    if (typeof row.score === 'number' && Number.isFinite(row.score)) {
      rows[idx].scoreSum += row.score;
      rows[idx].scored += 1;
    }
  }

  const addXp = (entry) => {
    if (!entry || typeof entry !== 'object') return;
    const at = toTime(entry.at);
    if (at === null) return;
    const idx = weekIndexFor(at);
    if (idx < 0) return;
    const xp = Number(entry.xp);
    if (Number.isFinite(xp) && xp > 0) rows[idx].xp += xp;
  };
  Object.values(completed && typeof completed === 'object' ? completed : {}).forEach(addXp);
  Object.values(challenges && typeof challenges === 'object' ? challenges : {}).forEach(addXp);

  rows.forEach((row) => {
    row.accuracy = row.scored ? Math.round(row.scoreSum / row.scored) : null;
  });

  return rows;
}

/* ── طابور المراجعة والتوقّع ───────────────────────────────────────────────── */
/**
 * ملخّص بطاقات المراجعة: المستحق الآن، المتأخر، توزيع 7 أيام، والنضج.
 *
 * @returns {{
 *   days: Array<{key:string,date:number,due:number}>,
 *   dueNow:number,dueToday:number,overdue:number,total:number,nextDue:number|null,
 *   maturity:{fresh:number,learning:number,mature:number}
 * }}
 */
export function buildReviewQueue(cards = [], { now = Date.now(), days = 7 } = {}) {
  const safeDays = Math.max(1, Math.min(30, Math.round(Number(days) || 7)));
  const today = startOfLocalDay(now);
  const buckets = Array.from({ length: safeDays }, (_, i) => {
    const date = addLocalDays(today, i);
    return { key: dayKey(date), date, due: 0 };
  });

  let dueNow = 0;
  let dueToday = 0;
  let overdue = 0;
  let total = 0;
  let nextDue = null;
  const maturity = { fresh: 0, learning: 0, mature: 0 };

  for (const card of toArray(cards)) {
    if (!card || typeof card.due !== 'number' || !Number.isFinite(card.due)) continue;
    total += 1;
    const step = Math.max(0, Math.round(Number(card.step) || 0));
    if (step >= 4) maturity.mature += 1;
    else if (step >= 1) maturity.learning += 1;
    else maturity.fresh += 1;

    if (card.due <= now) dueNow += 1;
    if (card.due < today) overdue += 1;
    if (card.due < addLocalDays(today, 1)) dueToday += 1;

    for (let i = 0; i < buckets.length; i += 1) {
      if (card.due >= buckets[i].date && card.due < addLocalDays(buckets[i].date, 1)) {
        buckets[i].due += 1;
        break;
      }
    }

    if (card.due > now && (nextDue === null || card.due < nextDue)) nextDue = card.due;
  }

  return { days: buckets, dueNow, dueToday, overdue, total, nextDue, maturity };
}

/* ── أداء المواد ───────────────────────────────────────────────────────────── */
/**
 * أداء كل مادة من سجل المحاولات: عدد الجلسات، متوسط الدقة، آخر نشاط،
 * وهل يتحسّن الأداء (آخر 3 محاولات مقابل ما قبلها). مرتّب من الأضعف.
 */
export function buildSubjectPerformance(attempts = []) {
  const groups = new Map();
  for (const row of toArray(attempts)) {
    if (!isAttempt(row)) continue;
    if (typeof row.score !== 'number' || !Number.isFinite(row.score)) continue;
    const subjectId = sessionSubjectId(row.sessionId);
    if (!subjectId || ['daily', 'retry', 'review'].includes(subjectId)) continue;
    const at = toTime(row.at);
    if (at === null) continue;
    const list = groups.get(subjectId) || [];
    list.push({ score: row.score, at });
    groups.set(subjectId, list);
  }

  const result = [];
  for (const [subjectId, rows] of groups.entries()) {
    rows.sort((a, b) => a.at - b.at);
    const count = rows.length;
    const accuracy = Math.round(rows.reduce((sum, r) => sum + r.score, 0) / count);
    const recent = rows.slice(-3);
    const previous = rows.slice(-6, -3);
    const recentAvg = recent.length
      ? Math.round(recent.reduce((sum, r) => sum + r.score, 0) / recent.length)
      : null;
    const previousAvg = previous.length
      ? Math.round(previous.reduce((sum, r) => sum + r.score, 0) / previous.length)
      : null;
    const delta = recentAvg !== null && previousAvg !== null
      ? recentAvg - previousAvg
      : (count >= 3 ? recentAvg - accuracy : null);
    const lastAt = rows[count - 1].at;
    result.push({
      subjectId,
      count,
      accuracy,
      lastAt,
      lastDay: dayKey(lastAt),
      trend: delta === null ? 0 : delta,
      improving: delta !== null && delta > 0,
      weak: accuracy < 60,
    });
  }

  return result.sort((a, b) => a.accuracy - b.accuracy || b.count - a.count);
}

/* ── جاهزية الامتحان ───────────────────────────────────────────────────────── */
function average(values = []) {
  const nums = values.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!nums.length) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

/**
 * يقدّر الجاهزية للامتحان من ثلاثة مكوّنات متاحة:
 *   • دقة المحاولات في آخر 30 يوماً (55%).
 *   • متوسط آخر ثلاث محاكاة امتحان خلال 90 يوماً (30%).
 *   • صحة المراجعة: نسبة البطاقات غير المتأخرة (15%).
 * الأوزان تُعاد معايرتها عند غياب مكوّن، فلا تُعاقب الطالب على بيانات لم يجمعها.
 */
export function examReadiness({
  attempts = [],
  cards = [],
  exams = [],
  now = Date.now(),
} = {}) {
  const cutoff = now - 30 * DAY_MS;
  const scored = toArray(attempts).filter((row) => {
    if (!isAttempt(row) || typeof row.score !== 'number' || !Number.isFinite(row.score)) return false;
    const at = toTime(row.at);
    if (at === null || at < cutoff) return false;
    const subject = sessionSubjectId(row.sessionId);
    return !!subject && !['daily', 'retry', 'review'].includes(subject);
  });
  const accuracy = average(scored.map((row) => row.score));

  const recentExams = toArray(exams)
    .filter((exam) => {
      const at = toTime(exam?.at);
      return at !== null && at >= now - 90 * DAY_MS && typeof exam.percentage === 'number';
    })
    .sort((a, b) => toTime(a.at) - toTime(b.at))
    .slice(-3);
  const examScore = average(recentExams.map((exam) => exam.percentage));

  const queue = buildReviewQueue(cards, { now, days: 7 });
  const reviewHealth = queue.total
    ? Math.round(((queue.total - queue.overdue) / queue.total) * 100)
    : null;

  const parts = [];
  if (accuracy !== null) parts.push({ weight: 0.55, value: accuracy });
  if (examScore !== null) parts.push({ weight: 0.30, value: examScore });
  if (reviewHealth !== null) parts.push({ weight: 0.15, value: reviewHealth });

  const weightSum = parts.reduce((sum, part) => sum + part.weight, 0);
  const score = weightSum
    ? Math.round(parts.reduce((sum, part) => sum + part.value * part.weight, 0) / weightSum)
    : 0;

  const label = !parts.length
    ? 'ابدأ أول جلسة'
    : score >= 80
      ? 'جاهز للامتحان'
      : score >= 60
        ? 'قريب من الجاهزية'
        : 'يحتاج مراجعة';
  const tone = !parts.length || score < 60 ? 'danger' : score < 80 ? 'warn' : 'success';

  const reasons = [];
  if (accuracy !== null) reasons.push(`دقة آخر 30 يوماً ${accuracy}%`);
  if (examScore !== null) reasons.push(`آخر محاكاة ${examScore}%`);
  if (queue.overdue > 0) reasons.push(`${queue.overdue} بطاقة متأخرة`);
  else if (queue.total > 0) reasons.push('لا بطاقات متأخرة');

  return {
    score,
    label,
    tone,
    hasData: parts.length > 0,
    accuracy,
    examScore,
    reviewHealth,
    sessions: scored.length,
    exams: recentExams.length,
    queue,
    reasons,
  };
}
