import { ArrowLeft, Sparkles } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useGame } from "@/game/GameContext";
import { useDailyCase } from "@/game/useDailyCase";
import { formatClock } from "@/lib/time";

function MonitorRow({ label, value, accent }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-2.5 last:border-0 last:pb-0">
      <dt className="text-[11.5px] text-white/40">{label}</dt>
      <dd className="num truncate text-[12.5px] font-medium" style={{ color: accent || "rgba(255,255,255,0.9)" }}>
        {value}
      </dd>
    </div>
  );
}

export default function HeroPanel() {
  const { faculty, userScore, sessionSeconds } = useGame();
  const dailyCase = useDailyCase();

  return (
    <section className="panel relative overflow-hidden p-6 sm:p-9">
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl"
        style={{ background: faculty.accentSoft }}
      />
      <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[10px] tracking-[0.18em] text-white/55">
            <Sparkles className="h-3 w-3" style={{ color: faculty.accent }} />
            SIMULATION HUB
          </span>
          <h1 className="mt-5 font-heading text-[2.35rem] font-semibold leading-[1.04] tracking-tight text-white sm:text-[3.1rem]">
            Coach <span style={{ color: faculty.accent }}>Hospital</span>
          </h1>
          <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-white/55">
            Work real clinical cases from the first complaint to the final debrief. Switch faculty
            to change the track, the cases and the colour of your shift.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              to="/challenge"
              className="group inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold transition-transform hover:scale-[1.02]"
              style={{ background: faculty.accent, color: faculty.accentInk }}
            >
              Start today's case
              <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
            </Link>
            <Link
              to="/investigation"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 px-5 py-2.5 text-[13px] font-medium text-white/80 transition-colors hover:border-white/30 hover:text-white"
            >
              Investigation room
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0D0920]/55 p-5">
          <div className="flex items-center justify-between">
            <p className="eyebrow">Shift monitor</p>
            <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-white/35">
              <span
                className="h-1.5 w-1.5 animate-pulse rounded-full"
                style={{ background: faculty.accent }}
              />
              live
            </span>
          </div>
          <svg viewBox="0 0 320 56" className="mt-3 h-14 w-full" aria-hidden="true">
            <path
              d="M0 30 H70 l8 -18 l10 36 l8 -18 H150 l12 -26 l12 52 l10 -26 H236 l8 -10 l10 20 l8 -10 H320"
              fill="none"
              stroke={faculty.accent}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="ecg-line"
              opacity="0.85"
            />
          </svg>
          <dl className="mt-4 space-y-2.5">
            <MonitorRow label="Active track" value={faculty.label} accent={faculty.accent} />
            <MonitorRow label="Today's case" value={dailyCase ? dailyCase.title : "Assigning…"} />
            <MonitorRow label="Session" value={formatClock(sessionSeconds)} />
            <MonitorRow label="Total score" value={`${userScore} pts`} />
          </dl>
        </div>
      </div>
    </section>
  );
}