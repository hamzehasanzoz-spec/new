import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, HeartPulse, X } from "lucide-react";
import { RAPID_STEP_SECONDS } from "@/data/triageCases";
import { ShiftClock } from "@/components/triage/ShiftClock";
import { cn } from "@/lib/utils";

export function RapidCase({ caseData, onScored, onContinue }) {
  const rapid = caseData.rapid;
  const patient = caseData.patients.find((item) => item.id === rapid.patientId);
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(RAPID_STEP_SECONDS);
  const [choice, setChoice] = useState(null);
  const [stepPoints, setStepPoints] = useState(0);
  const [phase, setPhase] = useState("deciding");
  const totals = useRef({ correct: 0, total: 0 });
  const resolvedStep = useRef(-1);
  const submitted = useRef(false);

  const step = rapid.steps[stepIndex];

  useEffect(() => {
    if (phase !== "deciding") return undefined;
    const id = setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [phase, stepIndex]);

  const resolve = (optionId) => {
    if (resolvedStep.current === stepIndex) return;
    resolvedStep.current = stepIndex;
    const correct = optionId === step.answer;
    const points = correct ? (secondsLeft >= 10 ? 2 : 1) : 0;
    totals.current = { correct: totals.current.correct + points, total: totals.current.total + 2 };
    setChoice(optionId);
    setStepPoints(points);
    setPhase("feedback");
  };

  useEffect(() => {
    if (phase === "deciding" && secondsLeft === 0) resolve(null);
  }, [secondsLeft, phase]);

  const next = () => {
    if (stepIndex + 1 >= rapid.steps.length) {
      if (submitted.current) return;
      submitted.current = true;
      onScored(totals.current);
      onContinue();
      return;
    }
    setStepIndex((value) => value + 1);
    setSecondsLeft(RAPID_STEP_SECONDS);
    setChoice(null);
    setStepPoints(0);
    setPhase("deciding");
  };

  const answered = phase === "feedback";
  const correct = choice === step.answer;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-destructive">
            <HeartPulse className="h-3 w-3" />
            Rapid case
          </span>
          <ShiftClock secondsLeft={secondsLeft} totalSeconds={RAPID_STEP_SECONDS} label="to decide" />
        </div>
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">
          {patient?.bed} is deteriorating
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{rapid.intro}</p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {rapid.steps.map((item, index) => {
            const done = index < stepIndex || (index === stepIndex && answered);
            return (
              <span
                key={item.id}
                className={cn(
                  "flex h-7 items-center gap-1.5 rounded-full border px-3 font-mono text-[9px] uppercase tracking-[0.16em]",
                  done
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : index === stepIndex
                      ? "border-primary/40 bg-card text-foreground"
                      : "border-border/60 bg-card/40 text-muted-foreground",
                )}
              >
                {done && <Check className="h-3 w-3" strokeWidth={2.6} />}
                {item.label}
              </span>
            );
          })}
        </div>
      </div>

      <div className="panel p-5 sm:p-6">
        <p className="label-mono">
          Step {stepIndex + 1} of {rapid.steps.length} · {step.label}
        </p>
        <p className="mt-2 text-[15px] font-medium leading-snug">{step.prompt}</p>

        <div className="mt-4 space-y-2.5">
          {step.options.map((option) => {
            const chosen = choice === option.id;
            const isAnswer = option.id === step.answer;
            return (
              <button
                key={option.id}
                type="button"
                disabled={answered}
                onClick={() => resolve(option.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-[13px] leading-snug transition-colors",
                  answered
                    ? isAnswer
                      ? "border-primary/50 bg-primary/10"
                      : chosen
                        ? "border-destructive/40 bg-destructive/10"
                        : "border-border/50 bg-card/40 text-muted-foreground"
                    : "border-border/70 bg-card/40 hover:border-primary/35 hover:bg-card",
                )}
              >
                <span className="min-w-0 flex-1">{option.text}</span>
                {answered && isAnswer && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />}
                {answered && chosen && !isAnswer && (
                  <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-destructive" strokeWidth={3} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {answered && (
        <div className="panel p-5 sm:p-6">
          <p
            className={cn(
              "label-mono",
              stepPoints === 2 ? "text-primary" : stepPoints === 1 ? "text-amber-300" : "text-destructive",
            )}
          >
            {stepPoints === 2
              ? "Correct · +2 points"
              : stepPoints === 1
                ? "Correct, but slow · +1 point"
                : choice === null
                  ? "Time out · 0 points"
                  : "Incorrect · 0 points"}
          </p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{step.rationale}</p>
          <button
            type="button"
            onClick={next}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            {stepIndex + 1 >= rapid.steps.length ? "Close the shift" : `Next · ${rapid.steps[stepIndex + 1].label}`}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}