export const XP_PER_CORRECT = 10;

// Par time per mode, in seconds. Speed bonuses are measured against it.
export const PAR_SECONDS = {
  rapid: 300,
  cases: 720,
  labs: 480,
  dose: 600,
  safety: 420,
  triage: 900,
  escape: 600,
  prescription: 600,
  differential: 900,
  "night-shift": 480,
  "puzzle-lab": 300,
  "daily-simulation": 720,
};

export function speedBonus(elapsedSeconds = 0, parSeconds = 0) {
  if (!elapsedSeconds || !parSeconds) return 0;
  const ratio = elapsedSeconds / parSeconds;
  if (ratio <= 0.6) return 25;
  if (ratio <= 0.85) return 15;
  if (ratio <= 1.1) return 8;
  return 0;
}

export function streakBonus(streak = 0) {
  return Math.min(30, Math.max(0, streak) * 3);
}

/**
 * XP = one award per correct decision, plus a perfect-session bonus,
 * a speed bonus against the mode's par time, and a streak bonus.
 */
export function computeXp({ modeId, kind, correct, total, elapsedSeconds = 0, streak = 0 }) {
  const multiplier = kind === "simulation" ? 1.5 : 1;
  const base = modeId === "escape" ? correct * 25 : Math.round(correct * XP_PER_CORRECT * multiplier);
  const perfect =
    total > 0 && correct === total ? (modeId === "escape" ? 50 : kind === "simulation" ? 30 : 20) : 0;
  const speed = speedBonus(elapsedSeconds, PAR_SECONDS[modeId] ?? 0);
  const streakXp = streakBonus(streak);

  return { base, perfect, speed, streak: streakXp, total: base + perfect + speed + streakXp };
}