import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function DeprescribeReview({ caseData, choice, onContinue }) {
  const round = caseData.deprescribe;
  const unsafe = round.medications.find((medication) => medication.safe === false);
  const picked = round.medications.find((medication) => medication.id === choice);
  const wasRight = Boolean(picked) && picked.safe === false;

  return (
    <div className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <p className="label-mono">Round 2 reviewed</p>
        <h2 className="mt-2 font-heading text-lg font-semibold tracking-tight">
          {wasRight ? "You found the unsafe medicine" : "The unsafe medicine stayed on the list"}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {unsafe.name} is the one to stop. Read why below.
        </p>
      </div>

      {round.medications.map((medication) => {
        const isUnsafe = medication.safe === false;
        const isPicked = medication.id === choice;
        return (
          <div
            key={medication.id}
            className={cn("panel overflow-hidden border", isUnsafe ? "border-destructive/35" : "border-primary/25")}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3">
              <div>
                <p className="text-sm font-medium">{medication.name}</p>
                <p className="text-xs text-muted-foreground">{medication.detail}</p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em]",
                  isUnsafe
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-primary/40 bg-primary/10 text-primary",
                )}
              >
                {isUnsafe ? <X className="h-2.5 w-2.5" strokeWidth={3} /> : <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                {isUnsafe ? "Unsafe to continue" : "Safe to continue"}
              </span>
            </div>
            <div className="px-5 py-3">
              {isPicked && (
                <p className={cn("text-[11px] font-medium", isUnsafe ? "text-primary" : "text-destructive")}>
                  {isUnsafe ? "You stopped this one" : "You stopped this one, but it should continue"}
                </p>
              )}
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{medication.note}</p>
            </div>
          </div>
        );
      })}

      <button
        type="button"
        onClick={onContinue}
        className="w-full rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
      >
        Finish the puzzle
      </button>
    </div>
  );
}