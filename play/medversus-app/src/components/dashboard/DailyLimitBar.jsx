import { Lock, Zap } from "lucide-react";
import { DAILY_LIMIT_MESSAGE, DAILY_SESSION_LIMIT } from "@/lib/dailyLimit";
import { cn } from "@/lib/utils";

export function DailyLimitBar({ used = 0, locked = false, onOpenSimulation }) {
  const remaining = Math.max(0, DAILY_SESSION_LIMIT - used);

  return (
    <div
      className={cn(
        "mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-4 py-3.5",
        locked ? "border-amber-400/30 bg-amber-400/[0.07]" : "border-border/70 bg-card/40",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
            locked ? "bg-amber-400/15 text-amber-300" : "bg-primary/10 text-primary",
          )}
        >
          {locked ? <Lock className="h-3.5 w-3.5" strokeWidth={2.2} /> : <Zap className="h-3.5 w-3.5" strokeWidth={2.2} />}
        </span>
        <div>
          <p className="text-[13px] font-medium">
            {locked ? "Mode sessions locked" : `${used} of ${DAILY_SESSION_LIMIT} mode sessions used today`}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
            {locked
              ? DAILY_LIMIT_MESSAGE
              : `${remaining} ${remaining === 1 ? "session" : "sessions"} left today · resets at midnight UTC.`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: DAILY_SESSION_LIMIT }).map((_, index) => (
            <span
              key={index}
              className={cn(
                "h-1.5 w-5 rounded-full transition-colors",
                index < used ? (locked ? "bg-amber-400/70" : "bg-primary") : "bg-border",
              )}
            />
          ))}
        </div>

        {locked && (
          <button
            type="button"
            onClick={onOpenSimulation}
            className="rounded-lg border border-border/80 px-3 py-1.5 text-[11px] font-medium transition-colors hover:border-primary/40 hover:text-primary"
          >
            Daily Full Simulation
          </button>
        )}
      </div>
    </div>
  );
}