import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { useStudent } from "@/lib/StudentContext";
import { submitGameResult } from "@/lib/server-fns";
import { DAILY_LIMIT_MESSAGE } from "@/lib/dailyLimit";
import { todayLocal } from "@/lib/league";
import { useSessionClock } from "@/lib/useSessionClock";
import { EscapeRoom } from "@/components/escape/EscapeRoom";
import { EscapeOutcome } from "@/components/escape/EscapeOutcome";

export const Route = createFileRoute("/_authed/escape")({
  head: () => ({ meta: [{ title: "Clinical Escape Room · Meddy Buddy" }] }),
  component: EscapePage,
});

function EscapePage() {
  const { profile, refresh, dailyLocked } = useStudent();
  const [status, setStatus] = useState("playing");
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const elapsed = useSessionClock();

  const finish = async ({ correct, total, escaped }) => {
    setStatus("submitting");
    setError("");
    try {
      const result = await submitGameResult({
        data: {
          kind: "practice",
          modeId: "escape",
          modeName: "Clinical Escape Room",
          correct,
          total,
          elapsedSeconds: elapsed(),
          localDate: todayLocal(),
        },
      });
      setSummary({ ...result, escaped });
      setStatus("done");
      await refresh();
    } catch (err) {
      setError(err?.message || "Your escape could not be saved. Try again.");
      setStatus("error");
      await refresh();
    }
  };

  if (dailyLocked && status === "playing") {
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
    return <EscapeOutcome escaped={summary.escaped} result={summary} track={profile.track} />;
  }

  if (status === "error") {
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="panel p-7 text-center">
          <h1 className="font-heading text-xl font-semibold tracking-tight">The room stayed shut</h1>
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
          <p className="text-sm text-muted-foreground">Scoring your escape…</p>
        </div>
      </div>
    );
  }

  return <EscapeRoom track={profile.track} onFinish={finish} />;
}