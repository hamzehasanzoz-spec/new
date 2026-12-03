import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useGame } from "@/game/GameContext";
import StabilityBar from "@/components/grandcase/StabilityBar";
import GrandCaseIntro from "@/components/grandcase/GrandCaseIntro";
import GrandCaseDebrief from "@/components/grandcase/GrandCaseDebrief";
import ActionButton from "@/components/grandcase/ActionButton";

const PENDING_MS = 3000;

export default function GrandCaseEngine({ script, faculty }) {
  const { addScore } = useGame();

  const [phase, setPhase] = useState("intro");
  const [nodeId, setNodeId] = useState(script.start);
  const [stability, setStability] = useState(100);
  const [decisions, setDecisions] = useState([]);
  const [lastAction, setLastAction] = useState(null);
  const [ending, setEnding] = useState(null);

  const timers = useRef([]);
  const scored = useRef(false);

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const node = script.steps[nodeId] ?? { narrative: "", actions: [] };

  const choose = (action) => {
    if (phase !== "step") return;

    setDecisions((list) => [...list, action]);
    setStability((value) => Math.max(0, Math.min(100, value + (action.stability ?? 0))));
    setLastAction(action);

    if (action.pending) {
      setPhase("pending");
      timers.current.push(window.setTimeout(() => setPhase("outcome"), PENDING_MS));
    } else {
      setPhase("outcome");
    }
  };

  const finish = (end) => {
    setEnding(end);
    setPhase("debrief");
    if (scored.current) return;
    scored.current = true;
    const total = decisions.reduce((sum, decision) => sum + decision.points, 0);
    addScore(Math.max(0, total));
  };

  const proceed = () => {
    if (stability <= 0) {
      finish("crashed");
      return;
    }
    if (lastAction?.end) {
      finish(lastAction.end);
      return;
    }
    if (lastAction?.next) {
      setNodeId(lastAction.next);
      setPhase("step");
      return;
    }
    finish("discharged");
  };

  const restart = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    scored.current = false;
    setPhase("intro");
    setNodeId(script.start);
    setStability(100);
    setDecisions([]);
    setLastAction(null);
    setEnding(null);
  };

  if (phase === "intro") {
    return <GrandCaseIntro script={script} faculty={faculty} onBegin={() => setPhase("step")} />;
  }

  if (phase === "debrief") {
    return (
      <GrandCaseDebrief
        script={script}
        faculty={faculty}
        decisions={decisions}
        ending={ending}
        stability={stability}
        onRestart={restart}
      />
    );
  }

  const isOutcome = phase === "outcome";

  return (
    <div className="space-y-3">
      <StabilityBar value={stability} />

      <div className="panel min-h-[220px] p-5 sm:p-7">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${nodeId}-${phase}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: "easeOut" }}
          >
            {phase === "pending" ? (
              <div className="flex flex-col items-center gap-3 py-12 text-center">
                <Loader2 className="h-5 w-5 animate-spin" style={{ color: faculty.accent }} />
                <p className="font-heading text-[15px] font-semibold text-white">Pending…</p>
                <p className="text-[12px] text-white/45">{lastAction?.pending?.label}</p>
                <p className="text-[10.5px] text-white/25">
                  Results take a few hours. Stay with the patient.
                </p>
              </div>
            ) : (
              <>
                <p className="eyebrow">{isOutcome ? "Result" : script.title}</p>

                {isOutcome && lastAction?.pending && (
                  <div className="mt-3 rounded-xl border border-white/[0.09] bg-white/[0.03] p-3">
                    <p className="text-[9.5px] uppercase tracking-[0.14em] text-white/30">
                      {lastAction.pending.label}
                    </p>
                    <p className="num mt-1 text-[12.5px] leading-relaxed text-white/70">
                      {lastAction.pending.result}
                    </p>
                  </div>
                )}

                <p className="mt-3 text-[14.5px] leading-relaxed text-white/85">
                  {isOutcome ? lastAction?.outcome : node.narrative}
                </p>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {phase === "step" && (
        <div className="space-y-2">
          {node.actions.map((action, index) => (
            <ActionButton
              key={action.id}
              action={action}
              index={index}
              accent={faculty.accent}
              onChoose={choose}
            />
          ))}
        </div>
      )}

      {phase === "outcome" && (
        <button
          type="button"
          onClick={proceed}
          className="w-full rounded-full py-3 text-[12.5px] font-semibold transition-transform hover:scale-[1.01]"
          style={{ background: faculty.accent, color: faculty.accentInk }}
        >
          {stability <= 0 || lastAction?.end ? "See debrief" : "Continue"}
        </button>
      )}
    </div>
  );
}