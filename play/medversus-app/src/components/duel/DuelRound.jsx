import { useState } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function DuelRound({ caseData, onScored, onContinue }) {
  const duel = caseData.duel;
  const discriminating = duel.findings.find((item) => item.answer);
  const [diagnosis, setDiagnosis] = useState(null);
  const [finding, setFinding] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    setSubmitted(true);
    onScored({
      correct: (diagnosis === duel.answer ? 1 : 0) + (finding === discriminating.id ? 1 : 0),
      total: 2,
    });
  };

  return (
    <div className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <span className="label-mono">Phase 1 · The duel</span>
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">{duel.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{duel.vignette}</p>
      </div>

      <div className="panel p-5 sm:p-6">
        <p className="label-mono">Which diagnosis fits better?</p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {duel.diagnoses.map((option) => {
            const chosen = diagnosis === option.id;
            const isAnswer = option.id === duel.answer;
            return (
              <button
                key={option.id}
                type="button"
                disabled={submitted}
                onClick={() => setDiagnosis(option.id)}
                className={cn(
                  "rounded-xl border px-4 py-3 text-left transition-colors",
                  submitted
                    ? isAnswer
                      ? "border-primary/50 bg-primary/10"
                      : chosen
                        ? "border-destructive/40 bg-destructive/10"
                        : "border-border/50 bg-card/40"
                    : chosen
                      ? "border-primary/50 bg-primary/10"
                      : "border-border/70 bg-card/40 hover:border-primary/35 hover:bg-card",
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{option.label}</span>
                  {submitted && isAnswer && <Check className="h-3.5 w-3.5 text-primary" strokeWidth={3} />}
                  {submitted && chosen && !isAnswer && <X className="h-3.5 w-3.5 text-destructive" strokeWidth={3} />}
                </span>
                {submitted && (
                  <span className="mt-2 block text-[12px] leading-relaxed text-muted-foreground">{option.note}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="panel p-5 sm:p-6">
        <p className="label-mono">Which single finding discriminates?</p>
        <div className="mt-3 space-y-2.5">
          {duel.findings.map((item) => {
            const chosen = finding === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={submitted}
                onClick={() => setFinding(item.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  submitted
                    ? item.answer
                      ? "border-primary/50 bg-primary/10"
                      : chosen
                        ? "border-destructive/40 bg-destructive/10"
                        : "border-border/50 bg-card/40"
                    : chosen
                      ? "border-primary/50 bg-primary/10"
                      : "border-border/70 bg-card/40 hover:border-primary/35 hover:bg-card",
                )}
              >
                <span
                  className={cn(
                    "mt-1 h-3.5 w-3.5 shrink-0 rounded-full border",
                    submitted
                      ? item.answer
                        ? "border-primary bg-primary"
                        : chosen
                          ? "border-destructive bg-destructive"
                          : "border-border"
                      : chosen
                        ? "border-primary bg-primary"
                        : "border-border",
                  )}
                />
                <span className="min-w-0">
                  <span className="block text-sm leading-snug">{item.text}</span>
                  {submitted && (
                    <span className="mt-1.5 block text-[12px] leading-relaxed text-muted-foreground">{item.note}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {!submitted ? (
        <button
          type="button"
          onClick={submit}
          disabled={!diagnosis || !finding}
          className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Lock in the duel
        </button>
      ) : (
        <div className="panel p-5 sm:p-6">
          <p className="label-mono">The takeaway</p>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{duel.takeaway}</p>
          <button
            type="button"
            onClick={onContinue}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            Enter the detective phase
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}