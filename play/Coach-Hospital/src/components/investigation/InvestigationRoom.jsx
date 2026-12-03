import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Clock } from "lucide-react";
import { getFaculty } from "@/game/mockData";
import { INVESTIGATION_TABS, findingsFor } from "@/game/investigationData";
import { useGame } from "@/game/GameContext";
import PatientChart from "@/components/investigation/PatientChart";
import InvestigationPanel from "@/components/investigation/InvestigationPanel";
import DiagnosisModal from "@/components/investigation/DiagnosisModal";
import TreatmentPanel from "@/components/investigation/TreatmentPanel";
import CaseResult from "@/components/investigation/CaseResult";

const TIME_POINTS = 5;
const BASE_POINTS = 50;
const LOW_YIELD_PENALTY = 10;
const EARLY_BONUS = 20;
const REVEAL_MS = 2000;

export default function InvestigationRoom({ gameCase, onExit }) {
  const { addScore } = useGame();
  const faculty = getFaculty(gameCase.faculty);

  const [timePoints, setTimePoints] = useState(TIME_POINTS);
  const [revealed, setRevealed] = useState([]);
  const [pendingId, setPendingId] = useState(null);
  const [activeTab, setActiveTab] = useState("history");
  const [phase, setPhase] = useState("investigate");
  const [diagnosisOpen, setDiagnosisOpen] = useState(false);
  const [diagnosisId, setDiagnosisId] = useState(null);
  const [treatmentId, setTreatmentId] = useState(null);
  const [result, setResult] = useState(null);

  const timeouts = useRef([]);
  useEffect(() => () => timeouts.current.forEach((id) => window.clearTimeout(id)), []);

  const reveal = (tab, finding) => {
    if (phase !== "investigate" || pendingId || timePoints === 0) return;
    if (revealed.some((item) => item.id === finding.id)) return;

    setTimePoints((points) => points - 1);
    setPendingId(finding.id);
    const id = window.setTimeout(() => {
      setRevealed((list) => [...list, { ...finding, tabLabel: tab.label }]);
      setPendingId(null);
    }, REVEAL_MS);
    timeouts.current.push(id);
  };

  const finish = (diagnosisCorrect, treatmentCorrect) => {
    const lowYield = revealed.filter((item) => !item.highYield).length;
    const base = diagnosisCorrect ? BASE_POINTS : 0;
    const penalty = lowYield * LOW_YIELD_PENALTY;
    const bonus = diagnosisCorrect && timePoints < TIME_POINTS ? EARLY_BONUS : 0;
    const total = Math.max(0, base - penalty + bonus);

    setResult({
      diagnosisCorrect,
      treatmentCorrect,
      base,
      penalty,
      bonus,
      total,
      lowYield,
      used: TIME_POINTS - timePoints,
      diagnosis: gameCase.diagnoses.find((d) => d.isCorrect)?.label,
      treatment: gameCase.treatment.find((t) => t.isCorrect)?.label,
    });
    setPhase("result");
    addScore(total);
  };

  const confirmDiagnosis = () => {
    const option = gameCase.diagnoses.find((d) => d.id === diagnosisId);
    if (!option) return;
    setDiagnosisOpen(false);
    if (option.isCorrect) {
      setPhase("treatment");
      return;
    }
    finish(false, false);
  };

  const confirmTreatment = () => {
    const option = gameCase.treatment.find((t) => t.id === treatmentId);
    if (!option) return;
    finish(true, Boolean(option.isCorrect));
  };

  const reset = () => {
    timeouts.current.forEach((id) => window.clearTimeout(id));
    timeouts.current = [];
    setTimePoints(TIME_POINTS);
    setRevealed([]);
    setPendingId(null);
    setActiveTab("history");
    setPhase("investigate");
    setDiagnosisOpen(false);
    setDiagnosisId(null);
    setTreatmentId(null);
    setResult(null);
  };

  const pendingFinding = pendingId
    ? INVESTIGATION_TABS.map((tab) =>
        findingsFor(gameCase.id, tab.id).find((finding) => finding.id === pendingId)
      ).find(Boolean)
    : null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-[11px] text-white/55 transition-colors hover:border-white/25 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All cases
        </button>

        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5">
          <Clock className="h-3.5 w-3.5" style={{ color: faculty.accent }} />
          <span className="flex items-center gap-1">
            {Array.from({ length: TIME_POINTS }).map((_, index) => (
              <span
                key={index}
                className="h-1.5 w-4 rounded-full transition-colors"
                style={{
                  background: index < timePoints ? faculty.accent : "rgba(255,255,255,0.14)",
                }}
              />
            ))}
          </span>
          <span className="num text-[11.5px] font-semibold text-white">
            {timePoints}/{TIME_POINTS}
          </span>
        </div>
      </div>

      {phase === "result" && result ? (
        <CaseResult
          gameCase={gameCase}
          result={result}
          faculty={faculty}
          onExit={onExit}
          onRepeat={reset}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <PatientChart
            gameCase={gameCase}
            faculty={faculty}
            revealed={revealed}
            pendingLabel={pendingFinding?.label}
          />
          {phase === "investigate" ? (
            <InvestigationPanel
              gameCase={gameCase}
              faculty={faculty}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              revealed={revealed}
              pendingId={pendingId}
              timePoints={timePoints}
              onReveal={reveal}
              onMakeDiagnosis={() => setDiagnosisOpen(true)}
            />
          ) : (
            <TreatmentPanel
              gameCase={gameCase}
              faculty={faculty}
              treatmentId={treatmentId}
              onSelect={setTreatmentId}
              onConfirm={confirmTreatment}
            />
          )}
        </div>
      )}

      {diagnosisOpen && (
        <DiagnosisModal
          gameCase={gameCase}
          faculty={faculty}
          selectedId={diagnosisId}
          onSelect={setDiagnosisId}
          onCancel={() => setDiagnosisOpen(false)}
          onConfirm={confirmDiagnosis}
        />
      )}
    </div>
  );
}