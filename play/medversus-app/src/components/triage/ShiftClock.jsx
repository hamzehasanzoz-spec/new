import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export function ShiftClock({ secondsLeft, totalSeconds, label }) {
  const ratio = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0;
  const low = secondsLeft <= Math.max(5, Math.round(totalSeconds * 0.25));
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs tabular-nums",
          low
            ? "border-destructive/45 bg-destructive/10 text-destructive"
            : "border-border/70 bg-card/60 text-foreground/85",
        )}
      >
        <Clock className="h-3.5 w-3.5" />
        {minutes}:{String(seconds).padStart(2, "0")}
      </span>
      <div className="h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-secondary">
        <div
          className={cn("h-full rounded-full transition-all duration-1000 ease-linear", low ? "bg-destructive" : "bg-primary")}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
      {label && <span className="label-mono hidden sm:inline">{label}</span>}
    </div>
  );
}