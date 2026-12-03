import { Link } from "@tanstack/react-router";
import { ArrowRight, Flame, RotateCcw, Sparkles, Trophy } from "lucide-react";
import { TutorLauncher } from "@/components/tutor/TutorLauncher";

export function QuizResult({ title, result, onPlayAgain, error }) {
  const accuracy = result?.total ? Math.round((result.correct / result.total) * 100) : 0;

  return (
    <div className="animate-rise mx-auto max-w-xl">
      <div className="panel relative overflow-hidden p-6 text-center sm:p-8">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-primary/15 blur-[80px]" />
        <div className="relative">
          <p className="label-mono">{title}</p>
          <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight">Session complete</h2>

          <div className="mt-7 flex items-baseline justify-center gap-2">
            <span className="font-heading text-6xl font-semibold leading-none tracking-tight">{result.correct}</span>
            <span className="font-heading text-2xl text-muted-foreground">/ {result.total}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{accuracy}% accuracy</p>

          <div className="mt-7 grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
              <Sparkles className="mx-auto h-3.5 w-3.5 text-primary" />
              <p className="mt-2 font-heading text-sm font-semibold">+{result.xp}</p>
              <p className="label-mono mt-1 text-[8px]">XP earned</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
              <Flame className="mx-auto h-3.5 w-3.5 text-amber-300" />
              <p className="mt-2 font-heading text-sm font-semibold">{result.streak}d</p>
              <p className="label-mono mt-1 text-[8px]">Streak</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
              <Trophy className="mx-auto h-3.5 w-3.5 text-sky-300" />
              <p className="mt-2 font-heading text-sm font-semibold">#{result.rank}</p>
              <p className="label-mono mt-1 text-[8px]">League</p>
            </div>
          </div>

          {error && <p className="mt-4 text-xs text-destructive">{error}</p>}

          <TutorLauncher
            modeName={title}
            context={`${title} practice session: ${result.correct} of ${result.total} answers correct.`}
            className="mt-6"
          />

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              Back to dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            {onPlayAgain && (
              <button
                type="button"
                onClick={onPlayAgain}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-border/80 px-5 py-3 text-sm font-medium text-foreground/85 transition-colors hover:border-primary/40 hover:text-primary"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Run it again
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}