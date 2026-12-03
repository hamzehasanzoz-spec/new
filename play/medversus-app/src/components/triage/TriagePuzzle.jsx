import { useRef, useState } from "react";
import { TriageBoard } from "@/components/triage/TriageBoard";
import { RapidCase } from "@/components/triage/RapidCase";
import { getTriageCase } from "@/data/triageCases";

export function TriagePuzzle({ track, onFinish }) {
  const caseData = getTriageCase(track);
  const [phase, setPhase] = useState("board");
  const score = useRef({ correct: 0, total: 0 });

  if (!caseData) return null;

  const addScore = (result) => {
    score.current = {
      correct: score.current.correct + result.correct,
      total: score.current.total + result.total,
    };
  };

  if (phase === "board") {
    return <TriageBoard caseData={caseData} onScored={addScore} onContinue={() => setPhase("rapid")} />;
  }

  return <RapidCase caseData={caseData} onScored={addScore} onContinue={() => onFinish(score.current)} />;
}