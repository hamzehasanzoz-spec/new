export const LEAGUE_TIERS = [
  {
    id: "bronze",
    label: "Bronze",
    badge: "border-amber-500/35 bg-amber-500/10 text-amber-300",
    dot: "bg-amber-500",
  },
  {
    id: "silver",
    label: "Silver",
    badge: "border-slate-300/35 bg-slate-300/10 text-slate-200",
    dot: "bg-slate-300",
  },
  {
    id: "gold",
    label: "Gold",
    badge: "border-yellow-400/40 bg-yellow-400/10 text-yellow-300",
    dot: "bg-yellow-400",
  },
];

export const PROMOTION_SPOTS = 3;
export const DEMOTION_SPOTS = 3;
export const MIN_TIER_SIZE = PROMOTION_SPOTS + DEMOTION_SPOTS;

export function tierMeta(id) {
  return LEAGUE_TIERS.find((tier) => tier.id === id) ?? LEAGUE_TIERS[0];
}

export function moveTier(id, direction) {
  const index = LEAGUE_TIERS.findIndex((tier) => tier.id === id);
  const next = Math.min(LEAGUE_TIERS.length - 1, Math.max(0, index + direction));
  return LEAGUE_TIERS[next].id;
}

// Monday (UTC) that a YYYY-MM-DD date belongs to.
export function weekStartOf(dateStr) {
  const date = new Date(`${dateStr}T00:00:00Z`);
  const offset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString().slice(0, 10);
}

export function shiftWeek(weekStart, days) {
  const date = new Date(`${weekStart}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function weekLabel(weekStart) {
  if (!weekStart) return "";
  const start = new Date(`${weekStart}T00:00:00Z`);
  const end = new Date(`${shiftWeek(weekStart, 6)}T00:00:00Z`);
  const format = (date) =>
    date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return `${format(start)} – ${format(end)}`;
}

// XP a profile earned in a given week, or null when the week is not on record.
export function xpForWeek(profile, week) {
  if (!week) return null;
  if (profile.week_start === week) return profile.weekly_xp || 0;
  if (profile.last_week_start === week) return profile.last_week_xp || 0;
  return null;
}