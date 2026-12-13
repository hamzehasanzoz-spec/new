// progress.js — تقدّم المستخدم + التحفيز (offline-first عبر localStorage)
// v2: قلوب 5→8 حسب المستوى + تجدد كل ساعة + بنك أخطاء + إكمال جلسات.
import { dayKey, utcDayKey, shiftDayKey, weekStartKey } from '../../lib/dateKey.js';
import { createStorageWriter } from '../../lib/storageWrite.js';
import { toast } from '../../lib/toast.js';

const KEY = 'meddy_progress_v1';
const HOUR = 3600000;
const LEVEL_XP = 150;
export const MAX_FREEZES = 2;
export const FREEZE_COST = 40;

function defaultProgress() {
  return {
    version: 2,
    completed: {},   // sessionId -> { score, xp, passed, at }
    mistakes: {},    // questionId -> { id, prompt, explanation, source, subjectId, at, times }
    challenges: {},  // subjectId -> { score, xp, at }  (تحدي المادة — أول اجتياز فقط)
    dailyChallenge: { date: null, score: 0, total: 0, xp: 0, at: null },
    xp: 0,
    gems: 0,
    hearts: 5,
    dailyGoal: 30,        // هدف XP اليومي
    heartsUpdatedAt: null,
    freezes: 0,          // تجميدات streak المشتراة (حد أقصى 2)
    streak: { current: 0, longest: 0, lastActive: null, freezeUsedAt: null },
    daily: { date: null, lessons: 0, highScores: 0, xp: 0, claimed: {} },
    weekly: { weekStart: null, xp: 0 },
    attempts: [], // سجل كل محاولة (نجحت أو لا) — للخطة الأسبوعية وتحليل الضعف
  };
}

// الدوريات حسب XP الأسبوعي — عتبات واقعية لطالب يدرس بضعة أيام أسبوعياً
// (جلسة واحدة ≈ 30–40 XP)، حتى يرى تقدّمه بدل الشعور بأن السلم بعيد.
export const LEAGUES = [
  { id: 'bronze', label: 'برونزي', min: 0, color: '#B45309' },
  { id: 'silver', label: 'فضي', min: 120, color: '#94A3B8' },
  { id: 'gold', label: 'ذهبي', min: 300, color: '#F5B301' },
  { id: 'emerald', label: 'زمردي', min: 600, color: '#0F766E' },
  { id: 'diamond', label: 'ماسي', min: 1000, color: '#3B82F6' },
];

// المهام اليومية
export const QUESTS = [
  { id: 'lessons3', label: 'أكمل 3 جلسات', target: 3, reward: 20, metric: 'lessons' },
  { id: 'perfect1', label: 'احصل على 80%+ في جلسة', target: 1, reward: 15, metric: 'highScores' },
  { id: 'xp50', label: 'اكسب 50 XP', target: 50, reward: 25, metric: 'xp' },
];

/* ── المستوى والقلوب ──────────────────────────────────────────────────────── */
export function getLevel(xp = 0) {
  return Math.floor(Math.max(0, xp) / LEVEL_XP) + 1;
}

/** 5 أساسية، +1 عند المستوى 5، و+1 عند 10، و+1 عند 15 → الحد الأقصى 8 */
export function getMaxHearts(level = getLevel(0)) {
  let max = 5;
  if (level >= 5) max += 1;
  if (level >= 10) max += 1;
  if (level >= 15) max += 1;
  return max;
}

export function levelInfo(xp = 0) {
  const level = getLevel(xp);
  const start = (level - 1) * LEVEL_XP;
  const next = level * LEVEL_XP;
  return {
    level,
    start,
    next,
    pct: Math.round(((xp - start) / (next - start)) * 100),
    maxHearts: getMaxHearts(level),
    toNext: Math.max(0, next - xp),
  };
}

function todayStr() {
  return dayKey();
}

function weekStartStr() {
  return weekStartKey();
}

/* ── الحالة ───────────────────────────────────────────────────────────────── */
// فشل الحفظ (مساحة ممتلئة) كان صامتاً؛ الآن يُنبَّه الطالب مرة واحدة.
const saveProgress = createStorageWriter({
  notify: (message) => toast.warning(message, 7000),
});

