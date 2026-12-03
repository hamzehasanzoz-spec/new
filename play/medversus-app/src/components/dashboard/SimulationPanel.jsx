import { ArrowRight, Check, Clock, Flame, Target } from "lucide-react";
import { SIMULATION } from "@/data/modes";

export function SimulationPanel({ completedToday, onStart }) {
  return (
    <section className="animate-rise relative overflow-hidden rounded-[1.5rem] border border-primary/25 bg-gradient-to-br from-primary/[0.16] via-card/70 to-card/40">
      <div className="pointer-events-none absolute inset-0 grid-hairline opacity-[0.35]" />
      <div className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-primary/20 blur-[90px] animate-sheen" />

      <div className="relative flex flex-col gap-8 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-primary">
            <Flame className="h-3 w-3" strokeWidth={2.2} />
            One attempt per day
          </span>

          <h2 className="mt-5 font-heading text-[26px] font-semibold leading-tight tracking-tight sm:text-[32px]">
            Daily Full Simulation
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            One complex case a day, unlocked at midnight UTC. You decide, order tests, wait for results and submit a
            final diagnosis and plan. It stays open for 24 hours, so you can leave and come back.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-primary/80" strokeWidth={2} />
              {SIMULATION.decisionPoints} decisions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-primary/80" strokeWidth={2} />
              Open for 24 hours
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-primary/80" strokeWidth={2} />
              {SIMULATION.xp} XP
            </span>
          </div>
        </div>

        <div className="w-full shrink-0 rounded-2xl border border-border/70 bg-background/60 p-5 backdrop-blur-sm lg:w-[290px]">
          <p className="label-mono">Today&apos;s status</p>
          <div className="mt-3 flex items-center gap-2">
            {completedToday ? (
              <>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary">
                  <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                </span>
                <p className="text-sm font-medium">Completed for today</p>
              </>
            ) : (
              <>
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                <p className="text-sm font-medium">Unopened</p>
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {completedToday
              ? "Resets at midnight. Come back tomorrow to keep the streak alive."
              : "Not started yet. It stays available until midnight."}
          </p>

          <button
            type="button"
            onClick={onStart}
            disabled={completedToday}
            className="group mt-5 flex w-full items-center justify-between rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground"
          >
            {completedToday ? "Review tomorrow" : "Start simulation"}
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </section>
  );
}