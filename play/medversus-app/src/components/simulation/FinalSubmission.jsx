import { useState } from "react";
import { ArrowRight, Send } from "lucide-react";
import { cn } from "@/lib/utils";

export function FinalSubmission({ final, onSubmit, busy }) {
  const [diagnosisId, setDiagnosisId] = useState("");
  const [planId, setPlanId] = useState("");

  const ready = diagnosisId && planId;

  return (
    <section className="panel p-5 sm:p-6">
      <p className="label-mono">Final submission</p>
      <h3 className="mt-2 font-heading text-[17px] font-semibold leading-snug tracking-tight">{final.prompt}</h3>

      <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Diagnosis</p>
      <div className="mt-2 space-y-1.5">
        {final.diagnoses.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setDiagnosisId(option.id)}
            className={cn(
              "flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-[12.5px] leading-snug transition-colors",
              diagnosisId === option.id
                ? "border-primary/60 bg-primary/10"
                : "border-border/70 bg-card/40 hover:border-primary/35",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
                diagnosisId === option.id ? "border-primary bg-primary" : "border-border",
              )}
            >
              {diagnosisId === option.id && <span className="h-1 w-1 rounded-full bg-primary-foreground" />}
            </span>
            {option.label}
          </button>
        ))}
      </div>

      <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">Management plan</p>
      <div className="mt-2 space-y-1.5">
        {final.plans.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setPlanId(option.id)}
            className={cn(
              "flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-[12.5px] leading-snug transition-colors",
              planId === option.id
                ? "border-primary/60 bg-primary/10"
                : "border-border/70 bg-card/40 hover:border-primary/35",
            )}
          >
            <span
              className={cn(
                "mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border",
                planId === option.id ? "border-primary bg-primary" : "border-border",
              )}
            >
              {planId === option.id && <span className="h-1 w-1 rounded-full bg-primary-foreground" />}
            </span>
            {option.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        disabled={!ready || busy}
        onClick={() => onSubmit({ diagnosisId, planId })}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Send className="h-4 w-4" />
        Submit the case
        <ArrowRight className="h-4 w-4" />
      </button>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        One submission per case. The debrief opens straight after.
      </p>
    </section>
  );
}