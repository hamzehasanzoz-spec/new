import { useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function PuzzleCard({ puzzle, index, total, onSolved, onAdvance }) {
  const [solvedHere, setSolvedHere] = useState(false);
  const [wrong, setWrong] = useState([]);

  const choose = (optionIndex) => {
    if (solvedHere || wrong.includes(optionIndex)) return;
    if (optionIndex === puzzle.answer) {
      setSolvedHere(true);
      onSolved();
    } else {
      setWrong((previous) => [...previous, optionIndex]);
    }
  };

  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="label-mono">{puzzle.type}</span>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          Puzzle {index + 1} of {total}
        </span>
      </div>

      <h2 className="mt-4 font-heading text-lg font-semibold leading-snug tracking-tight">{puzzle.prompt}</h2>

      <div className="mt-5 space-y-2.5">
        {puzzle.options.map((option, optionIndex) => {
          const isCorrect = solvedHere && optionIndex === puzzle.answer;
          const isWrong = wrong.includes(optionIndex);
          return (
            <button
              key={option}
              type="button"
              onClick={() => choose(optionIndex)}
              disabled={solvedHere}
              className={cn(
                "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                isCorrect
                  ? "border-primary/50 bg-primary/10 text-foreground"
                  : isWrong
                    ? "border-destructive/40 bg-destructive/5 text-muted-foreground line-through"
                    : solvedHere
                      ? "border-border/50 bg-card/40 text-muted-foreground"
                      : "border-border/70 bg-card/40 hover:border-primary/40 hover:bg-card",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                  isCorrect
                    ? "border-primary bg-primary text-primary-foreground"
                    : isWrong
                      ? "border-destructive/60 text-destructive"
                      : "border-border",
                )}
              >
                {isCorrect && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                {isWrong && <X className="h-2.5 w-2.5" strokeWidth={3} />}
              </span>
              {option}
            </button>
          );
        })}
      </div>

      {solvedHere && (
        <div className="mt-5 rounded-xl border border-primary/25 bg-primary/[0.07] p-4">
          <p className="label-mono text-primary">Puzzle solved</p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{puzzle.explanation}</p>
          {index + 1 < total && (
            <button
              type="button"
              onClick={onAdvance}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              Unlock the next puzzle
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {!solvedHere && wrong.length > 0 && (
        <p className="mt-4 text-xs text-destructive">Not quite. That path does not open the door, try another answer.</p>
      )}
    </div>
  );
}