import { boardFor, syncLeague } from "@/lib/leagueBoard.server";
import { tierMeta } from "@/lib/leagues";
import { computeXp } from "@/lib/scoring";

export function dayGap(from, to) {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

/**
 * Applies one finished session to the student's progression: streak, XP with its
 * bonuses, weekly league counter and the session record itself.
 */
export async function recordSession(
  db,
  profile,
  { kind, modeId, modeName, correct, total, elapsedSeconds = 0, localDate },
) {
  const gap = profile.last_played_date ? dayGap(profile.last_played_date, localDate) : null;
  let streak = 1;
  if (gap === 0) streak = Math.max(1, profile.streak || 1);
  else if (gap === 1) streak = (profile.streak || 0) + 1;

  const { state: league, patch: leaguePatch } = await syncLeague(db, profile);
  const earned = computeXp({ modeId, kind, correct, total, elapsedSeconds, streak });

  const weeklyXp = league.weeklyXp + earned.total;
  const totalXp = (profile.xp || 0) + earned.total;

  const updated = await db.entities.StudentProfile.update(profile.id, {
    ...leaguePatch,
    xp: totalXp,
    weekly_xp: weeklyXp,
    streak,
    best_streak: Math.max(profile.best_streak || 0, streak),
    last_played_date: localDate,
    week_start: league.weekStart,
  });

  await db.entities.GameResult.create({
    mode_id: modeId,
    mode_name: modeName,
    kind,
    track: profile.track,
    correct,
    total,
    xp: earned.total,
    played_on: localDate,
  });

  const board = await boardFor(db, profile, { ...league, weeklyXp });

  return {
    xp: earned.total,
    bonuses: { perfect: earned.perfect, speed: earned.speed, streak: earned.streak },
    correct,
    total,
    streak: updated?.streak ?? streak,
    bestStreak: updated?.best_streak ?? Math.max(profile.best_streak || 0, streak),
    totalXp,
    weeklyXp,
    rank: board.rank,
    tier: tierMeta(board.tier).label,
    tierId: board.tier,
    groupSize: board.groupSize,
    leagueMoved: board.moved,
  };
}