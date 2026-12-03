import { motion } from "framer-motion";
import { ArrowLeft, Check, RotateCcw, X } from "lucide-react";

function Row({ label, value, tone }) {
  const color = tone === "penalty" ? "#FF8B8B" : tone === "bonus" ? "#7BEBA3" : "white";
  return (
    <li className="flex items-center justify-between gap-3 text-[12px]">
      <span className="text-white/50">{label}</span>
      <span className="num font-medium" style={{ color }}>
        {value}
      </span>
    </li>
  );
}

export default function CaseResult({ gameCase, result, faculty, onExit, onRepeat }) {
  return (
    <div className="space-y-3">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="eyebrow">Case closed</p>
            <h2 className="mt-1.5 font-heading text-xl font-semibold tracking-tight text-white">
              {result.diagnosisCorrect ? "Correct diagnosis" : "Diagnosis missed"}
            </h2>
            <p className="mt-1 text-[11.5px] text-white/40">
              {gameCase.title} · {result.used} of 5 time points used
            </p>
          </div>
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <p
              className="num font-heading text-4xl font-semibold leading-none"
              style={{ color: faculty.accent }}
            >
              +{result.total}
            </p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-white/35">points</p>
          </motion.div>
        </div>

        <ul className="mt-4 space-y-1.5 border-t border-white/[0.07] pt-3">
          <Row label="Base score" value={`+${result.base}`} />
          <Row
            label={`Low-yield orders · ${result.lowYield} × 10`}
            value={`-${result.penalty}`}
            tone="penalty"
          />
          <Row label="Early diagnosis bonus" value={`+${result.bonus}`} tone="bonus" />
        </ul>
      </div>

      <div className="panel p-5 sm:p-6">
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-white/35">
              {result.diagnosisCorrect ? (
                <Check className="h-3 w-3 text-[#7BEBA3]" />
              ) : (
                <X className="h-3 w-3 text-[#FF8B8B]" />
              )}
              Diagnosis
            </p>
            <p className="mt-1.5 text-[12px] leading-snug text-white/80">{result.diagnosis}</p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3">
            <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-white/35">
              {result.treatmentCorrect ? (
                <Check className="h-3 w-3 text-[#7BEBA3]" />
              ) : (
                <X className="h-3 w-3 text-[#FF8B8B]" />
              )}
              Treatment
            </p>
            <p className="mt-1.5 text-[12px] leading-snug text-white/80">{result.treatment}</p>
          </div>
        </div>

        <p className="mt-4 text-[12.5px] leading-relaxed text-white/60">{gameCase.debrief}</p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRepeat}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold"
            style={{ background: faculty.accent, color: faculty.accentInk }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Repeat case
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[12px] font-medium text-white/75 transition-colors hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All cases
          </button>
        </div>
      </div>
    </div>
  );
}