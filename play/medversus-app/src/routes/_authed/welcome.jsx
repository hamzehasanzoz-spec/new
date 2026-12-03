import { useState } from "react";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { Check, Lock } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { useStudent } from "@/lib/StudentContext";
import { TRACK_LIST } from "@/data/tracks";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/welcome")({
  head: () => ({ meta: [{ title: "Choose your track · Meddy Buddy" }] }),
  component: WelcomePage,
});

function WelcomePage() {
  const { user } = useAuth();
  const { profile, refresh } = useStudent();
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (profile) return <Navigate to="/" replace />;

  const confirm = async () => {
    if (!selected || saving) return;
    setSaving(true);
    setError("");
    try {
      await base44.entities.StudentProfile.create({
        display_name: user?.full_name || user?.email || "Student",
        track: selected,
        xp: 0,
        weekly_xp: 0,
        streak: 0,
        best_streak: 0,
      });
      await refresh();
    } catch (err) {
      setError(err?.message || "Could not save your track. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 grid-hairline opacity-20" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-4xl flex-col justify-center px-5 py-14">
        <div className="animate-rise">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-heading text-[11px] font-bold text-primary-foreground">
              MB
            </div>
            <div>
              <p className="font-heading text-[15px] font-semibold tracking-tight">Meddy Buddy</p>
              <p className="label-mono text-[9px]">clinical trainer</p>
            </div>
          </div>

          <p className="label-mono mt-10">One-time setup</p>
          <h1 className="mt-3 font-heading text-3xl font-semibold leading-tight tracking-tight sm:text-[2.6rem]">
            Choose your track
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
            Your track sets the question bank, the daily simulation and the league you compete in. You choose
            once, and it stays with your account.
          </p>
        </div>

        <div className="mt-9 grid gap-4 sm:grid-cols-3">
          {TRACK_LIST.map((track, index) => {
            const active = selected === track.id;
            const Icon = track.icon;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setSelected(track.id)}
                style={{ animationDelay: `${120 + index * 70}ms` }}
                className={cn(
                  "group animate-rise relative flex flex-col rounded-2xl border p-5 text-left transition-all duration-300",
                  active
                    ? "border-primary/60 bg-primary/10 shadow-[0_24px_60px_-38px_hsl(172_68%_45%_/_0.9)]"
                    : "border-border/70 bg-card/60 hover:border-border hover:bg-card",
                )}
              >
                <span
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
                    active ? "border-primary/40 bg-primary/15 text-primary" : "border-border/80 bg-secondary/50 text-foreground/70",
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <p className="mt-5 font-heading text-[17px] font-semibold tracking-tight">{track.label}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{track.tagline}</p>
                <div className="mt-6 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border", active ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                    {active && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                  </span>
                  {active ? "Selected" : "Select"}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={confirm}
            disabled={!selected || saving}
            className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:bg-secondary disabled:text-muted-foreground"
          >
            {saving ? "Saving your track…" : "Lock in my track"}
          </button>
          <p className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <Lock className="h-3 w-3" />
            Track cannot be changed later
          </p>
        </div>

        {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
      </div>
    </div>
  );
}