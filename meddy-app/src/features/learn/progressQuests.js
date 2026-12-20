// progressQuests.js — الدوريات والمهام اليومية والمتجر (فوق progressStore).
import { read, write, MAX_FREEZES, FREEZE_COST } from './progressStore.js';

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
