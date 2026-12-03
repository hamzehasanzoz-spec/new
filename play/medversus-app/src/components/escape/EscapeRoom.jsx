import { useEffect, useRef, useState } from "react";
import { Check, Clock, DoorOpen, Lock } from "lucide-react";
import { ESCAPE_TIME_LIMIT, getEscapeRoom } from "@/data/escapeRooms";
import { PuzzleCard } from "@/components/escape/PuzzleCard";
import { cn } from "@/lib/utils";

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function EscapeRoom({ track, onFinish }) {
  const room = getEscapeRoom(track);
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(0);
  const [status, setStatus] = useState("playing");
  const [secondsLeft, setSecondsLeft] = useState(ESCAPE_TIME_LIMIT);
  const finished = useRef(false);

  useEffect(() => {
    if (status !== "playing") return undefined;
    const id = setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === "playing" && secondsLeft === 0) setStatus("locked");
  }, [secondsLeft, status]);

  useEffect(() => {
    if (status === "playing" || finished.current || !room) return;
    finished.current = true;
    onFinish({ correct: solved, total: room.puzzles.length, escaped: status === "escaped" });
  }, [status, solved, room, onFinish]);

  if (!room) return null;

  const total = room.puzzles.length;
  const urgent = secondsLeft <= 60;

  const handleSolved = () => {
    const next = solved + 1;
    setSolved(next);
    if (next >= total) setStatus("escaped");
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-primary">
          <DoorOpen className="h-3 w-3" />
          Clinical escape room
        </span>
        <span
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs tabular-nums",
            urgent
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-border/70 bg-card/60 text-foreground/85",
          )}
        >
          <Clock className="h-3.5 w-3.5" />
          {formatTime(secondsLeft)}
        </span>
      </div>

      <h1 className="mt-6 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">{room.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{room.scenario}</p>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {room.puzzles.map((puzzle, puzzleIndex) => {
          const done = puzzleIndex < solved;
          const active = puzzleIndex === index;
          return (
            <span
              key={puzzle.id}
              className={cn(
                "flex h-7 items-center gap-1.5 rounded-full border px-3 font-mono text-[9px] uppercase tracking-[0.16em]",
                done
                  ? "border-primary/40 bg-primary/10 text-primary"
                  : active
                    ? "border-primary/40 bg-card text-foreground"
                    : "border-border/60 bg-card/40 text-muted-foreground",
              )}
            >
              {done ? (
                <Check className="h-3 w-3" strokeWidth={2.6} />
              ) : active ? null : (
                <Lock className="h-2.5 w-2.5" />
              )}
              Puzzle {puzzleIndex + 1}
            </span>
          );
        })}
      </div>

      <div className="mt-5">
        <PuzzleCard
          key={room.puzzles[index].id}
          puzzle={room.puzzles[index]}
          index={index}
          total={total}
          onSolved={handleSolved}
          onAdvance={() => setIndex((value) => value + 1)}
        />
      </div>
    </div>
  );
}