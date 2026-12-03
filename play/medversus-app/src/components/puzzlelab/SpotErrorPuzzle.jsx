import { useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function SpotErrorPuzzle({ puzzle, expired, onStopTimer, onScored, onFinish }) {
  const [picked, setPicked] = useState([]);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const done = useRef(false);

  const errorIds = puzzle.lines.filter((line) => line.isError).map((line) => line.id);

  const submit = () => {
    if (done.current) return;
    done.current = true;
    const hits = picked.filter((id) => errorIds.includes(id)).length;
    const falseAlarms = picked.length - hits;
    const correct = Math.max(0, hits - falseAlarms);
    setScore({ hits, falseAlarms, correct });
    setSubmitted(true);
    onStopTimer();
    onScored({ correct, total: errorIds.length });
  };

  useEffect(() => {
    if (expired) submit();
  }, [expired]);

  const toggle = (id) => {
    if (submitted) return;
    setPicked((previous) => {
      if (previous.includes(id)) return previous.filter((item) => item !== id);
      if (previous.length >= errorIds.length) return previous;
      return [...previous, id];
    });
  };

  if (submitted) {
    return (
      <div className="space-y-4">
        <div className="panel p-5 sm:p-6">
          <span className="label-mono">Review</span>
          <h2 className="mt-2 font-heading text-lg font-semibold tracking-tight">
            {score.hits} of {errorIds.length} errors caught
            {score.falseAlarms > 0 ? ` · ${score.falseAlarms} false alarm${score.falseAlarms > 1 ? "s" : ""}` : ""}
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">{score.correct} points scored, one per correct catch, minus one per false alarm.</p>
          {expired && <p className="mt-1 text-[12px] text-amber-300">Time ran out, so your selection was locked as it stood.</p>}
        </div>

        <div className="space-y-2.5">
          {puzzle.lines.map((line) => {
            const chosen = picked.includes(line.id);
            const missed = line.isError && !chosen;
            const falseAlarm = !line.isError && chosen;
            return (
              <div
                key={line.id}
                className={cn(
                  "panel p-4 sm:p-5",
                  line.isError ? "border-destructive/40" : falseAlarm ? "border-amber-400/40" : "",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[13px] leading-snug">{line.text}</p>
                  {line.isError ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-destructive">
                      <AlertTriangle className="h-2.5 w-2.5" />
                      error
                    </span>
                  ) : (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={3} />
                  )}
                </div>
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {missed ? "You missed this one." : falseAlarm ? "You flagged this, but it is correct." : chosen ? "Caught." : "Correctly left alone."}
                </p>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">{line.teaching}</p>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onFinish}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Finish the lab
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label-mono">Select the {errorIds.length} errors</p>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          {picked.length} of {errorIds.length} selected
        </span>
      </div>

      <p className="mt-2 text-[13px] font-medium">{puzzle.planTitle}</p>

      <div className="mt-3 space-y-2">
        {puzzle.lines.map((line) => {
          const chosen = picked.includes(line.id);
          return (
            <button
              key={line.id}
              type="button"
              onClick={() => toggle(line.id)}
              className={cn(
                "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-[13px] leading-snug transition-colors",
                chosen
                  ? "border-destructive/45 bg-destructive/10"
                  : "border-border/70 bg-card/40 hover:border-primary/35 hover:bg-card",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                  chosen ? "border-destructive bg-destructive text-destructive-foreground" : "border-border",
                )}
              >
                {chosen && <X className="h-3 w-3" strokeWidth={3} />}
              </span>
              {line.text}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={submit}
        disabled={picked.length !== errorIds.length}
        className="mt-4 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Lock in my {errorIds.length} picks
      </button>
    </div>
  );
}