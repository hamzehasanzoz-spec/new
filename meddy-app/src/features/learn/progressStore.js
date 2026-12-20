// progressStore.js — طبقة التخزين الأساسية للتقدّم (offline-first عبر localStorage)
// v2: قلوب 5→8 حسب المستوى + تجدد كل ساعة + ترقية تلقائية وتنظيف البيانات.
import { dayKey, weekStartKey } from '../../lib/dateKey.js';
import { createStorageWriter } from '../../lib/storageWrite.js';
import { toast } from '../../lib/toast.js';

const KEY = 'meddy_progress_v1';
export const HOUR = 3600000;
export const LEVEL_XP = 150;
export const MAX_FREEZES = 2;
export const FREEZE_COST = 40;

export function defaultProgress() {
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

/* ── الحالة ───────────────────────────────────────────────────────────────── */
export function todayStr() {
  return dayKey();
}

export function weekStartStr() {
  return weekStartKey();
}

// فشل الحفظ (مساحة ممتلئة) كان صامتاً؛ الآن يُنبَّه الطالب مرة واحدة.
const saveProgress = createStorageWriter({
  notify: (message) => toast.warning(message, 7000),
});

export function persist(p) {
  let json;
  try {
    json = JSON.stringify(p);
  } catch {
    return;
  }
  saveProgress(KEY, json);
}

export function applyRegen(p) {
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

export function read() {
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

export function write(p) {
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
