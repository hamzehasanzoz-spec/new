// srs.js — مراجعة متباعدة خفيفة (SM-2 مبسّط) فوق أسئلة الأخطاء.
// الفكرة: كل سؤال أخطأ فيه الطالب يدخل «بنك المراجعة» ويُعاد عرضه على فواصل متزايدة.
// كل إجابة صحيحة تُبعد السؤال، وكل خطأ يُعيده للبداية. لا يستهلك قلوباً.
import { dayKey } from '../../lib/dateKey.js';
import { createStorageWriter } from '../../lib/storageWrite.js';
import { toast } from '../../lib/toast.js';

const KEY = 'meddy_srs_v1';
const INTENT_KEY = 'meddy_review_intent';
const MAX_CARDS = 500;

const DAY = 86400000;
const MINUTE = 60000;

/**
 * فواصل المراجعة (step 0..6):
 * 10 دقائق → يوم → 3 أيام → أسبوع → 16 يوماً → 35 يوماً → 70 يوماً.
 * البدء بـ 10 دقائق يجعل «مراجعة اليوم» مفيدة فوراً بعد الخطأ.
 */
export const REVIEW_INTERVALS_MS = [
  10 * MINUTE,
  1 * DAY,
  3 * DAY,
  7 * DAY,
  16 * DAY,
  35 * DAY,
  70 * DAY,
];

export const MAX_STEP = REVIEW_INTERVALS_MS.length - 1;

let memory = null; // بديل في البيئات بلا localStorage (اختبارات)

const saveSrs = createStorageWriter({
  notify: (message) => toast.warning(message, 7000),
});

function defaultSrs() {
  return { version: 1, cards: {} };
}

function readSrs() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return memory ? JSON.parse(memory) : defaultSrs();
    const parsed = JSON.parse(raw);
    return { ...defaultSrs(), ...parsed, cards: parsed.cards || {} };
  } catch {
    try {
      return memory ? JSON.parse(memory) : defaultSrs();
    } catch {
      return defaultSrs();
    }
  }
}

function writeSrs(state) {
  let json;
  try {
    json = JSON.stringify(state);
  } catch {
    return;
  }
  memory = json;
  saveSrs(KEY, json);
  try {
    window.dispatchEvent(new CustomEvent('meddy-srs-change'));
  } catch {}
}

/** يحسب الخطوة القادمة والاستحقاق. دالة نقية قابلة للاختبار. */
export function nextSchedule({ step = 0, correct = false, now = Date.now() } = {}) {
  if (!correct) {
    return { step: 0, due: now + REVIEW_INTERVALS_MS[0] };
  }
  const nextStep = Math.min(MAX_STEP, Math.max(0, step) + 1);
  return { step: nextStep, due: now + REVIEW_INTERVALS_MS[nextStep] };
}

function isValidQuestion(q) {
  if (!q || !q.id || !q.prompt) return false;
  if (q.type === 'matching') return false;
  if (q.type === 'tf') return typeof q.answer === 'number' || typeof q.answer === 'boolean';
  return Array.isArray(q.options) && q.options.length >= 2
    && typeof q.answer === 'number' && q.answer >= 0 && q.answer < q.options.length;
}

function snapshot(q, subjectId) {
  return {
    id: q.id,
    type: q.type || 'mcq',
    prompt: q.prompt,
    options: Array.isArray(q.options) ? q.options : undefined,
    answer: q.answer,
    explanation: q.explanation || '',
    source: q.source || '',
    subjectId: q.subjectId || subjectId || '',
  };
}

function trim(state) {
  const ids = Object.keys(state.cards);
  if (ids.length <= MAX_CARDS) return;
  // نُبقي الأقرب استحقاقاً (الأكثر صلة بالمراجعة الحالية)
  ids
    .sort((a, b) => (state.cards[a].due || 0) - (state.cards[b].due || 0))
    .slice(MAX_CARDS)
    .forEach((id) => { delete state.cards[id]; });
}

/**
 * يسجّل إجابة على سؤال.
 * - الخطأ الأول يُدخل السؤال لبنك المراجعة.
 * - الإجابة الصحيحة على سؤال غير موجود لا تُنشئ بطاقة (لتفادي تضخّم البنك).
 * @returns {object|null} البطاقة المحدّثة أو null
 */
export function recordReview(question, correct, { subject, now = Date.now() } = {}) {
  if (!isValidQuestion(question)) return null;
  const state = readSrs();
  const id = question.id;
  const existing = state.cards[id];

  if (!existing && correct) return null;

  const base = existing || {
    ...snapshot(question, subject?.id),
    step: 0,
    due: now,
    lapses: 0,
    reviews: 0,
    createdAt: now,
  };

  // تحديث لقطة السؤال (قد يتغيّر الشرح/المصدر مع تحديث المحتوى)
  Object.assign(base, snapshot(question, base.subjectId || subject?.id));

  const sched = nextSchedule({ step: base.step || 0, correct, now });
  base.step = sched.step;
  base.due = sched.due;
  base.lastResult = correct ? 'correct' : 'wrong';
  base.at = now;
  base.reviews = (base.reviews || 0) + 1;
  if (!correct) base.lapses = (base.lapses || 0) + 1;

  state.cards[id] = base;
  trim(state);
  writeSrs(state);
  return base;
}

