import { useEffect, useState } from "react";
import { ArrowRight, Check, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function QuizRunner({ questions, secondsPerQuestion = 0, onComplete }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(secondsPerQuestion);

  const question = questions[index];
  const revealed = selected !== null;
  const isLast = index === questions.length - 1;

  useEffect(() => {
    if (!secondsPerQuestion || revealed) return;
    if (secondsLeft <= 0) {
      setSelected(-1);
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft, revealed, secondsPerQuestion]);

  if (!question) return null;

  const choose = (optionIndex) => {
    if (revealed) return;
    setSelected(optionIndex);
    if (optionIndex === question.answer) setCorrectCount((count) => count + 1);
  };

  const next = () => {
    if (isLast) {
      onComplete({ correct: correctCount, total: questions.length });
      return;
    }
    setIndex(index + 1);
    setSelected(null);
    setSecondsLeft(secondsPerQuestion);
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center justify-between gap-4">
          <p className="label-mono">
            Question {index + 1} of {questions.length}
          </p>
          {secondsPerQuestion > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[11px] tabular-nums",
                secondsLeft <= 5 && !revealed
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : "border-border/70 bg-card/60 text-muted-foreground",
              )}
            >
              <Clock className="h-3 w-3" />
              {revealed ? "—" : `${secondsLeft}s`}
            </span>
          )}
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{ width: `${((index + (revealed ? 1 : 0)) / questions.length) * 100}%` }}
          />
        </div>
      </div>

      <div>
        <h2 className="font-heading text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{question.prompt}</h2>
        <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
          {question.source || "From core medical database"}
        </p>
      </div>

      <div className="grid gap-2.5">
        {question.options.map((option, optionIndex) => {
          const isAnswer = optionIndex === question.answer;
          const isPicked = optionIndex === selected;
          const state = !revealed ? "idle" : isAnswer ? "correct" : isPicked ? "wrong" : "muted";

          return (
            <button
              key={option}
              type="button"
              onClick={() => choose(optionIndex)}
              disabled={revealed}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-4 py-3.5 text-left text-sm transition-all duration-200",
                state === "idle" && "border-border/70 bg-card/50 hover:border-primary/40 hover:bg-card",
                state === "correct" && "border-primary/50 bg-primary/10 text-foreground",
                state === "wrong" && "border-destructive/50 bg-destructive/10 text-foreground",
                state === "muted" && "border-border/50 bg-card/30 text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] uppercase",
                  state === "correct" && "border-primary/50 bg-primary text-primary-foreground",
                  state === "wrong" && "border-destructive/50 bg-destructive text-destructive-foreground",
                  (state === "idle" || state === "muted") && "border-border/80 text-muted-foreground",
                )}
              >
                {state === "correct" ? (
                  <Check className="h-3 w-3" strokeWidth={3} />
                ) : state === "wrong" ? (
                  <X className="h-3 w-3" strokeWidth={3} />
                ) : (
                  String.fromCharCode(65 + optionIndex)
                )}
              </span>
              <span className="leading-snug">{option}</span>
            </button>
          );
        })}
      </div>

      {revealed && (
        <div className="animate-rise rounded-xl border border-border/70 bg-card/60 p-4">
          <p className="label-mono">{selected === question.answer ? "Correct" : selected === -1 ? "Time out" : "Not quite"}</p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{question.explanation}</p>
        </div>
      )}

      <button
        type="button"
        onClick={next}
        disabled={!revealed}
        className="group flex w-full items-center justify-between rounded-xl bg-primary px-5 py-3.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground sm:w-auto sm:gap-8"
      >
        {isLast ? "See result" : "Next question"}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </button>
    </div>
  );
}