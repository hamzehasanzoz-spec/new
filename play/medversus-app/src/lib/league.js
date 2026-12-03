export const LEAGUE_SIZE = 30;

const TIERS = [
  { name: "Bronze", min: 0 },
  { name: "Silver", min: 1500 },
  { name: "Gold", min: 4000 },
  { name: "Platinum", min: 8000 },
  { name: "Diamond", min: 15000 },
];

// Weekly standing inside a 30-student league, driven by the XP earned this week.
export function leagueRank(weeklyXp = 0) {
  const rank = 21 - Math.floor((weeklyXp || 0) / 20);
  return Math.min(LEAGUE_SIZE, Math.max(1, rank));
}

export function leagueTier(totalXp = 0) {
  let index = 0;
  TIERS.forEach((tier, i) => {
    if (totalXp >= tier.min) index = i;
  });

  const tier = TIERS[index];
  const next = TIERS[index + 1];
  const progress = next ? Math.min(1, (totalXp - tier.min) / (next.min - tier.min)) : 1;
  const division = next ? 3 - Math.min(2, Math.floor(progress * 3)) : 1;

  return {
    name: tier.name,
    label: `${tier.name} ${["I", "II", "III"][division - 1]}`,
    progress,
    nextAt: next ? next.min : null,
  };
}

export function todayLocal() {
  return new Date().toLocaleDateString("en-CA");
}