import { Link } from "@tanstack/react-router";
import { ArrowRight, FlaskConical } from "lucide-react";
import { TutorLauncher } from "@/components/tutor/TutorLauncher";

export function PuzzleLabOutcome({ result, questionId }) {
  const accuracy = result.total > 0 ? Math.round((result.correct / result.total) * 100) : 0;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="panel p-6 text-center sm:p-8">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary">
          <FlaskConical className="h-5 w-5" strokeWidth={2.2} />
        </span>

        <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">Lab closed</h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {accuracy}% of this puzzle. The next visit rotates you into a different puzzle type.
        </p>

        <div className="mt-7 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <p className="font-heading text-sm font-semibold">
              {result.correct}/{result.total}
            </p>
            <p className="label-mono mt-1 text-[8px]">Points</p>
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

        <p className="mt-3 text-[11px] text-muted-foreground">
          +{result.xp} XP has been added to your weekly league total.
        </p>

        <TutorLauncher
          modeName="Medical Puzzle Lab"
          context={
            questionId
              ? `Puzzle lab session on questions drafted from your own uploaded file: ${accuracy}% of the points.`
              : `Puzzle lab session: ${accuracy}% of the puzzle points.`
          }
          questionId={questionId}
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