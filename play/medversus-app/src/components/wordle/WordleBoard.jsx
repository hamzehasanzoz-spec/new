import { useState } from "react";
import { MAX_CLUES, WORDLE_BANK, gridFor } from "@/data/wordlePuzzles";
import { ClueList } from "@/components/wordle/ClueList";
import { GuessField } from "@/components/wordle/GuessField";
import { cn } from "@/lib/utils";

export function WordleBoard({ track, puzzle, submitting, error, onSubmit }) {
  const [guesses, setGuesses] = useState([]);
  const [notice, setNotice] = useState("");

  const options = WORDLE_BANK[track] ?? [];
  const revealed = Math.min(MAX_CLUES, guesses.length + 1);
  const exhausted = guesses.length >= MAX_CLUES;
  const colors = gridFor(track, puzzle.answer, guesses);

  const guess = (label) => {
    if (submitting || exhausted) return;
    if (guesses.includes(label)) {
      setNotice("You already tried that diagnosis.");
      return;
    }
    setNotice("");
    const next = [...guesses, label];
    setGuesses(next);
    if (label === puzzle.answer || next.length >= MAX_CLUES) onSubmit(next);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-primary">
            MedWordle #{puzzle.number}
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            {MAX_CLUES - guesses.length} guesses left
          </span>
        </div>
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">Name the diagnosis</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Clue {revealed} of {MAX_CLUES}. Every wrong guess unlocks the next clue.
        </p>
      </div>

      <div className="panel p-4 sm:p-5">
        <ClueList clues={puzzle.clues} revealed={revealed} />
      </div>

      {guesses.length > 0 && (
        <div className="panel p-4 sm:p-5">
          <p className="label-mono">Your guesses</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {guesses.map((label, index) => (
              <span
                key={label}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px]",
                  colors[index] === "🟩"
                    ? "border-primary/45 bg-primary/10 text-foreground"
                    : colors[index] === "🟨"
                      ? "border-amber-400/40 bg-amber-400/10 text-foreground/90"
                      : "border-border/70 bg-card/40 text-muted-foreground",
                )}
              >
                <span>{colors[index]}</span>
                {label}
              </span>
            ))}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            🟩 correct · 🟨 same problem area · 🟥 different area
          </p>
        </div>
      )}

      <div className="panel p-4 sm:p-5">
        <GuessField options={options} disabled={submitting || exhausted} onGuess={guess} />
        {(notice || error) && (
          <p className={cn("mt-3 text-[12px]", error ? "text-destructive" : "text-amber-300")}>{error || notice}</p>
        )}
        {submitting && <p className="mt-3 text-[12px] text-muted-foreground">Saving your result…</p>}
      </div>
    </div>
  );
}