import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Lock } from "lucide-react";
import { getMode } from "@/data/modes";
import { getQuestions } from "@/data/questionBank";
import { useStudent } from "@/lib/StudentContext";
import { submitGameResult } from "@/lib/server-fns";
import { DAILY_LIMIT_MESSAGE } from "@/lib/dailyLimit";
import { todayLocal } from "@/lib/league";
import { useSessionClock } from "@/lib/useSessionClock";
import { QuizRunner } from "@/components/quiz/QuizRunner";
import { QuizResult } from "@/components/quiz/QuizResult";

export const Route = createFileRoute("/_authed/play/$modeId")({
  head: () => ({ meta: [{ title: "Practice · Meddy Buddy" }] }),
  component: PlayPage,
});

function PlayPage() {
  const { modeId } = Route.useParams();
  const { profile, refresh, dailyLocked } = useStudent();
  const mode = getMode(modeId);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("playing");
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const elapsed = useSessionClock();

  const questions = useMemo(
    () => (profile && mode ? getQuestions(profile.track, modeId) : []),
    [profile, mode, modeId],
  );

  if (!mode) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <p className="font-heading text-lg font-semibold">This mode does not exist.</p>
        <Link to="/" className="mt-4 inline-block text-sm text-primary hover:underline">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (dailyLocked && status !== "done") {
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="panel p-7 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/12 text-amber-300">
            <Lock className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <h1 className="mt-5 font-heading text-xl font-semibold tracking-tight">Today&apos;s sessions are done</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{DAILY_LIMIT_MESSAGE}</p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl border border-border/80 px-5 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:text-primary"
            >
              Back to dashboard
            </Link>
            <Link
              to="/simulation"
              className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
            >
              Daily Full Simulation
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const finish = async ({ correct, total }) => {
    setStatus("submitting");
    setError("");
    try {
      const result = await submitGameResult({
        data: {
          kind: "practice",
          modeId,
          modeName: mode.name,
          correct,
          total,
          elapsedSeconds: elapsed(),
          localDate: todayLocal(),
        },
      });
      setSummary(result);
      setStatus("done");
      await refresh();
    } catch (err) {
      setError(err?.message || "Your score could not be saved. Try again.");
      setStatus("playing");
      await refresh();
    }
  };

  const restart = () => {
    setSummary(null);
    setStatus("playing");
    setAttempt((value) => value + 1);
  };

  return (
    <div className="mx-auto max-w-3xl">
      {status !== "done" && (
        <div className="mb-7 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Dashboard
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-[11px] font-medium">
            <mode.icon className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
            {mode.name}
          </span>
        </div>
      )}

      {error && <p className="mb-4 text-sm text-destructive">{error}</p>}

      {status === "done" && summary ? (
        <QuizResult
          title={mode.name}
          result={summary}
          onPlayAgain={dailyLocked ? undefined : restart}
        />
      ) : status === "submitting" ? (
        <div className="panel flex flex-col items-center gap-4 px-6 py-16">
          <div className="h-1 w-32 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Scoring your session…</p>
        </div>
      ) : (
        <QuizRunner
          key={attempt}
          questions={questions}
          secondsPerQuestion={mode.secondsPerQuestion || 0}
          onComplete={finish}
        />
      )}
    </div>
  );
}