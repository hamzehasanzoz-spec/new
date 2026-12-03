import { CalendarDays, Flame, Sparkles, Trophy } from "lucide-react";
import { getTrack } from "@/data/tracks";
import { formatDate } from "@/lib/format";
import { tierMeta } from "@/lib/leagues";

export function ProfileIdentity({ user, profile, sessionCount }) {
  const track = getTrack(profile.track);
  const tier = tierMeta(profile.league_tier);

  return (
    <section className="panel animate-rise relative overflow-hidden">
      <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-primary/12 blur-[80px]" />
      <div className="relative p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/25 bg-primary/10 font-heading text-xl font-semibold uppercase text-primary">
              {(profile.display_name || user?.full_name || "S").slice(0, 1)}
            </div>
            <div>
              <h1 className="font-heading text-xl font-semibold tracking-tight">
                {profile.display_name || user?.full_name || "Student"}
              </h1>
              <p className="mt-1 text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {track && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 text-[11px] font-medium">
                <track.icon className="h-3.5 w-3.5 text-primary" strokeWidth={2} />
                {track.label}
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-3 py-1.5 text-[11px] text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              Joined {formatDate(profile.created_date)}
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border/60 pt-5 sm:grid-cols-4">
          <div>
            <p className="label-mono flex items-center gap-1.5">
              <Flame className="h-3 w-3 text-amber-300" /> Streak
            </p>
            <p className="mt-2 font-heading text-lg font-semibold">{profile.streak || 0} days</p>
          </div>
          <div>
            <p className="label-mono flex items-center gap-1.5">
              <Sparkles className="h-3 w-3 text-sky-300" /> Total XP
            </p>
            <p className="mt-2 font-heading text-lg font-semibold">{(profile.xp || 0).toLocaleString("en-US")}</p>
          </div>
          <div>
            <p className="label-mono flex items-center gap-1.5">
              <Trophy className="h-3 w-3 text-primary" /> League
            </p>
            <p className="mt-2 font-heading text-lg font-semibold">{tier.label}</p>
          </div>
          <div>
            <p className="label-mono">Sessions</p>
            <p className="mt-2 font-heading text-lg font-semibold">{sessionCount}</p>
          </div>
        </div>
      </div>
    </section>
  );
}