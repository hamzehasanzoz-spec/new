import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Activity, AlertTriangle, Check, RotateCcw, ArrowLeft } from "lucide-react";
import { decisionLine } from "@/game/grandCaseData";

const ENDINGS = {
  stabilized: { label: "Patient stabilized", color: "#5CE08A", icon: Activity },
  crashed: { label: "Patient crashed", color: "#FF5C5C", icon: AlertTriangle },
  discharged: { label: "Discharged", color: "#7FB2FF", icon: Check },
};

export default function GrandCaseDebrief({ script, faculty, decisions, ending, stability, onRestart }) {
  const endingInfo = ENDINGS[ending] ?? ENDINGS.discharged;
  const EndingIcon = endingInfo.icon;
  const total = decisions.reduce((sum, decision) => sum + decision.points, 0);

  return (
    <div className="space-y-3">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium"
              style={{ background: `${endingInfo.color}1F`, color: endingInfo.color }}
            >
              <EndingIcon className="h-3 w-3" />
              {endingInfo.label}
            </span>
            <h2 className="mt-3 font-heading text-xl font-semibold tracking-tight text-white">
              Case scorecard
            </h2>
            <p className="mt-1 text-[11.5px] text-white/40">
              {script.title} · stability {stability}%
            </p>
          </div>
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="text-left"
          >
            <p
              className="num font-heading text-4xl font-semibold leading-none"
              style={{ color: faculty.accent }}
            >
              {total}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-white/35">points</p>
          </motion.div>
        </div>

        <ul className="mt-5 space-y-2 border-t border-white/[0.07] pt-4">
          {decisions.map((decision, index) => {
            const line = decisionLine(decision);
            return (
              <li key={`${decision.id}-${index}`} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-white/80">{line.title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-white/35">{line.detail}</p>
                </div>
                <span
                  className="num shrink-0 text-[12.5px] font-semibold"
                  style={{ color: decision.points >= 0 ? "#7BEBA3" : "#FF8B8B" }}
                >
                  {decision.points >= 0 ? `+${decision.points}` : decision.points}
                </span>
              </li>
            );
          })}
          {decisions.length === 0 && (
            <li className="text-[12px] text-white/35">No decisions were recorded.</li>
          )}
        </ul>
      </div>

      <div className="panel p-5 sm:p-6">
        <p className="eyebrow">Attending physician note</p>
        <p className="mt-2.5 text-[13px] leading-relaxed text-white/65">{script.attendingNote}</p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold"
            style={{ background: faculty.accent, color: faculty.accentInk }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Run it again
          </button>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[12px] font-medium text-white/75 transition-colors hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}