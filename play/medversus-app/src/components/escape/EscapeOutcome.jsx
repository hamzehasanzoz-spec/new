import { Link } from "@tanstack/react-router";
import { ArrowRight, DoorOpen, Lock } from "lucide-react";
import { EscapeSolutions } from "@/components/escape/EscapeSolutions";
import { TutorLauncher } from "@/components/tutor/TutorLauncher";
import { getEscapeRoom } from "@/data/escapeRooms";

export function EscapeOutcome({ escaped, result, track }) {
  const room = getEscapeRoom(track);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="panel relative overflow-hidden p-6 text-center sm:p-8">
        <span
          className={
            escaped
              ? "mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary"
              : "mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-400/15 text-amber-300"
          }
        >
          {escaped ? <DoorOpen className="h-5 w-5" strokeWidth={2.2} /> : <Lock className="h-5 w-5" strokeWidth={2.2} />}
        </span>

        <h1 className="mt-5 font-heading text-2xl font-semibold tracking-tight">
          {escaped ? "Room escaped" : "The room locked"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          {escaped
            ? "You reached the diagnosis and the treatment before the clock ran out."
            : "Time ran out. Read the solution below, then take it into your next run."}
        </p>

        <div className="mt-7 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <p className="font-heading text-sm font-semibold">
              {result.correct}/{result.total}
            </p>
            <p className="label-mono mt-1 text-[8px]">Puzzles</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <p className="font-heading text-sm font-semibold">+{result.xp}</p>
            <p className="label-mono mt-1 text-[8px]">XP earned</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <p className="font-heading text-sm font-semibold">{result.streak}d</p>
            <p className="label-mono mt-1 text-[8px]">Streak</p>
          </div>
        </div>

        {escaped && <p className="mt-3 text-[11px] text-primary">Includes the +50 XP escape bonus.</p>}

        <TutorLauncher
          modeName="Clinical Escape Room"
          context={`${room?.title ?? "Clinical escape room"}: ${result.correct} of ${result.total} puzzles solved.`}
          className="mt-6"
        />

        <Link
          to="/"
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Back to dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {room && <EscapeSolutions room={room} />}
    </div>
  );
}