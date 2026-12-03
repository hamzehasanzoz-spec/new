import { useRef, useState } from "react";
import { DuelRound } from "@/components/duel/DuelRound";
import { DetectiveRound } from "@/components/duel/DetectiveRound";
import { RankingRound } from "@/components/duel/RankingRound";
import { getDuelCase } from "@/data/duelCases";

export function DuelPuzzle({ track, onFinish }) {
  const caseData = getDuelCase(track);
  const [phase, setPhase] = useState("duel");
  const score = useRef({ correct: 0, total: 0 });

  if (!caseData) return null;

  const addScore = (result) => {
    score.current = {
      correct: score.current.correct + result.correct,
      total: score.current.total + result.total,
    };
  };

  if (phase === "duel") {
    return <DuelRound caseData={caseData} onScored={addScore} onContinue={() => setPhase("detective")} />;
  }

  if (phase === "detective") {
    return <DetectiveRound caseData={caseData} onScored={addScore} onContinue={() => setPhase("ranking")} />;
  }

  return <RankingRound caseData={caseData} onScored={addScore} onContinue={() => onFinish(score.current)} />;
}