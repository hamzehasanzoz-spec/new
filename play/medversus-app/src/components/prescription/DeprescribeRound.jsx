import { useState } from "react";
import { CaseHeader } from "@/components/prescription/CaseHeader";
import { DeprescribeReview } from "@/components/prescription/DeprescribeReview";
import { cn } from "@/lib/utils";

export function DeprescribeRound({ caseData, onScored, onContinue }) {
  const round = caseData.deprescribe;
  const [choice, setChoice] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const submit = () => {
    const picked = round.medications.find((medication) => medication.id === choice);
    setSubmitted(true);
    onScored({ correct: picked && picked.safe === false ? 1 : 0, total: 1 });
  };

  if (submitted) {
    return <DeprescribeReview caseData={caseData} choice={choice} onContinue={onContinue} />;
  }

  return (
    <div className="space-y-4">
      <CaseHeader caseData={caseData} showMedications={false} />

      <div className="panel p-5 sm:p-6">
        <span className="label-mono">Round 2 · Polypharmacy</span>
        <h2 className="mt-3 font-heading text-lg font-semibold leading-snug tracking-tight">{round.prompt}</h2>

        <div className="mt-4 space-y-2.5">
          {round.medications.map((medication) => {
            const isSelected = choice === medication.id;
            return (
              <button
                key={medication.id}
                type="button"
                onClick={() => setChoice(medication.id)}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  isSelected
                    ? "border-destructive/50 bg-destructive/[0.06]"
                    : "border-border/70 bg-card/40 hover:border-primary/35 hover:bg-card",
                )}
              >
                <span
                  className={cn(
                    "mt-1 h-3.5 w-3.5 shrink-0 rounded-full border",
                    isSelected ? "border-destructive bg-destructive" : "border-border",
                  )}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{medication.name}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                    {medication.detail}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={!choice}
          className="mt-5 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Review my deprescribing choice
        </button>
      </div>
    </div>
  );
}