function persist(p) {
  let json;
  try {
    json = JSON.stringify(p);
  } catch {
    return;
  }
  saveProgress(KEY, json);
}

function applyRegen(p) {
  const max = getMaxHearts(getLevel(p.xp));
  if (p.hearts > max) p.hearts = max;
  if (p.hearts >= max) {
    p.heartsUpdatedAt = null;
    return p;
  }
  if (!p.heartsUpdatedAt) {
    p.heartsUpdatedAt = Date.now();
    return p;
  }
  const elapsed = Date.now() - p.heartsUpdatedAt;
  if (elapsed >= HOUR) {
    const gained = Math.floor(elapsed / HOUR);
    p.hearts = Math.min(max, p.hearts + gained);
    if (p.hearts >= max) p.heartsUpdatedAt = null;
    else p.heartsUpdatedAt += gained * HOUR;
  }
  return p;
}

function read() {
  let p;
  try {
    const raw = localStorage.getItem(KEY);
    p = raw ? { ...defaultProgress(), ...JSON.parse(raw) } : defaultProgress();
  } catch {
    p = defaultProgress();
  }

  let changed = false;

  // ترقية من v1 / بيانات ناقصة
  if (p.version !== 2) {
    p.version = 2;
    changed = true;
  }
  if (!p.mistakes || typeof p.mistakes !== 'object') { p.mistakes = {}; changed = true; }
  if (!p.challenges || typeof p.challenges !== 'object') { p.challenges = {}; changed = true; }
  if (typeof p.freezes !== 'number' || p.freezes < 0) { p.freezes = 0; changed = true; }
  if (p.freezes > MAX_FREEZES) { p.freezes = MAX_FREEZES; changed = true; }
  if (!Array.isArray(p.attempts)) { p.attempts = []; changed = true; }

  p.daily = { ...defaultProgress().daily, ...(p.daily || {}) };
  p.weekly = { ...defaultProgress().weekly, ...(p.weekly || {}) };
  p.streak = { ...defaultProgress().streak, ...(p.streak || {}) };
  p.dailyChallenge = { ...defaultProgress().dailyChallenge, ...(p.dailyChallenge || {}) };

  if (p.daily.date !== todayStr()) {
    p.daily = { date: todayStr(), lessons: 0, highScores: 0, xp: 0, claimed: {} };
    changed = true;
  }
  if (p.weekly.weekStart !== weekStartStr()) {
    p.weekly = { weekStart: weekStartStr(), xp: 0 };
    changed = true;
  }

  const heartsBefore = p.hearts;
  applyRegen(p);
  if (p.hearts !== heartsBefore) changed = true;

  if (changed) persist(p);
  return p;
}

function write(p) {
  persist(p);
  try {
    window.dispatchEvent(new CustomEvent('meddy-progress-change'));
  } catch {}
}

export function getProgress() {
  return read();
}

/**
 * يستبدل التقدّم المحلي بلقطة مستوردة بعد تنظيفها.
 * الأهداف اليومية/الأسبوعية تبدأ من جديد كي لا تختلط بأيام جهاز آخر.
 */
