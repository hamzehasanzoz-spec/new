import { LayoutDashboard, HeartPulse, FlaskConical, Trophy } from "lucide-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { useGame } from "@/game/GameContext";

const NAV = [
  { to: "/", label: "Home", icon: LayoutDashboard },
  { to: "/triage", label: "Triage", icon: HeartPulse },
  { to: "/investigation", label: "Cases", icon: FlaskConical },
  { to: "/challenge", label: "Daily", icon: Trophy },
];

export default function MobileNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { faculty } = useGame();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#150F28]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl lg:hidden">
      <div className="flex items-stretch justify-around">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors",
                active ? "text-white" : "text-white/45"
              )}
            >
              <span
                className="grid h-8 w-8 place-items-center rounded-xl transition-colors"
                style={active ? { background: faculty.accentSoft } : undefined}
              >
                <Icon className="h-4 w-4" style={active ? { color: faculty.accent } : undefined} />
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}