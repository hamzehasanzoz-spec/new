import {
  DEMOTION_SPOTS,
  MIN_TIER_SIZE,
  PROMOTION_SPOTS,
  moveTier,
  shiftWeek,
  weekStartOf,
  xpForWeek,
} from "@/lib/leagues";

const PEER_LIMIT = 500;
const BOARD_ROWS = 10;

function displayName(profile) {
  return (profile.display_name || "").trim() || "Student";
}

/**
 * Works out the league state a profile should be in for the current week:
 * records the finished week, then applies promotion/demotion once per week.
 * Returns the state plus the fields the caller still has to persist.
 */
export async function syncLeague(db, profile) {
  const today = new Date().toISOString().slice(0, 10);
  const currentWeek = weekStartOf(today);
  const previousWeek = shiftWeek(currentWeek, -7);

  const state = {
    tier: profile.league_tier || "bronze",
    weekStart: profile.week_start || currentWeek,
    weeklyXp: profile.weekly_xp || 0,
    lastWeekXp: profile.last_week_xp ?? null,
    lastWeekStart: profile.last_week_start ?? null,
    settledWeek: profile.settled_week ?? null,
    moved: null,
  };
  const patch = {};

  if (!profile.week_start) {
    patch.week_start = currentWeek;
  } else if (profile.week_start !== currentWeek) {
    state.lastWeekXp = profile.weekly_xp || 0;
    state.lastWeekStart = profile.week_start;
    state.weeklyXp = 0;
    state.weekStart = currentWeek;
    patch.last_week_xp = state.lastWeekXp;
    patch.last_week_start = state.lastWeekStart;
    patch.weekly_xp = 0;
    patch.week_start = currentWeek;
  }

  const canSettle =
    state.settledWeek !== currentWeek && state.lastWeekStart === previousWeek && state.lastWeekXp !== null;

  if (canSettle) {
    const peers = await db.asServiceRole.entities.StudentProfile.filter(
      { track: profile.track },
      { limit: PEER_LIMIT },
    );
    const rows = (peers.items ?? [])
      .filter((peer) => (peer.league_tier || "bronze") === state.tier)
      .map((peer) => (peer.id === profile.id ? state.lastWeekXp : xpForWeek(peer, previousWeek)))
      .filter((xp) => xp !== null);

    if (rows.length >= MIN_TIER_SIZE) {
      const rank = 1 + rows.filter((xp) => xp > state.lastWeekXp).length;
      const nextTier =
        rank <= PROMOTION_SPOTS
          ? moveTier(state.tier, 1)
          : rank > rows.length - DEMOTION_SPOTS
            ? moveTier(state.tier, -1)
            : state.tier;

      if (nextTier !== state.tier) {
        state.moved = nextTier === moveTier(state.tier, 1) ? "promoted" : "demoted";
        state.tier = nextTier;
        patch.league_tier = nextTier;
      }
    }

    state.settledWeek = currentWeek;
    patch.settled_week = currentWeek;
  }

  return { state, patch };
}

/**
 * The caller's tier board for the current week: display name and score only.
 */
export async function boardFor(db, profile, state) {
  const currentWeek = state.weekStart || weekStartOf(new Date().toISOString().slice(0, 10));
  const peers = await db.asServiceRole.entities.StudentProfile.filter(
    { track: profile.track },
    { limit: PEER_LIMIT },
  );

  const rows = (peers.items ?? [])
    .filter((peer) => (peer.league_tier || "bronze") === state.tier)
    .map((peer) => ({
      name: displayName(peer),
      xp: peer.id === profile.id ? state.weeklyXp || 0 : xpForWeek(peer, currentWeek) ?? 0,
      isYou: peer.id === profile.id,
    }))
    .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));

  const youIndex = rows.findIndex((row) => row.isYou);
  if (youIndex === -1) {
    rows.push({ name: displayName(profile), xp: state.weeklyXp || 0, isYou: true });
  }

  const rank = rows.findIndex((row) => row.isYou) + 1;
  const entries = rows.slice(0, BOARD_ROWS).map((row, index) => ({ ...row, rank: index + 1 }));

  if (rank > BOARD_ROWS) {
    entries.push({ ...rows[rank - 1], rank });
  }

  return {
    tier: state.tier,
    rank,
    groupSize: rows.length,
    weeklyXp: state.weeklyXp || 0,
    weekStart: currentWeek,
    moved: state.moved,
    entries,
  };
}