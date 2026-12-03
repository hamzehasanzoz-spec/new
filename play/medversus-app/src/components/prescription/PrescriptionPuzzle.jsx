import { useRef, useState } from "react";
import { BuildRound } from "@/components/prescription/BuildRound";
import { DeprescribeRound } from "@/components/prescription/DeprescribeRound";
import { getPrescriptionCase } from "@/data/prescriptionCases";

export function PrescriptionPuzzle({ track, onFinish }) {
  const caseData = getPrescriptionCase(track);
  const [phase, setPhase] = useState("build");
  const score = useRef({ correct: 0, total: 0 });

  if (!caseData) return null;

  const addScore = (result) => {
    score.current = {
      correct: score.current.correct + result.correct,
      total: score.current.total + result.total,
    };
  };

  if (phase === "build") {
    return <BuildRound caseData={caseData} onScored={addScore} onContinue={() => setPhase("deprescribe")} />;
  }

  return (
    <DeprescribeRound
      caseData={caseData}
      onScored={addScore}
      onContinue={() => onFinish(score.current)}
    />
  );
}