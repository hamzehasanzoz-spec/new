import { LayoutDashboard, HeartPulse, FlaskConical, Trophy, Activity } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useGame } from "@/game/GameContext";
import { formatClock } from "@/lib/time";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/triage", label: "ER Triage", icon: HeartPulse },
  { to: "/investigation", label: "Investigation Room", icon: FlaskConical },
  { to: "/challenge", label: "Grand Case", icon: Trophy },
];

export default function Sidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { faculty, userScore, sessionSeconds } = useGame();

  return (
    <aside className="fixed inset-y-0 right-0 z-30 hidden w-[17.5rem] flex-col border-l border-white/10 bg-[#1A1233]/80 px-5 py-6 backdrop-blur-2xl lg:flex">
      <Link to="/" className="flex items-center gap-3">
        <span
          className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl"
          style={{ background: faculty.accentSoft, border: `1px solid ${faculty.accentLine}` }}
        >
          <Activity className="h-5 w-5" style={{ color: faculty.accent }} />
        </span>
        <span className="min-w-0">
          <span className="block truncate font-heading text-[15px] font-semibold tracking-tight text-white">
            Coach Hospital
          </span>
          <span className="block text-[10px] tracking-[0.2em] text-white/35">SIMULATION HUB</span>
        </span>
      </Link>

      <nav className="mt-9 flex flex-col gap-1">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                active
                  ? "bg-white/[0.07] text-white"
                  : "text-white/55 hover:bg-white/[0.04] hover:text-white/85"
              )}
            >
              <Icon
                className="h-4 w-4 shrink-0 transition-colors"
                style={active ? { color: faculty.accent } : undefined}
              />
              <span className="font-medium">{item.label}</span>
              {active && (
                <span
                  className="ms-auto h-1.5 w-1.5 rounded-full"
                  style={{ background: faculty.accent }}
                />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-2xl border border-white/10 bg-white/[0.035] p-4">
        <p className="eyebrow">Current shift</p>
        <p className="mt-2 font-heading text-lg font-semibold text-white">{faculty.label}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-white/40">{faculty.tagline}</p>
        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-white/45">
          <span>Score</span>
          <span className="num font-semibold text-white">{userScore}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-white/45">
          <span>Session</span>
          <span className="num font-semibold text-white">{formatClock(sessionSeconds)}</span>
        </div>
      </div>
    </aside>
  );
}