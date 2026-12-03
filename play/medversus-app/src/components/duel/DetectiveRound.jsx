import { useRef, useState } from "react";
import { ArrowRight, Check, Lock, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function DetectiveRound({ caseData, onScored, onContinue }) {
  const detective = caseData.detective;
  const [revealed, setRevealed] = useState(1);
  const [ruledOut, setRuledOut] = useState([]);
  const [outcome, setOutcome] = useState(null);
  const resolved = useRef(false);

  const guess = (id) => {
    if (resolved.current) return;

    if (id === detective.answer) {
      const points = 6 - revealed;
      resolved.current = true;
      setOutcome({ solved: true, points, id });
      setRevealed(detective.clues.length);
      onScored({ correct: points, total: 5 });
      return;
    }

    if (revealed < detective.clues.length) {
      setRuledOut((previous) => [...previous, id]);
      setRevealed((value) => value + 1);
      return;
    }

    resolved.current = true;
    setOutcome({ solved: false, points: 0, id });
    onScored({ correct: 0, total: 5 });
  };

  const sealed = detective.clues.length - revealed;

  return (
    <div className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <span className="label-mono">Phase 2 · The detective</span>
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">{detective.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{detective.intro}</p>
      </div>

      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="label-mono">The clues</p>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            {revealed} of {detective.clues.length} opened
          </span>
        </div>

        <ol className="mt-3 space-y-2.5">
          {detective.clues.slice(0, revealed).map((clue, index) => (
            <li key={clue} className="rounded-xl border border-border/70 bg-card/40 px-4 py-3">
              <p className="label-mono text-[8px]">Clue {index + 1}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-foreground/85">{clue}</p>
            </li>
          ))}
          {Array.from({ length: sealed }).map((_, index) => (
            <li
              key={`sealed-${index}`}
              className="flex items-center gap-2 rounded-xl border border-dashed border-border/60 px-4 py-3 text-[11px] text-muted-foreground"
            >
              <Lock className="h-3 w-3" />
              Clue {revealed + index + 1} is sealed
            </li>
          ))}
        </ol>
      </div>

      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="label-mono">Your call</p>
          {!outcome && (
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-primary">
              {6 - revealed} points on offer
            </span>
          )}
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {detective.suspects.map((suspect) => {
            const isRuledOut = ruledOut.includes(suspect.id);
            const isAnswer = outcome && suspect.id === detective.answer;
            const isMissed = outcome && !outcome.solved && suspect.id === outcome.id;
            return (
              <button
                key={suspect.id}
                type="button"
                disabled={Boolean(outcome) || isRuledOut}
                onClick={() => guess(suspect.id)}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                  isAnswer
                    ? "border-primary/50 bg-primary/10 text-foreground"
                    : isMissed
                      ? "border-destructive/40 bg-destructive/10 text-muted-foreground"
                      : isRuledOut
                        ? "border-border/40 bg-card/20 text-muted-foreground line-through"
                        : "border-border/70 bg-card/40 hover:border-primary/35 hover:bg-card",
                )}
              >
                {suspect.label}
                {isAnswer && <Check className="h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />}
                {isMissed && <X className="h-3.5 w-3.5 shrink-0 text-destructive" strokeWidth={3} />}
              </button>
            );
          })}
        </div>
      </div>

      {outcome && (
        <div className="panel p-5 sm:p-6">
          <p className={cn("label-mono", outcome.solved ? "text-primary" : "text-amber-300")}>
            {outcome.solved ? `Solved with ${outcome.points} points` : "The trail went cold"}
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{detective.explanation}</p>
          <button
            type="button"
            onClick={onContinue}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            Rank the differential
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}