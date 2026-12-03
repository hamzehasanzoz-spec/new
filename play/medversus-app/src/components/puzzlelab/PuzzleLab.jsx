import { useEffect, useRef, useState } from "react";
import { PUZZLE_SECONDS, LAB_TYPES, getLabPuzzle } from "@/data/puzzleLab";
import { ShiftClock } from "@/components/triage/ShiftClock";
import { RankingPuzzle } from "@/components/puzzlelab/RankingPuzzle";
import { MatchingPuzzle } from "@/components/puzzlelab/MatchingPuzzle";
import { SpotErrorPuzzle } from "@/components/puzzlelab/SpotErrorPuzzle";

export function PuzzleLab({ track, typeId, onFinish }) {
  const puzzle = getLabPuzzle(track, typeId);
  const [secondsLeft, setSecondsLeft] = useState(PUZZLE_SECONDS);
  const [running, setRunning] = useState(true);
  const [expired, setExpired] = useState(false);
  const score = useRef({ correct: 0, total: 0 });

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [running]);

  useEffect(() => {
    if (secondsLeft === 0) {
      setRunning(false);
      setExpired(true);
    }
  }, [secondsLeft]);

  if (!puzzle) return null;

  const shared = {
    puzzle,
    expired,
    onStopTimer: () => setRunning(false),
    onScored: (result) => {
      score.current = result;
    },
    onFinish: () => onFinish(score.current),
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="label-mono">
            Puzzle lab · {LAB_TYPES.find((type) => type.id === puzzle.type)?.label}
          </span>
          <ShiftClock secondsLeft={secondsLeft} totalSeconds={PUZZLE_SECONDS} label="left" />
        </div>
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">{puzzle.title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{puzzle.brief}</p>
      </div>

      {puzzle.type === "ranking" && <RankingPuzzle {...shared} />}
      {puzzle.type === "matching" && <MatchingPuzzle {...shared} />}
      {puzzle.type === "spot-error" && <SpotErrorPuzzle {...shared} />}
    </div>
  );
}