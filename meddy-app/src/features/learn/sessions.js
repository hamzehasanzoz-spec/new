// sessions.js — مولّد الجلسات: يحوّل المحتوى (دروس/أسئلة) إلى جلسات 8–12 سؤالاً.
// الترتيب والتوزيع عشوائي لكنه ثابت لكل مادة (seed من معرّف المادة) — كل الطلاب يرون نفس المسار.
import { LESSONS } from '../../content/lessons.js';
import { getSubjectQuestions } from '../../content/library.js';
import { dayKey } from '../../lib/dateKey.js';

/* ── PRNG ثابت ─────────────────────────────────────────────────────────────── */
function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(a) {
  return function next() {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ── كل بطاقات المصطلحات (لتوليد مشتّتات) ─────────────────────────────────── */
const TERM_CARDS = [];
Object.values(LESSONS).forEach((lesson) => {
  if (lesson.type !== 'terms' || !lesson.payload?.cards) return;
  lesson.payload.cards.forEach((card, index) => {
    TERM_CARDS.push({ ...card, lessonId: lesson.id, index });
  });
});

function termQuestion(card, lesson) {
  const key = `${lesson.id}:${card.term}`;
  const rng = mulberry32(hashStr(key));
  const others = TERM_CARDS.filter((c) => c.term !== card.term);
  const distractors = shuffle(others, rng).slice(0, 3).map((c) => c.def);
  const options = shuffle([card.def, ...distractors], rng);
  return {
    id: key,
    type: 'term',
    prompt: `ما التعريف الصحيح لمصطلح «${card.term}»؟`,
    options,
    answer: options.indexOf(card.def),
    explanation: `${card.term}: ${card.def}`,
    source: lesson.source || 'محتوى MEDDY',
  };
}

function lessonToQuestions(lesson) {
  if (!lesson) return [];
  if (lesson.type === 'terms') {
    return (lesson.payload?.cards || []).map((card) => termQuestion(card, lesson));
  }
  const { prompt, options, answer, explanation } = lesson.payload || {};
  if (!Array.isArray(options) || typeof answer !== 'number') return [];
  return [{
    id: lesson.id,
    type: 'mcq',
    prompt,
    options,
    answer,
    explanation,
    source: lesson.source || 'محتوى MEDDY',
  }];
}

/* ── بنك أسئلة المادة ──────────────────────────────────────────────────────── */
export function poolForSubject(subject) {
  if (!subject) return [];
  const out = [];
  const seen = new Set();

  const push = (q) => {
    if (!q || !q.id || seen.has(q.id) || !Array.isArray(q.options)) return;
    seen.add(q.id);
    out.push(q);
  };

  (subject.legacyLessons || []).forEach((id) => {
    lessonToQuestions(LESSONS[id]).forEach(push);
  });
  (subject.questions || []).forEach(push);
  // مكتبة الأسئلة المحمّلة كسولاً لهذه المادة (public/content/subjects/*.json)
  (getSubjectQuestions(subject.id) || []).forEach(push);

  return out;
}

/* ── بناء الجلسات ──────────────────────────────────────────────────────────── */
const MIN_PER_SESSION = 8;
const MAX_PER_SESSION = 12;

export function buildSessions(subject) {
  const pool = poolForSubject(subject);
  if (!pool.length) return [];

  const rng = mulberry32(hashStr(subject.id));
  const ordered = shuffle(pool, rng);
  const target = MIN_PER_SESSION + Math.floor(rng() * (MAX_PER_SESSION - MIN_PER_SESSION + 1));

  let count;
  if (ordered.length <= MAX_PER_SESSION) {
    count = 1;
  } else {
    // أقل عدد جلسات ممكن يضمن ألا يتجاوز أي منها MAX، وأكثره يضمن ألا يقل عن MIN
    const minCount = Math.ceil(ordered.length / MAX_PER_SESSION);
    const maxCount = Math.max(minCount, Math.floor(ordered.length / MIN_PER_SESSION));
    count = Math.min(maxCount, Math.max(minCount, Math.round(ordered.length / target)));
  }

  const base = Math.floor(ordered.length / count);
  const rem = ordered.length % count;
  const sessions = [];
  let cursor = 0;

  for (let i = 0; i < count; i += 1) {
    const size = base + (i < rem ? 1 : 0);
    const questions = ordered.slice(cursor, cursor + size);
    cursor += size;
    sessions.push({
      id: `${subject.id}#${i}`,
      index: i,
      subjectId: subject.id,
      title: `الجلسة ${i + 1}`,
      questions,
      partial: questions.length < MIN_PER_SESSION,
      passScore: 60,
    });
  }

  return sessions;
}

/** جلسة تدريب حر: حتى 12 سؤالاً من كل بنك المادة، بلا قلوب وبلا XP */
export function buildFreeSession(subject) {
  const pool = poolForSubject(subject);
  if (!pool.length) return null;
  const rng = mulberry32(hashStr(`${subject.id}:free`));
  const questions = shuffle(pool, rng).slice(0, MAX_PER_SESSION);
  return {
    id: `${subject.id}#free`,
    index: 0,
    subjectId: subject.id,
    title: 'تدريب حر',
    questions,
    partial: questions.length < MIN_PER_SESSION,
    passScore: 60,
    free: true,
  };
}

/* ── تحديات وأنشطة ─────────────────────────────────────────────────────────── */
const CHALLENGE_SIZE = 20;
const DAILY_SIZE = 10;
const RAPID_SIZE = 10;

/** تحدي المادة: 20 سؤالاً مختلطاً (أو كل المتوفر)، النجاح 80%، بلا قلوب. */
export function buildStageChallenge(subject) {
  const pool = poolForSubject(subject);
  if (!pool.length) return null;
  const rng = mulberry32(hashStr(`${subject.id}:challenge`));
  const questions = shuffle(pool, rng).slice(0, CHALLENGE_SIZE);
  return {
    id: `${subject.id}#challenge`,
    index: 0,
    subjectId: subject.id,
    title: 'تحدي المادة',
    questions,
    partial: questions.length < CHALLENGE_SIZE,
    passScore: 80,
    challenge: true,
  };
}

/** التحدي اليومي: 10 أسئلة مختلطة ثابتة لكل الكلية في اليوم نفسه. */
export function buildDailyChallenge(subjects, seedKey = 'global') {
  const seen = new Set();
  const pool = [];
  (subjects || []).forEach((s) => {
    poolForSubject(s).forEach((q) => {
      if (!q?.id || seen.has(q.id)) return;
      seen.add(q.id);
      pool.push(q);
    });
  });
  if (!pool.length) return null;

  const today = dayKey();
  const rng = mulberry32(hashStr(`${today}:${seedKey}:daily`));
  const questions = shuffle(pool, rng).slice(0, DAILY_SIZE);
  return {
    id: `daily#${today}`,
    index: 0,
    title: 'التحدي اليومي',
    questions,
    partial: questions.length < DAILY_SIZE,
    passScore: 60,
    daily: true,
  };
}

/** نشاط Rapid Fire: 10 أسئلة سريعة من المادة. */
export function buildRapidActivity(subject) {
  const pool = poolForSubject(subject);
  if (pool.length < 3) return null;
  const rng = mulberry32(hashStr(`${subject.id}:rapid`));
  return {
    id: `${subject.id}#rapid`,
    type: 'rapid',
    subjectId: subject.id,
    title: 'Rapid Fire',
    questions: shuffle(pool, rng).slice(0, RAPID_SIZE),
    secondsPerQuestion: 15,
  };
}

/** نشاط مطابقة المصطلحات: 4–6 أزواج من أسئلة المصطلحات في المادة. */
export function buildMatchActivity(subject) {
  const pool = poolForSubject(subject);
  const pairs = [];
  const used = new Set();
  pool.forEach((q) => {
    if (q.type !== 'term' || !q.options || typeof q.answer !== 'number') return;
    const m = String(q.prompt || '').match(/«(.+?)»/);
    const left = m ? m[1] : '';
    const right = q.options[q.answer];
    if (!left || !right || used.has(left)) return;
    used.add(left);
    pairs.push({ left, right });
  });
  if (pairs.length < 3) return null;
  const rng = mulberry32(hashStr(`${subject.id}:match`));
  return {
    id: `${subject.id}#match`,
    type: 'match',
    subjectId: subject.id,
    title: 'مطابقة المصطلحات',
    pairs: shuffle(pairs, rng).slice(0, 6),
  };
}

/* ── التقدّم ───────────────────────────────────────────────────────────────── */
export function isSessionPassed(completed, sessionId) {
  const entry = completed?.[sessionId];
  return !!(entry && entry.passed !== false);
}

export function subjectProgress(subject, completed = {}) {
  const sessions = buildSessions(subject);
  const passed = sessions.filter((s) => isSessionPassed(completed, s.id)).length;
  const total = sessions.length;
  return {
    sessions,
    total,
    passed,
    pct: total ? Math.round((passed / total) * 100) : 0,
    nextIndex: sessions.findIndex((s) => !isSessionPassed(completed, s.id)),
    allPassed: total > 0 && passed === total,
    questions: sessions.reduce((acc, s) => acc + s.questions.length, 0),
    partial: sessions.some((s) => s.partial),
  };
}

/** الوحدة الحالية: أول وحدة فيها مادة غير مكتملة، ثم أول وحدة فيها مواد، ثم أول وحدة. */
export function activeUnitFor(units = [], completed = {}) {
  if (!Array.isArray(units) || !units.length) return null;
  const withSubjects = units.filter((u) => (u.subjects || []).length > 0);
  const current = withSubjects.find((u) => u.subjects.some((s) => {
    const st = subjectProgress(s, completed);
    return st.total > 0 && !st.allPassed;
  }));
  return current || withSubjects[0] || units[0];
}

/** حالة الجلسة: مفتوحة إن كانت الأولى غير المكتملة أو أي جلسة سابقة */
export function sessionState(sessions, completed, index) {
  if (isSessionPassed(completed, sessions[index]?.id)) return 'done';
  const next = sessions.findIndex((s) => !isSessionPassed(completed, s.id));
  if (index === next) return 'current';
  return index < next ? 'available' : 'locked';
}
