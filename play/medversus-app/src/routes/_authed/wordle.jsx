import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { base44 } from "@/api/base44Client";
import { useStudent } from "@/lib/StudentContext";
import { submitWordleResult } from "@/lib/server-fns";
import { todayLocal } from "@/lib/league";
import { getDailyPuzzle, puzzleNumber } from "@/data/wordlePuzzles";
import { WordleBoard } from "@/components/wordle/WordleBoard";
import { WordleResult } from "@/components/wordle/WordleResult";

export const Route = createFileRoute("/_authed/wordle")({
  head: () => ({ meta: [{ title: "MedWordle · Meddy Buddy" }] }),
  component: WordlePage,
});

function WordlePage() {
  const { profile, refresh } = useStudent();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState(null);
  const today = todayLocal();

  const basePuzzle = getDailyPuzzle(profile.track, today);
  const puzzle = basePuzzle ? { ...basePuzzle, number: puzzleNumber(today) } : null;

  useEffect(() => {
    let active = true;
    base44.entities.WordleResult.filter({ puzzle_date: today, track: profile.track }, { limit: 1 })
      .then((page) => {
        if (active) setRecord(page.items?.[0] ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [today, profile.track]);

  const submit = async (guesses) => {
    setSubmitting(true);
    setFailure(null);
    try {
      const result = await submitWordleResult({
        data: { track: profile.track, localDate: today, guesses },
      });
      setRecord(result);
      await refresh();
    } catch (err) {
      setFailure({ guesses, message: err?.message || "Your result could not be saved." });
    } finally {
      setSubmitting(false);
    }
  };

  if (!puzzle) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="panel p-7 text-center">
          <h1 className="font-heading text-xl font-semibold tracking-tight">No puzzle for this track</h1>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="panel flex flex-col items-center gap-4 px-6 py-16">
          <div className="h-1 w-32 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Opening today&apos;s puzzle…</p>
        </div>
      </div>
    );
  }

  if (failure) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="panel p-7 text-center">
          <h1 className="font-heading text-xl font-semibold tracking-tight">Your result was not saved</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{failure.message}</p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => submit(failure.guesses)}
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:opacity-50"
            >
              {submitting ? "Saving…" : "Try again"}
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl border border-border/80 px-5 py-2.5 text-sm font-medium transition-colors hover:border-primary/40 hover:text-primary"
            >
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (record) {
    return <WordleResult track={profile.track} puzzle={puzzle} record={record} />;
  }

  return <WordleBoard track={profile.track} puzzle={puzzle} submitting={submitting} onSubmit={submit} />;
}