/** البطاقات المستحقة الآن، الأقرب استحقاقاً أولاً. */
export function getDueItems({ now = Date.now(), limit = 50 } = {}) {
  const state = readSrs();
  return Object.values(state.cards)
    .filter((c) => c && c.due <= now && isValidQuestion({ ...c, type: c.type }))
    .sort((a, b) => a.due - b.due)
    .slice(0, limit);
}

export function dueCount(now = Date.now()) {
  return getDueItems({ now, limit: 100000 }).length;
}

export function getNextDueAt() {
  const state = readSrs();
  const now = Date.now();
  const dues = Object.values(state.cards)
    .map((c) => c.due)
    .filter((d) => typeof d === 'number' && d > now);
  return dues.length ? Math.min(...dues) : null;
}

export function getReviewSummary(now = Date.now()) {
  const state = readSrs();
  const cards = Object.values(state.cards);
  const due = cards.filter((c) => c.due <= now).length;
  const future = cards
    .map((c) => c.due)
    .filter((d) => typeof d === 'number' && d > now);
  const nextDue = future.length ? Math.min(...future) : null;
  return { due, total: cards.length, nextDue };
}

function toQuestion(card) {
  return {
    id: card.id,
    type: card.type || 'mcq',
    prompt: card.prompt,
    options: card.options,
    answer: card.answer,
    explanation: card.explanation,
    source: card.source,
    subjectId: card.subjectId,
  };
}

/** يبني جلسة مراجعة من الأسئلة المستحقة، أو null إن لا شيء مستحق. */
export function buildReviewSession({ now = Date.now(), limit = 12 } = {}) {
  const items = getDueItems({ now, limit });
  if (!items.length) return null;
  return {
    id: `review#${dayKey(now)}`,
    index: 0,
    title: 'مراجعة اليوم',
    questions: items.map(toQuestion),
    partial: false,
    passScore: 60,
    review: true,
  };
}

export function removeReviewCard(id) {
  const state = readSrs();
  delete state.cards[id];
  writeSrs(state);
}

export function clearSrs() {
  writeSrs(defaultSrs());
}

export function getReviewCards() {
  return Object.values(readSrs().cards).sort((a, b) => a.due - b.due);
}

/**
 * دمج بطاقات قادمة من السحابة في المخزن المحلي.
 * القاعدة: الأحدث زمنياً (`at`) يفوز، فلا تتراجع مراجعة أجريت على جهاز آخر.
 * @returns {number} عدد البطاقات التي تغيّرت فعلاً
 */
export function mergeCards(incoming = []) {
  if (!Array.isArray(incoming) || !incoming.length) return 0;
  const state = readSrs();
  let changed = 0;
  for (const card of incoming) {
    if (!card || !card.id || !isValidQuestion(card)) continue;
    const local = state.cards[card.id];
    if (!local || (card.at || 0) > (local.at || 0)) {
      state.cards[card.id] = card;
      changed += 1;
    }
  }
  if (changed) {
    trim(state);
    writeSrs(state);
  }
  return changed;
}

/* ── إتمام مراجعة اليوم (لخطة اليوم) ──────────────────────────────────────── */
const REVIEW_DAY_KEY = 'meddy_review_last_day';

/** يُسجّل أن الطالب أتمّ مراجعة اليوم. */
export function markReviewDone(now = Date.now()) {
  try { localStorage.setItem(REVIEW_DAY_KEY, dayKey(now)); } catch {}
}

/** هل أتمّ الطالب مراجعة اليوم؟ */
export function isReviewDoneToday(now = Date.now()) {
  try { return localStorage.getItem(REVIEW_DAY_KEY) === dayKey(now); } catch { return false; }
}

/* ── نيّة بدء المراجعة من تبويب آخر (الرئيسية ← التعلّم) ───────────────────── */
export function requestReviewIntent() {
  try { sessionStorage.setItem(INTENT_KEY, '1'); } catch {}
}

export function consumeReviewIntent() {
  try {
    if (sessionStorage.getItem(INTENT_KEY) === '1') {
      sessionStorage.removeItem(INTENT_KEY);
      return true;
    }
  } catch {}
  return false;
}

/* ── نيّة متابعة جلسة محدّدة من الرئيسية ← التعلّم ─────────────────────────── */
const CONTINUE_KEY = 'meddy_continue_intent';

/** يطلب فتح جلسة بعينها عند الانتقال إلى تبويب التعلّم. */
export function requestContinueIntent({ subjectId, sessionId } = {}) {
  if (!subjectId) return;
  try {
    sessionStorage.setItem(CONTINUE_KEY, JSON.stringify({ subjectId, sessionId: sessionId || null }));
  } catch {}
}

/** يستهلك النيّة مرة واحدة فقط. */
export function consumeContinueIntent() {
  try {
    const raw = sessionStorage.getItem(CONTINUE_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(CONTINUE_KEY);
    const parsed = JSON.parse(raw);
    return parsed && parsed.subjectId ? parsed : null;
  } catch {
    return null;
  }
}

/* ── نيّة بدء أول جلسة (بعد التعريف بالمنصة) ─────────────────────────────── */
const START_FIRST_KEY = 'meddy_start_first_intent';

export function requestStartFirstIntent() {
  try { sessionStorage.setItem(START_FIRST_KEY, '1'); } catch {}
}

export function consumeStartFirstIntent() {
  try {
    if (sessionStorage.getItem(START_FIRST_KEY) === '1') {
      sessionStorage.removeItem(START_FIRST_KEY);
      return true;
    }
  } catch {}
  return false;
}
