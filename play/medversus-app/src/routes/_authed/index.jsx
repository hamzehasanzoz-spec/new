import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Flame, Sparkles, Trophy } from "lucide-react";
import { useStudent } from "@/lib/StudentContext";
import { StatCard } from "@/components/dashboard/StatCard";
import { ModeCard } from "@/components/dashboard/ModeCard";
import { DailyLimitBar } from "@/components/dashboard/DailyLimitBar";
import { SimulationPanel } from "@/components/dashboard/SimulationPanel";
import { KnowledgeStrip } from "@/components/dashboard/KnowledgeStrip";
import { GAME_MODES } from "@/data/modes";
import { getQuestions } from "@/data/questionBank";
import { getTrack } from "@/data/tracks";
import { tierMeta } from "@/lib/leagues";
import { useLeagueBoard } from "@/hooks/useLeagueBoard";
import { ProgressionPanel } from "@/components/dashboard/ProgressionPanel";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Dashboard · Meddy Buddy" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const navigate = useNavigate();
  const { profile, readyCount, processingCount, simulationDoneToday, sessionsUsed, dailyLocked } = useStudent();
  const track = getTrack(profile.track);
  const { board, loading: leagueLoading } = useLeagueBoard();
  const leagueTierLabel = tierMeta(board?.tier || profile.league_tier).label;
  const firstName = (profile.display_name || "").trim().split(" ")[0];

  return (
    <div className="space-y-10">
      <header className="animate-rise flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono">Daily briefing</p>
          <h1 className="mt-3 font-heading text-[1.9rem] font-semibold leading-tight tracking-tight sm:text-[2.4rem]">
            Welcome back{firstName ? `, ${firstName}` : ""}.
          </h1>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            One simulation, a few drills, and your streak stays intact.
          </p>
        </div>

        {track && (
          <div className="flex items-center gap-2 self-start rounded-full border border-border/70 bg-card/60 px-3.5 py-2 sm:self-auto">
            <track.icon className="h-4 w-4 text-primary" strokeWidth={1.9} />
            <span className="text-xs font-medium">{track.label}</span>
            <span className="h-3.5 w-px bg-border" />
            <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">track</span>
          </div>
        )}
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={Flame}
          label="Current streak"
          value={profile.streak || 0}
          unit="days"
          footnote={`Personal best ${profile.best_streak || 0} days`}
          delay={40}
        />
        <StatCard
          icon={Sparkles}
          label="Total XP"
          value={(profile.xp || 0).toLocaleString("en-US")}
          footnote={`+${profile.weekly_xp || 0} XP this week`}
          tone="sky"
          delay={90}
        />
        <StatCard
          icon={Trophy}
          label="Weekly league"
          value={board ? `#${board.rank}` : "—"}
          footnote={board ? `${leagueTierLabel} · ${board.groupSize} in league` : "Loading your league"}
          tone="amber"
          delay={140}
        />
      </section>

      <div className="animate-rise" style={{ animationDelay: "180ms" }}>
        <ProgressionPanel board={board} loading={leagueLoading} />
      </div>

      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-heading text-lg font-semibold tracking-tight">Game Modes</h2>
            <p className="mt-1 text-[13px] text-muted-foreground">Twelve drills, twelve ways to pressure-test recall.</p>
          </div>
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:block">
            {GAME_MODES.length} modes
          </span>
        </div>

        <DailyLimitBar
          used={sessionsUsed}
          locked={dailyLocked}
          onOpenSimulation={() => navigate({ to: "/simulation" })}
        />

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GAME_MODES.map((mode, index) => (
            <ModeCard
              key={mode.id}
              mode={{
                ...mode,
                questionCount: getQuestions(profile.track, mode.id).length || mode.questionCount,
              }}
              locked={dailyLocked && mode.id !== "medwordle"}
              delay={180 + index * 50}
              onStart={() =>
                mode.screen
                  ? navigate({ to: mode.screen })
                  : navigate({ to: "/play/$modeId", params: { modeId: mode.id } })
              }
            />
          ))}
        </div>
      </section>

      <div className="animate-rise" style={{ animationDelay: "420ms" }}>
        <SimulationPanel completedToday={simulationDoneToday} onStart={() => navigate({ to: "/simulation" })} />
      </div>

      <div className="animate-rise" style={{ animationDelay: "500ms" }}>
        <KnowledgeStrip
          readyCount={readyCount}
          processingCount={processingCount}
          onOpen={() => navigate({ to: "/profile" })}
        />
      </div>
    </div>
  );
}