export function replaceProgress(snapshot) {
  const base = defaultProgress();
  const src = snapshot && typeof snapshot === 'object' ? snapshot : {};
  const num = (value, fallback = 0) => {
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const obj = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
  const p = {
    ...base,
    xp: num(src.xp),
    gems: num(src.gems),
    hearts: Math.min(8, num(src.hearts, base.hearts)),
    freezes: Math.min(MAX_FREEZES, num(src.freezes)),
    dailyGoal: [20, 30, 50, 100].includes(Number(src.dailyGoal))
      ? Number(src.dailyGoal)
      : base.dailyGoal,
    completed: obj(src.completed),
    mistakes: obj(src.mistakes),
    challenges: obj(src.challenges),
    attempts: Array.isArray(src.attempts) ? src.attempts.slice(-100) : [],
    streak: {
      current: num(src.streak?.current),
      longest: num(src.streak?.longest),
      lastActive: typeof src.streak?.lastActive === 'string' ? src.streak.lastActive : null,
      freezeUsedAt: null,
    },
  };
  write(p);
  return p;
}

/* ── الهدف اليومي ─────────────────────────────────────────────────────────── */
export function getDailyGoal() {
  const p = read();
  return typeof p.dailyGoal === 'number' && p.dailyGoal > 0 ? p.dailyGoal : 30;
}

export function setDailyGoal(xp) {
  const p = read();
  const value = Math.max(10, Math.min(200, Math.round(Number(xp) || 30)));
  p.dailyGoal = value;
  write(p);
  return value;
}

/** تقدّم هدف اليوم: XP المكتسبة اليوم ونسبتها. */
export function getDailyProgress() {
  const p = read();
  const goal = typeof p.dailyGoal === 'number' && p.dailyGoal > 0 ? p.dailyGoal : 30;
  const xp = p.daily?.xp || 0;
  return { xp, goal, pct: Math.min(100, Math.round((xp / goal) * 100)), done: xp >= goal };
}

export function isCompleted(sessionId) {
  return !!read().completed[sessionId];
}

/* ── سجل المحاولات ────────────────────────────────────────────────────────── */
/**
 * يسجّل محاولة جلسة (نجحت أو لا) — بلا XP.
 * يُستخدم في «الخطة الأسبوعية» و«نقاط الضعف» حتى تُحتسب المحاولة الفاشلة
 * جهداً حقيقياً، بدل أن يرى الطالب تقدّماً صفرياً بعد دراسة فعلية.
 */
export function recordAttempt({ sessionId, score = 0, passed = false, kind = 'normal' } = {}) {
  if (!sessionId) return read();
  const p = read();
  p.attempts.push({ sessionId, score, passed: !!passed, kind, at: new Date().toISOString() });
  if (p.attempts.length > 100) p.attempts = p.attempts.slice(-100);
  write(p);
  return read();
}

/* ── الخطة الأسبوعية ──────────────────────────────────────────────────────── */
export const WEEKLY_SESSION_TARGET = 4;

/** جلسات هذا الأسبوع مقابل هدف بسيط (4 جلسات) — تُحسب من وقت الإكمال. */
export function getWeeklyPlan(now = Date.now()) {
  const p = read();
  const weekStart = weekStartStr();
  const startMs = new Date(`${weekStart}T00:00:00`).getTime();

  const inWeek = (iso) => {
    const t = iso ? new Date(iso).getTime() : NaN;
    return Number.isFinite(t) && t >= startMs && t <= now;
  };

  const attemptCount = p.attempts.filter((a) => inWeek(a.at)).length;
  // حسابات قديمة (قبل سجل المحاولات): نرجع إلى الجلسات الناجحة.
  const completedCount = Object.values(p.completed || {})
    .filter((c) => inWeek(c?.at)).length;
  const done = attemptCount > 0 ? attemptCount : completedCount;

  const target = WEEKLY_SESSION_TARGET;
  return {
    done,
    target,
    pct: Math.min(100, Math.round((done / target) * 100)),
    left: Math.max(0, target - done),
    weekStart,
  };
}

/* ── دقة الأداء لكل مادة ──────────────────────────────────────────────────── */
/**
 * متوسط درجات كل مادة من سجل المحاولات (ويشمل المحاولات الفاشلة)،
 * مرتّباً من الأضعف. عند غياب السجل نرجع إلى الجلسات الناجحة.
 */
export function getSubjectAccuracy() {
  const p = read();
  const map = new Map();

  const source = p.attempts.length
    ? p.attempts.map((a) => ({ id: a.sessionId, score: a.score, at: a.at }))
    : Object.entries(p.completed || {}).map(([id, c]) => ({ id, score: c?.score, at: c?.at }));

  source.forEach((row) => {
    if (typeof row.score !== 'number') return;
    const subjectId = String(row.id || '').split('#')[0];
    if (!subjectId || subjectId === 'daily' || subjectId === 'retry') return;
    const cur = map.get(subjectId) || { subjectId, scoreSum: 0, count: 0, lastAt: 0 };
    cur.scoreSum += row.score;
    cur.count += 1;
    const t = row.at ? new Date(row.at).getTime() : 0;
    if (Number.isFinite(t) && t > cur.lastAt) cur.lastAt = t;
    map.set(subjectId, cur);
  });

  return [...map.values()]
    .map((s) => ({ ...s, accuracy: Math.round(s.scoreSum / s.count) }))
    .sort((a, b) => a.accuracy - b.accuracy || b.count - a.count);
}

/* ── إكمال الجلسات ────────────────────────────────────────────────────────── */
function touchStreak(p) {
  const today = todayStr();
  // مفاتيح قديمة كُتبت بـ UTC: نعدّها «اليوم» فقط إن لم تكن أمس محلياً،
  // فلا تُجمّد السلسلة في المناطق شرق UTC بين منتصف الليل والثالثة فجراً.
  const legacyToday = utcDayKey();
  if (
    p.streak.lastActive === today
    || (legacyToday >= today && p.streak.lastActive === legacyToday)
    || (p.streak.lastActive || '') > today   // مفتاح سابق لليوم الحالي (منطقة خلف UTC)
  ) return;
  const yesterday = shiftDayKey(today, -1);
  const twoDaysAgo = shiftDayKey(today, -2);

  if (p.streak.lastActive === yesterday) {
    p.streak.current += 1;
  } else if (p.streak.lastActive === twoDaysAgo && (p.freezes || 0) > 0) {
    // فات يوم واحد فقط — يستهلك تجميد ويحافظ على السلسلة
    p.freezes -= 1;
    p.streak.current += 1;
    p.streak.freezeUsedAt = today;
  } else {
    p.streak.current = 1;
  }

  p.streak.longest = Math.max(p.streak.longest, p.streak.current);
  p.streak.lastActive = today;
}

/**
 * يُسجّل نتيجة جلسة. لا يُحتسب XP/الشارة إلا عند أول نجاح.
 * @returns {{firstPass:boolean, awardedXp:number}}
 */
export function completeSession(sessionId, { score = 0, xp = 0, passed = false } = {}) {
  const p = read();
  let firstPass = false;
  let awardedXp = 0;

  if (passed && !p.completed[sessionId]) {
    p.completed[sessionId] = { score, xp, passed: true, at: new Date().toISOString() };
    firstPass = true;
    awardedXp = xp;
    p.xp += xp;
    p.gems += Math.round(xp / 10);
    p.daily.lessons += 1;
    p.daily.xp += xp;
    if (score >= 80) p.daily.highScores += 1;
    p.weekly.xp += xp;

    touchStreak(p);
    write(p);
  }

  return { firstPass, awardedXp, progress: read() };
}

/* ── تحدي المادة / التحدي اليومي ──────────────────────────────────────────── */
/** تحدي المادة: مكافأة أول اجتياز فقط (بلا قلوب). */
export function completeChallenge(subjectId, { score = 0, xp = 0, passed = false } = {}) {
  const p = read();
  let firstPass = false;
  let awardedXp = 0;

  if (passed && subjectId && !p.challenges[subjectId]) {
    p.challenges[subjectId] = { score, xp, at: new Date().toISOString() };
    firstPass = true;
    awardedXp = xp;
    p.xp += xp;
    p.gems += Math.round(xp / 10);
    p.daily.xp += xp;
    p.weekly.xp += xp;
    touchStreak(p);
    write(p);
  }

  return { firstPass, awardedXp, progress: read() };
}

export function getChallengeResult(subjectId) {
  return read().challenges[subjectId] || null;
}

/** التحدي اليومي: محاولة واحدة مسجّلة يومياً، بلا مضاعفة XP. */
export function completeDailyChallenge({ score = 0, total = 0, xp = 0 } = {}) {
  const p = read();
  const today = todayStr();
  if (p.dailyChallenge.date === today) {
    return { already: true, awardedXp: 0, progress: read() };
  }
  p.dailyChallenge = { date: today, score, total, xp, at: new Date().toISOString() };
  p.xp += xp;
  p.gems += Math.round(xp / 10);
  p.daily.xp += xp;
  p.weekly.xp += xp;
  touchStreak(p);
  write(p);
  return { already: false, awardedXp: xp, progress: read() };
}

/** نتيجة التحدي اليومي إن لُعب اليوم، وإلا null. */
export function getDailyChallengeResult() {
  const p = read();
  return p.dailyChallenge?.date === todayStr() ? p.dailyChallenge : null;
}

/** توافق خلفي مع LessonPlayer القديم */
export function completeLesson(lessonId, { score = 100, xp = 0 } = {}) {
  completeSession(lessonId, { score, xp, passed: score >= 60 });
  return read();
}

/** خصم قلب عند كل إجابة خاطئة */
export function loseHeart() {
  const p = read();
  const max = getMaxHearts(getLevel(p.xp));
  if (p.hearts <= 0) return 0;
  if (p.hearts >= max) p.heartsUpdatedAt = Date.now();
  p.hearts = Math.max(0, p.hearts - 1);
  write(p);
  return p.hearts;
}

/** شراء قلوب بالجواهر (تعبئة كاملة) */
export function buyHearts(cost = 50) {
  const p = read();
  const max = getMaxHearts(getLevel(p.xp));
  if (p.gems < cost || p.hearts >= max) {
    return { ok: false, reason: p.hearts >= max ? 'full' : 'gems' };
  }
  p.gems -= cost;
  p.hearts = max;
  p.heartsUpdatedAt = null;
  write(p);
  return { ok: true, hearts: p.hearts };
}

/** شراء تجميد streak (يُستهلك تلقائياً عند تفويت يوم واحد). */
export function buyStreakFreeze(cost = FREEZE_COST) {
  const p = read();
  if ((p.freezes || 0) >= MAX_FREEZES) return { ok: false, reason: 'full' };
  if (p.gems < cost) return { ok: false, reason: 'gems' };
  p.gems -= cost;
  p.freezes = (p.freezes || 0) + 1;
  write(p);
  return { ok: true, freezes: p.freezes };
}

export function getFreezeCount() {
  return read().freezes || 0;
}

export function refillHearts() {
  const p = read();
  p.hearts = getMaxHearts(getLevel(p.xp));
  p.heartsUpdatedAt = null;
  write(p);
  return read();
}

/** ثوانٍ متبقية حتى القلب التالي، أو null إذا كانت ممتلئة */
export function nextHeartIn(p = read()) {
  const max = getMaxHearts(getLevel(p.xp));
  if (p.hearts >= max || !p.heartsUpdatedAt) return null;
  const elapsed = Date.now() - p.heartsUpdatedAt;
  return Math.max(0, Math.ceil((HOUR - (elapsed % HOUR)) / 1000));
}

/* ── بنك الأخطاء ──────────────────────────────────────────────────────────── */
export function addMistakes(questions) {
  const p = read();
  (questions || []).forEach((q) => {
    if (!q || !q.id) return;
    const prev = p.mistakes[q.id];
    p.mistakes[q.id] = {
      id: q.id,
      prompt: q.prompt || '',
      explanation: q.explanation || '',
      source: q.source || '',
      subjectId: q.subjectId || '',
      at: new Date().toISOString(),
      times: (prev?.times || 0) + 1,
    };
  });
  write(p);
  return Object.keys(p.mistakes).length;
}

export function removeMistake(id) {
  const p = read();
  delete p.mistakes[id];
  write(p);
  return Object.keys(p.mistakes).length;
}

export function clearMistakes() {
  const p = read();
  p.mistakes = {};
  write(p);
}

export function getMistakes() {
  return Object.values(read().mistakes).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}

/* ── الدوري والمهام ───────────────────────────────────────────────────────── */
export function claimQuest(questId) {
  const p = read();
  const q = QUESTS.find((x) => x.id === questId);
  if (!q || p.daily.claimed[questId]) return { ok: false };
  const val = p.daily[q.metric] || 0;
  if (val < q.target) return { ok: false };
  p.daily.claimed[questId] = true;
  p.gems += q.reward;
  write(p);
  return { ok: true, reward: q.reward };
}

export function getLeague() {
  const p = read();
  const weekly = p.weekly.xp || 0;
  let idx = 0;
  for (let i = 0; i < LEAGUES.length; i += 1) if (weekly >= LEAGUES[i].min) idx = i;
  const current = LEAGUES[idx];
  const next = LEAGUES[idx + 1] || null;
  const prevMin = current.min;
  const pct = next ? Math.min(100, Math.round(((weekly - prevMin) / (next.min - prevMin)) * 100)) : 100;
  return { current, next, weekly, pct };
}

export function resetProgress() {
  write(defaultProgress());
  return read();
}
