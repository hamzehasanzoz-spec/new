// progress.js — طبقة تقدّم المستخدم (offline-first عبر localStorage)
// قابلة للترقية لاحقاً لمزامنة Supabase (جدول user_progress).
const KEY = 'meddy_progress_v1';

const DEFAULT = {
  completed: {},   // lessonId -> { score, xp, at }
  xp: 0,
  hearts: 5,
  gems: 0,
  streak: { current: 0, longest: 0, lastActive: null },
};

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    return { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT };
  }
}

function write(p) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
    window.dispatchEvent(new CustomEvent('meddy-progress-change'));
  } catch {}
}

export function getProgress() {
  return read();
}

export function isCompleted(lessonId) {
  return !!read().completed[lessonId];
}

export function completeLesson(lessonId, { score = 100, xp = 0 } = {}) {
  const p = read();
  if (!p.completed[lessonId]) {
    p.completed[lessonId] = { score, xp, at: new Date().toISOString() };
    p.xp += xp;
    p.gems += Math.round(xp / 10);
    // streak
    const today = new Date().toISOString().split('T')[0];
    if (p.streak.lastActive !== today) {
      const y = new Date(Date.now() - 86400000).toISOString().split('T')[0];
      p.streak.current = p.streak.lastActive === y ? p.streak.current + 1 : 1;
      p.streak.longest = Math.max(p.streak.longest, p.streak.current);
      p.streak.lastActive = today;
    }
    write(p);
  }
  return read();
}

export function loseHeart() {
  const p = read();
  p.hearts = Math.max(0, p.hearts - 1);
  write(p);
  return p.hearts;
}

export function refillHearts() {
  const p = read();
  p.hearts = 5;
  write(p);
}

export function resetProgress() {
  write({ ...DEFAULT });
  return read();
}