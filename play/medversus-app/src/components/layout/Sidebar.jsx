import { Link, useLocation } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { NAV_ITEMS } from "@/components/layout/nav";
import { getTrack } from "@/data/tracks";
import { cn } from "@/lib/utils";

export function Sidebar({ profile, user, onSignOut }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const track = getTrack(profile?.track);

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] flex-col border-r border-border/60 bg-sidebar/70 backdrop-blur-xl lg:flex">
      <Link to="/" className="flex items-center gap-3 px-6 pb-8 pt-7">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary font-heading text-[11px] font-bold text-primary-foreground shadow-[0_0_28px_-6px_hsl(172_68%_45%_/_0.8)]">
          MB
        </span>
        <span className="leading-none">
          <span className="block font-heading text-[15px] font-semibold tracking-tight">Meddy Buddy</span>
          <span className="label-mono mt-1.5 block text-[9px]">clinical trainer</span>
        </span>
      </Link>

      <nav className="flex flex-col gap-1 px-3">
        {NAV_ITEMS.map((item) => {
          const active = item.to === "/" ? pathname === "/" : pathname.startsWith(item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <span
                className={`absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-primary transition-opacity ${
                  active ? "opacity-100" : "opacity-0"
                }`}
              />
              <item.icon className="h-4 w-4" strokeWidth={1.8} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3 px-3 pb-5">
        {track && (
          <div className="rounded-xl border border-border/70 bg-card/60 px-3.5 py-3">
            <p className="label-mono text-[9px]">Your track</p>
            <div className="mt-2 flex items-center gap-2">
              <track.icon className="h-3.5 w-3.5 text-primary" strokeWidth={1.9} />
              <p className="text-sm font-medium">{track.label}</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 rounded-xl px-1 py-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-secondary font-heading text-[11px] font-semibold uppercase text-foreground/80">
            {(user?.full_name || "S").slice(0, 1)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium">{user?.full_name || "Student"}</p>
            <p className="truncate text-[10px] text-muted-foreground">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}