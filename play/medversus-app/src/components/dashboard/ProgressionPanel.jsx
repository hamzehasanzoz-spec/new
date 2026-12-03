import { ArrowDown, ArrowUp, Flame, ShieldCheck, Trophy } from "lucide-react";
import { useStudent } from "@/lib/StudentContext";
import { DEMOTION_SPOTS, MIN_TIER_SIZE, PROMOTION_SPOTS, tierMeta, weekLabel } from "@/lib/leagues";
import { cn } from "@/lib/utils";

export function ProgressionPanel({ board, loading }) {
  const { profile } = useStudent();
  const tier = tierMeta(board?.tier || profile?.league_tier);
  const streak = profile?.streak || 0;
  const best = profile?.best_streak || 0;
  const groupSize = board?.groupSize ?? 0;
  const rank = board?.rank ?? 0;
  const canMove = groupSize >= MIN_TIER_SIZE;

  const zone = !canMove
    ? "steady"
    : rank <= PROMOTION_SPOTS
      ? "promotion"
      : rank > groupSize - DEMOTION_SPOTS
        ? "demotion"
        : "safe";

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 px-5 py-4 sm:px-6">
        <div>
          <p className="label-mono">Progression</p>
          <h2 className="mt-1 flex items-center gap-2 font-heading text-lg font-semibold tracking-tight">
            {tier.label} league
            <span className={cn("rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em]", tier.badge)}>
              {tier.label}
            </span>
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          {board ? weekLabel(board.weekStart) : "this week"}
        </span>
      </div>

      {board?.moved && (
        <div
          className={cn(
            "border-b border-border/60 px-5 py-2.5 text-[12px] sm:px-6",
            board.moved === "promoted" ? "bg-primary/10 text-primary" : "bg-amber-400/10 text-amber-300",
          )}
        >
          {board.moved === "promoted"
            ? `You were promoted into the ${tier.label} league this week.`
            : `You were demoted into the ${tier.label} league. Win your week to climb back.`}
        </div>
      )}

      <div className="grid gap-px bg-border/50 sm:grid-cols-3">
        <div className="bg-card/60 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <Flame className="h-3.5 w-3.5 text-amber-300" strokeWidth={2.2} />
            <span className="label-mono">Streak</span>
          </div>
          <p className="mt-2 font-heading text-2xl font-semibold leading-none">
            {streak}
            <span className="ml-1 text-xs font-normal text-muted-foreground">days</span>
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">Best {best} · one session keeps it alive</p>
        </div>

        <div className="bg-card/60 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <Trophy className="h-3.5 w-3.5 text-primary" strokeWidth={2.2} />
            <span className="label-mono">Weekly XP</span>
          </div>
          <p className="mt-2 font-heading text-2xl font-semibold leading-none">
            {(board?.weeklyXp ?? profile?.weekly_xp ?? 0).toLocaleString("en-US")}
          </p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">Correct answers, speed, streak and perfect runs</p>
        </div>

        <div className="bg-card/60 px-5 py-4">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-300" strokeWidth={2.2} />
            <span className="label-mono">Rank</span>
          </div>
          <p className="mt-2 font-heading text-2xl font-semibold leading-none">
            {loading ? "—" : `#${rank}`}
            <span className="ml-1 text-xs font-normal text-muted-foreground">
              {board ? `of ${groupSize}` : ""}
            </span>
          </p>
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px]">
            {zone === "promotion" && (
              <span className="inline-flex items-center gap-1 text-primary">
                <ArrowUp className="h-3 w-3" strokeWidth={3} /> Promotion zone
              </span>
            )}
            {zone === "demotion" && (
              <span className="inline-flex items-center gap-1 text-amber-300">
                <ArrowDown className="h-3 w-3" strokeWidth={3} /> Demotion zone
              </span>
            )}
            {zone === "safe" && <span className="text-muted-foreground">Safe for now</span>}
            {zone === "steady" && (
              <span className="text-muted-foreground">Tiers move at {MIN_TIER_SIZE} students</span>
            )}
          </p>
        </div>
      </div>

      <div className="px-3 py-3 sm:px-4">
        {board?.entries?.length ? (
          <ul className="space-y-1">
            {board.entries.map((entry) => (
              <li
                key={`${entry.rank}-${entry.name}`}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-2.5 py-2 text-[13px]",
                  entry.isYou ? "bg-primary/10 text-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "w-6 shrink-0 font-mono text-[11px]",
                    entry.rank <= PROMOTION_SPOTS && canMove ? "text-primary" : "",
                  )}
                >
                  {entry.rank}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {entry.name}
                  {entry.isYou && <span className="ml-1.5 text-[10px] uppercase tracking-[0.12em] text-primary">you</span>}
                </span>
                <span className="shrink-0 font-mono text-[11px]">{entry.xp.toLocaleString("en-US")} XP</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-2 py-4 text-[12px] text-muted-foreground">
            {loading ? "Loading the standings…" : "No standings yet. Finish a session to open the board."}
          </p>
        )}
      </div>

      <p className="border-t border-border/60 px-5 py-3 text-[11px] leading-relaxed text-muted-foreground sm:px-6">
        Top {PROMOTION_SPOTS} promote, bottom {DEMOTION_SPOTS} demote when the week resets on Monday. Boards show display
        name and score only.
      </p>
    </section>
  );
}