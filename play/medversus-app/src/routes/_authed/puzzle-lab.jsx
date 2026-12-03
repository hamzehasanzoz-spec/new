import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock, Play, Timer } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useStudent } from "@/lib/StudentContext";
import { submitGameResult } from "@/lib/server-fns";
import { DAILY_LIMIT_MESSAGE } from "@/lib/dailyLimit";
import { todayLocal } from "@/lib/league";
import { useSessionClock } from "@/lib/useSessionClock";
import { useMaterialQuestions } from "@/hooks/useMaterialQuestions";
import { LAB_TYPES } from "@/data/puzzleLab";
import { PuzzleLab } from "@/components/puzzlelab/PuzzleLab";
import { PuzzleLabOutcome } from "@/components/puzzlelab/PuzzleLabOutcome";
import { MaterialBench } from "@/components/puzzlelab/MaterialBench";
import { MaterialQuiz } from "@/components/puzzlelab/MaterialQuiz";

export const Route = createFileRoute("/_authed/puzzle-lab")({
  head: () => ({ meta: [{ title: "Medical Puzzle Lab · Meddy Buddy" }] }),
  component: PuzzleLabPage,
});

function PuzzleLabPage() {
  const { profile, materials, refresh, dailyLocked } = useStudent();
  const { questions, reload } = useMaterialQuestions();
  const [typeId, setTypeId] = useState(null);
  const [status, setStatus] = useState("bench");
  const [summary, setSummary] = useState(null);
  const [playedIds, setPlayedIds] = useState([]);
  const [error, setError] = useState("");
  const elapsed = useSessionClock();

  const reviewed = questions.filter((question) => question.status === "reviewed");
  const pending = questions.filter((question) => question.status === "pending");
  const activeType = LAB_TYPES.find((type) => type.id === typeId);

  useEffect(() => {
    let active = true;
    base44.entities.GameResult.count({ mode_id: "puzzle-lab" })
      .then((count) => {
        if (active) setTypeId(LAB_TYPES[count % LAB_TYPES.length].id);
      })
      .catch(() => {
        if (active) setTypeId(LAB_TYPES[0].id);
      });
    return () => {
      active = false;
    };
  }, []);

  const finish = async ({ correct, total }) => {
    setPlayedIds(status === "materials" ? reviewed.map((question) => question.id) : []);
    setStatus("submitting");
    setError("");
    try {
      const result = await submitGameResult({
        data: {
          kind: "practice",
          modeId: "puzzle-lab",
          modeName: "Medical Puzzle Lab",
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
      setError(err?.message || "This puzzle could not be saved. Try again.");
      setStatus("error");
      await refresh();
    }
  };

  if (dailyLocked && (status === "playing" || status === "materials")) {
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

  if (status === "done" && summary) {
    return <PuzzleLabOutcome result={summary} questionId={playedIds[0]} />;
  }

  if (status === "error") {
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="panel p-7 text-center">
          <h1 className="font-heading text-xl font-semibold tracking-tight">The puzzle was not saved</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{error}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (status === "submitting") {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="panel flex flex-col items-center gap-4 px-6 py-16">
          <div className="h-1 w-32 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Scoring the puzzle…</p>
        </div>
      </div>
    );
  }

  if (status === "materials") {
    return <MaterialQuiz questions={reviewed} onComplete={finish} />;
  }

  if (status === "playing" && typeId) {
    return <PuzzleLab key={typeId} track={profile.track} typeId={typeId} onFinish={finish} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="label-mono">Medical Puzzle Lab</p>
            <h1 className="mt-2 font-heading text-xl font-semibold tracking-tight sm:text-2xl">
              Today&apos;s bench
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/60 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            <Timer className="h-3 w-3" />
            {activeType ? activeType.label : "Loading rotation"}
          </span>
        </div>
        <p className="mt-2 max-w-lg text-[12.5px] leading-relaxed text-muted-foreground">
          Order it, match it or catch the mistakes in the rotating puzzle, or play the questions you drafted from your
          own notes.
        </p>
        <button
          type="button"
          onClick={() => setStatus("playing")}
          disabled={!typeId}
          className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-40"
        >
          <Play className="h-3.5 w-3.5" />
          Start today&apos;s puzzle
        </button>
      </div>

      <MaterialBench
        materials={materials}
        pending={pending}
        reviewed={reviewed}
        onChanged={reload}
        onPlay={() => setStatus("materials")}
      />
    </div>
  );
}