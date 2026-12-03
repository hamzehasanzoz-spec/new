import { ArrowUpRight, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export function ModeCard({ mode, onStart, delay = 0, locked = false }) {
  const Icon = mode.icon;

  return (
    <button
      type="button"
      onClick={onStart}
      disabled={locked}
      aria-disabled={locked}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        "group animate-rise relative flex h-full flex-col overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
        locked
          ? "cursor-not-allowed border-border/50 bg-card/30 opacity-60"
          : "border-border/70 bg-card/60 hover:-translate-y-1 hover:border-primary/40 hover:bg-card hover:shadow-[0_26px_60px_-34px_hsl(172_68%_45%_/_0.75)]",
      )}
    >
      {!locked && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      )}

      <div className="flex items-start justify-between">
        <span
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
            locked
              ? "border-border/60 bg-secondary/40 text-muted-foreground"
              : "border-primary/20 bg-primary/10 text-primary group-hover:bg-primary/15",
          )}
        >
          <Icon className="h-5 w-5" strokeWidth={1.7} />
        </span>
        {locked ? (
          <Lock className="h-4 w-4 text-muted-foreground/70" strokeWidth={2} />
        ) : (
          <ArrowUpRight className="h-4 w-4 text-muted-foreground/40 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
        )}
      </div>

      <h3 className="mt-5 font-heading text-[17px] font-semibold tracking-tight">{mode.name}</h3>
      <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{mode.tagline}</p>

      <div className="mt-auto flex items-center gap-2.5 pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        {locked ? (
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3 w-3" strokeWidth={2} />
            Locked for today
          </span>
        ) : (
          <>
            <span>
              {mode.questionCount} {mode.unit || "questions"}
            </span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>{mode.minutes} min</span>
          </>
        )}
      </div>
    </button>
  );
}