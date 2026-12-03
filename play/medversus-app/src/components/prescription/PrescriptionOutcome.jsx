import { Link } from "@tanstack/react-router";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { TutorLauncher } from "@/components/tutor/TutorLauncher";

export function PrescriptionOutcome({ result, caseData }) {
  const accuracy = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="panel p-6 text-center sm:p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
          <ClipboardCheck className="h-5 w-5" strokeWidth={2.2} />
        </span>

        <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">Prescription reviewed</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {caseData.title}: {accuracy}% of your safety decisions were correct, across the formulary and the
          polypharmacy round.
        </p>

        <div className="mt-7 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <p className="font-heading text-sm font-semibold">
              {result.correct}/{result.total}
            </p>
            <p className="label-mono mt-1 text-[8px]">Decisions</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <p className="font-heading text-sm font-semibold">+{result.xp}</p>
            <p className="label-mono mt-1 text-[8px]">XP earned</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <p className="font-heading text-sm font-semibold">{result.streak}d</p>
            <p className="label-mono mt-1 text-[8px]">Streak</p>
          </div>
        </div>

        <TutorLauncher
          modeName="Prescription Puzzle"
          context={`${caseData.title}: ${accuracy}% of the safety decisions were correct.`}
          className="mt-6"
        />

        <Link
          to="/"
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Back to dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}