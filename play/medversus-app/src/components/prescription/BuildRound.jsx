import { useState } from "react";
import { Check } from "lucide-react";
import { CaseHeader } from "@/components/prescription/CaseHeader";
import { FormularyReview } from "@/components/prescription/FormularyReview";
import { cn } from "@/lib/utils";

export function BuildRound({ caseData, onScored, onContinue }) {
  const formulary = caseData.build.formulary;
  const [selected, setSelected] = useState([]);
  const [submitted, setSubmitted] = useState(false);

  const toggle = (id) =>
    setSelected((previous) =>
      previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id],
    );

  const submit = () => {
    const correct = formulary.filter((drug) =>
      drug.verdict === "appropriate" ? selected.includes(drug.id) : !selected.includes(drug.id),
    ).length;
    setSubmitted(true);
    onScored({ correct, total: formulary.length });
  };

  if (submitted) {
    return <FormularyReview caseData={caseData} selected={selected} onContinue={onContinue} />;
  }

  return (
    <div className="space-y-4">
      <CaseHeader caseData={caseData} />

      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="label-mono">Round 1 · Build the prescription</span>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            {selected.length} selected
          </span>
        </div>

        <h2 className="mt-3 font-heading text-lg font-semibold leading-snug tracking-tight">{caseData.build.prompt}</h2>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {formulary.map((drug) => {
            const isSelected = selected.includes(drug.id);
            return (
              <button
                key={drug.id}
                type="button"
                onClick={() => toggle(drug.id)}
                className={cn(
                  "flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition-colors",
                  isSelected
                    ? "border-primary/50 bg-primary/10"
                    : "border-border/70 bg-card/40 hover:border-primary/35 hover:bg-card",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                    isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border",
                  )}
                >
                  {isSelected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{drug.name}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{drug.detail}</span>
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={selected.length === 0}
          className="mt-5 w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Review my prescription
        </button>
      </div>
    </div>
  );
}