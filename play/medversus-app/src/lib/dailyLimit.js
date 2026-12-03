export const DAILY_SESSION_LIMIT = 5;

export const DAILY_LIMIT_MESSAGE =
  "Daily limit reached. Come back tomorrow, or try the Daily Full Simulation.";

// Midnight UTC: the moment the daily mode-session counter resets.
export function utcDayStartISO(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
}

// API timestamps can arrive without a zone (naive UTC), which Date.parse would
// read as local time. Normalise to UTC before comparing.
function toUtcMillis(value) {
  if (typeof value !== "string") return NaN;
  const trimmed = value.replace(/(\.\d{3})\d+/, "$1");
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(trimmed);
  return Date.parse(hasZone ? trimmed : `${trimmed}Z`);
}

export function sessionsUsedToday(results = []) {
  const start = Date.parse(utcDayStartISO());
  return results.filter((result) => {
    if (result.kind !== "practice") return false;
    const created = toUtcMillis(result.created_date);
    return Number.isFinite(created) && created >= start;
  }).length;
}