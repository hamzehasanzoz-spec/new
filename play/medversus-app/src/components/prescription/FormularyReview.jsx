import { VerdictBadge } from "@/components/prescription/VerdictBadge";
import { cn } from "@/lib/utils";

export function FormularyReview({ caseData, selected, onContinue }) {
  const formulary = caseData.build.formulary;
  const appropriateCount = formulary.filter((drug) => drug.verdict === "appropriate").length;
  const safeDecisions = formulary.filter((drug) =>
    drug.verdict === "appropriate" ? selected.includes(drug.id) : !selected.includes(drug.id),
  ).length;

  return (
    <div className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <p className="label-mono">Round 1 reviewed</p>
        <h2 className="mt-2 font-heading text-lg font-semibold tracking-tight">
          {safeDecisions} of {formulary.length} decisions were safe
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Red is a dangerous interaction, orange is a contraindication, green is an appropriate choice.{" "}
          {appropriateCount} of these medicines were genuinely indicated.
        </p>
      </div>

      {formulary.map((drug) => {
        const wasSelected = selected.includes(drug.id);
        return (
          <div key={drug.id} className="panel overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3">
              <div>
                <p className="text-sm font-medium">{drug.name}</p>
                <p className="text-xs text-muted-foreground">{drug.detail}</p>
              </div>
              <VerdictBadge verdict={drug.verdict} />
            </div>
            <div className="px-5 py-3">
              <p className={cn("text-[11px] font-medium", wasSelected ? "text-foreground/85" : "text-muted-foreground")}>
                {wasSelected ? "You prescribed this" : "You left this out"}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{drug.note}</p>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onContinue}
        className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
      >
        Continue to the polypharmacy round
      </button>
    </div>
  );
}