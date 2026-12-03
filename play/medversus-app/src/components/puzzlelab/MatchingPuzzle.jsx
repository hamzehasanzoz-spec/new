import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Link2, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function MatchingPuzzle({ puzzle, expired, onStopTimer, onScored, onFinish }) {
  const [links, setLinks] = useState({});
  const [selected, setSelected] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const done = useRef(false);

  const byId = Object.fromEntries(puzzle.pairs.map((pair) => [pair.id, pair]));

  const submit = () => {
    if (done.current) return;
    done.current = true;
    const correct = puzzle.pairs.filter((pair) => links[pair.id] === pair.id).length;
    setCorrectCount(correct);
    setSubmitted(true);
    setSelected(null);
    onStopTimer();
    onScored({ correct, total: puzzle.pairs.length });
  };

  useEffect(() => {
    if (expired) submit();
  }, [expired]);

  const link = (mechanismId) => {
    if (!selected || submitted) return;
    setLinks((previous) => {
      const next = { ...previous };
      Object.keys(next).forEach((drugId) => {
        if (next[drugId] === mechanismId) delete next[drugId];
      });
      next[selected] = mechanismId;
      return next;
    });
    setSelected(null);
  };

  const unlink = (drugId) => {
    if (submitted) return;
    setLinks((previous) => {
      const next = { ...previous };
      delete next[drugId];
      return next;
    });
  };

  if (submitted) {
    return (
      <div className="space-y-4">
        <div className="panel p-5 sm:p-6">
          <span className="label-mono">Review</span>
          <h2 className="mt-2 font-heading text-lg font-semibold tracking-tight">
            {correctCount} of {puzzle.pairs.length} matches correct
          </h2>
          {expired && <p className="mt-1 text-[12px] text-amber-300">Time ran out, so your matches were locked as they stood.</p>}
        </div>

        <div className="space-y-2.5">
          {puzzle.pairs.map((pair) => {
            const chosen = links[pair.id];
            const right = chosen === pair.id;
            return (
              <div key={pair.id} className="panel p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium">{pair.drug}</p>
                  {right ? (
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" strokeWidth={3} />
                  ) : (
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive" strokeWidth={3} />
                  )}
                </div>
                <p className="mt-1.5 text-[13px] text-primary">{pair.mechanism}</p>
                {!right && chosen && (
                  <p className="mt-1 text-[11px] text-muted-foreground">You matched: {byId[chosen]?.mechanism}</p>
                )}
                <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{pair.teaching}</p>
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
      <div className="flex items-center justify-between gap-2">
        <p className="label-mono">Tap a drug, then its mechanism</p>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          {Object.keys(links).length} of {puzzle.pairs.length} matched
        </span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          {puzzle.pairs.map((pair) => {
            const chosen = links[pair.id];
            return (
              <div
                key={pair.id}
                className={cn(
                  "rounded-xl border px-3.5 py-3 transition-colors",
                  selected === pair.id ? "border-primary/60 bg-primary/10" : "border-border/70 bg-card/40",
                )}
              >
                <button type="button" onClick={() => setSelected(selected === pair.id ? null : pair.id)} className="w-full text-left">
                  <span className="block text-[13px] font-medium">{pair.drug}</span>
                  <span className={cn("mt-0.5 block text-[11px]", chosen ? "text-primary" : "text-muted-foreground/70")}>
                    {chosen ? byId[chosen]?.mechanism : "Tap to select"}
                  </span>
                </button>
                {chosen && (
                  <button
                    type="button"
                    onClick={() => unlink(pair.id)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                    clear
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="space-y-2">
          {puzzle.mechanismOrder.map((mechanismId) => {
            const used = Object.values(links).includes(mechanismId);
            return (
              <button
                key={mechanismId}
                type="button"
                onClick={() => link(mechanismId)}
                disabled={!selected || used}
                className={cn(
                  "flex w-full items-start gap-2 rounded-xl border px-3.5 py-3 text-left text-[12.5px] leading-snug transition-colors",
                  used
                    ? "border-border/40 bg-card/20 text-muted-foreground/60"
                    : selected
                      ? "border-primary/35 bg-card/50 hover:border-primary/60 hover:bg-primary/10"
                      : "border-border/70 bg-card/40 text-muted-foreground",
                )}
              >
                <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {byId[mechanismId]?.mechanism}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={submit}
        disabled={Object.keys(links).length === 0}
        className="mt-4 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Lock in my matches
      </button>
    </div>
  );
}