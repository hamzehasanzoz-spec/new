import { Clock, ListChecks } from "lucide-react";
import { DECISION_COUNT } from "@/data/simulationCase";
import { cn } from "@/lib/utils";

function remainingLabel(ms) {
  if (ms <= 0) return "Window closed";
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m left`;
  const seconds = total % 60;
  return `${minutes}m ${seconds.toString().padStart(2, "0")}s left`;
}

export function SimulationHeader({ caseData, run, now, decisionsMade }) {
  const remaining = Date.parse(run.expires_at) - now;

  return (
    <header className="panel animate-rise p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.18em] text-primary">
          Daily Full Simulation · {run.case_date}
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em]",
            remaining > 0
              ? "border-border/70 bg-card/60 text-muted-foreground"
              : "border-destructive/40 bg-destructive/10 text-destructive",
          )}
        >
          <Clock className="h-3 w-3" />
          {remainingLabel(remaining)}
        </span>
      </div>

      <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight sm:text-[1.9rem]">{caseData.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{caseData.subtitle}</p>

      <div className="mt-4 flex items-center gap-2">
        <ListChecks className="h-3.5 w-3.5 text-primary" />
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
          {decisionsMade} of {DECISION_COUNT} decisions made
        </span>
      </div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${Math.min(100, (decisionsMade / DECISION_COUNT) * 100)}%` }}
        />
      </div>
    </header>
  );
}