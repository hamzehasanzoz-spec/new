import { useEffect, useRef, useState } from "react";
import { Clock, ArrowLeft } from "lucide-react";
import { useGame } from "@/game/GameContext";
import { formatClock } from "@/lib/time";
import PatientHeader from "@/components/game/PatientHeader";
import PhaseSteps from "@/components/game/PhaseSteps";
import QuestionList from "@/components/game/QuestionList";
import TestList from "@/components/game/TestList";
import OptionList from "@/components/game/OptionList";
import DebriefPanel from "@/components/game/DebriefPanel";

export default function CasePlayer({ gameCase, timeLimit }) {
  const {
    faculty,
    currentGameState,
    askQuestion,
    orderTest,
    setDiagnosis,
    setTreatment,
    goToPhase,
    finishCase,
    resetGame,
    startCase,
  } = useGame();

  const { phase, askedQuestions, orderedTests, diagnosisId, treatmentId, result } = currentGameState;
  const [remaining, setRemaining] = useState(timeLimit ?? null);
  const finishedRef = useRef(false);

  useEffect(() => {
    finishedRef.current = false;
    setRemaining(timeLimit ?? null);
  }, [gameCase.id, timeLimit]);

  useEffect(() => {
    if (!timeLimit || phase === "debrief") return undefined;
    const id = window.setInterval(() => {
      setRemaining((r) => (r === null ? null : Math.max(0, r - 1)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timeLimit, phase]);

  useEffect(() => {
    if (!timeLimit || phase === "debrief" || finishedRef.current) return;
    if (remaining === 0) {
      finishedRef.current = true;
      finishCase(0);
    }
  }, [remaining, timeLimit, phase, finishCase]);

  const submit = () => {
    const bonus = timeLimit && remaining ? Math.floor(remaining / 10) : 0;
    finishedRef.current = true;
    finishCase(bonus);
  };

  const timer =
    timeLimit && phase !== "debrief" ? (
      <span
        className="num flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold"
        style={{
          borderColor: remaining <= 60 ? "rgba(255,107,107,0.5)" : "rgba(255,255,255,0.12)",
          color: remaining <= 60 ? "#FF8B8B" : "white",
        }}
      >
        <Clock className="h-3.5 w-3.5" />
        {formatClock(remaining ?? 0)}
      </span>
    ) : null;

  if (phase === "debrief" && result) {
    return (
      <DebriefPanel
        gameCase={gameCase}
        result={result}
        onLeave={resetGame}
        onReplay={() => startCase(gameCase.id, currentGameState.mode)}
      />
    );
  }

  return (
    <div className="space-y-4">
      <PatientHeader gameCase={gameCase} timer={timer} onLeave={resetGame} />
      <PhaseSteps phase={phase} accent={faculty.accent} />

      {phase === "investigate" && (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            <section className="panel p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-heading text-[13.5px] font-semibold text-white">Ask the patient</h2>
                <span className="num text-[10.5px] text-white/35">
                  {askedQuestions.length}/{gameCase.historyQuestions.length}
                </span>
              </div>
              <QuestionList
                questions={gameCase.historyQuestions}
                asked={askedQuestions}
                onAsk={askQuestion}
                accent={faculty.accent}
              />
            </section>

            <section className="panel p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-heading text-[13.5px] font-semibold text-white">Order the workup</h2>
                <span className="num text-[10.5px] text-white/35">
                  {orderedTests.length}/{gameCase.tests.length}
                </span>
              </div>
              <TestList
                tests={gameCase.tests}
                ordered={orderedTests}
                onOrder={orderTest}
                accent={faculty.accent}
              />
            </section>
          </div>

          <div className="panel flex flex-wrap items-center justify-between gap-3 p-4">
            <p className="text-[11px] text-white/35">
              Every extra test trims your efficiency bonus — order what the case actually needs.
            </p>
            <button
              type="button"
              onClick={() => goToPhase("diagnose")}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold"
              style={{ background: faculty.accent, color: faculty.accentInk }}
            >
              Continue to diagnosis
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </>
      )}

      {phase === "diagnose" && (
        <section className="panel p-4 sm:p-5">
          <h2 className="font-heading text-[13.5px] font-semibold text-white">Commit to a diagnosis</h2>
          <p className="mt-1 text-[11.5px] text-white/40">
            {askedQuestions.length} history answers · {orderedTests.length} tests in hand
          </p>
          <div className="mt-4">
            <OptionList
              options={gameCase.diagnoses}
              selectedId={diagnosisId}
              onSelect={setDiagnosis}
              accent={faculty.accent}
            />
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={!diagnosisId}
              onClick={() => goToPhase("treat")}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
              style={{ background: faculty.accent, color: faculty.accentInk }}
            >
              Confirm diagnosis
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {phase === "treat" && (
        <section className="panel p-4 sm:p-5">
          <h2 className="font-heading text-[13.5px] font-semibold text-white">Choose the management</h2>
          <p className="mt-1 text-[11.5px] text-white/40">What happens to this patient next?</p>
          <div className="mt-4">
            <OptionList
              options={gameCase.treatment}
              selectedId={treatmentId}
              onSelect={setTreatment}
              accent={faculty.accent}
            />
          </div>
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              disabled={!treatmentId}
              onClick={submit}
              className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
              style={{ background: faculty.accent, color: faculty.accentInk }}
            >
              Submit case
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}