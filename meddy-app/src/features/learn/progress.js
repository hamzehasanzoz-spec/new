// progress.js — تقدّم المستخدم + التحفيز (offline-first عبر localStorage)
// الواجهة العامة كما هي؛ التخزين الأساسي في progressStore.js وبنك الأخطاء في
// progressMistakes.js والدوري والمهام في progressQuests.js.
import { utcDayKey, shiftDayKey } from '../../lib/dateKey.js';
import {
  HOUR, read, write, defaultProgress, todayStr, weekStartStr, getLevel, getMaxHearts,
} from './progressStore.js';

export {
  MAX_FREEZES, FREEZE_COST, getLevel, getMaxHearts, levelInfo,
  getProgress, replaceProgress,
} from './progressStore.js';
export {
  addMistakes, removeMistake, clearMistakes, getMistakes,
} from './progressMistakes.js';
export {
  LEAGUES, QUESTS, claimQuest, getLeague, buyStreakFreeze, getFreezeCount,
} from './progressQuests.js';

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

export function resetProgress() {
  write(defaultProgress());
  return read();
}
