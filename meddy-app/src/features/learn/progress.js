// progress.js — طبقة تقدّم المستخدم + التحفيز (offline-first عبر localStorage)
// قابل للترقية لاحقاً لمزامنة Supabase (جداول user_progress / leagues / daily_quests).
const KEY = 'meddy_progress_v1';

const DEFAULT = {
  completed: {},   // lessonId -> { score, xp, at }
  xp: 0,
  hearts: 5,
  gems: 0,
  streak: { current: 0, longest: 0, lastActive: null },
  daily: { date: null, lessons: 0, highScores: 0, xp: 0, claimed: {} },
  weekly: { weekStart: null, xp: 0 },
};

// الدوريات حسب XP الأسبوعي
export const LEAGUES = [
  { id: 'bronze', label: 'برونزي', min: 0, color: '#B45309' },
  { id: 'silver', label: 'فضي', min: 500, color: '#94A3B8' },
  { id: 'gold', label: 'ذهبي', min: 1500, color: '#F5B301' },
  { id: 'emerald', label: 'زمردي', min: 3000, color: '#10B981' },
  { id: 'diamond', label: 'ماسي', min: 6000, color: '#3B82F6' },
];

// المهام اليومية
export const QUESTS = [
  { id: 'lessons3', label: 'أكمل 3 دروس', target: 3, reward: 20, metric: 'lessons' },
  { id: 'perfect1', label: 'احصل على 80%+ في درس', target: 1, reward: 15, metric: 'highScores' },
  { id: 'xp50', label: 'اكسب 50 XP', target: 50, reward: 25, metric: 'xp' },
];

function todayStr() {
  return new Date().toISOString().split('T')[0];
}
function weekStartStr() {
  const d = new Date();
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d.toISOString().split('T')[0];
}

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const p = { ...DEFAULT, ...JSON.parse(raw) };
    // تصفير اليومي إذا تغيّر اليوم
    if (p.daily.date !== todayStr()) {
      p.daily = { date: todayStr(), lessons: 0, highScores: 0, xp: 0, claimed: {} };
    }
    if (p.weekly.weekStart !== weekStartStr()) {
      p.weekly = { weekStart: weekStartStr(), xp: 0 };
    }
    return p;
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
    p.daily.lessons += 1;
    p.daily.xp += xp;
    if (score >= 80) p.daily.highScores += 1;
    p.weekly.xp += xp;
    // streak
    const today = todayStr();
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

/** شراء قلوب بالجواهر */
export function buyHearts(cost = 50) {
  const p = read();
  if (p.gems < cost || p.hearts >= 5) return { ok: false, reason: p.hearts >= 5 ? 'full' : 'gems' };
  p.gems -= cost;
  p.hearts = 5;
  write(p);
  return { ok: true };
}

/** استلام مكافأة مهمة يومية */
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

/** الدوري الحالي + التالي والتقدم */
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

export function refillHearts() {
  const p = read();
  p.hearts = 5;
  write(p);
}

export function resetProgress() {
  write({ ...DEFAULT });
  return read();
}