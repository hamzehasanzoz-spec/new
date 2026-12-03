import { motion } from "framer-motion";
import { RotateCcw, ArrowLeft } from "lucide-react";
import { getFaculty } from "@/game/mockData";

export default function DebriefPanel({ gameCase, result, onLeave, onReplay }) {
  const faculty = getFaculty(gameCase.faculty);
  const correctDiagnosis = gameCase.diagnoses.find((d) => d.isCorrect);
  const correctTreatment = gameCase.treatment.find((t) => t.isCorrect);
  const solved = result.diagnosisCorrect && result.treatmentCorrect;

  const rows = [
    { label: "Correct diagnosis", value: result.diagnosisPoints, max: 40 },
    { label: "Correct treatment", value: result.treatmentPoints, max: 30 },
    {
      label: `Efficiency bonus · ${result.testsOrdered} test${result.testsOrdered === 1 ? "" : "s"} ordered`,
      value: result.efficiencyPoints,
      max: 30,
    },
  ];
  if (result.timeBonus > 0) rows.push({ label: "Time bonus", value: result.timeBonus, max: 30 });

  return (
    <div className="space-y-4">
      <div className="panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
          <div>
            <p className="eyebrow">Case debrief</p>
            <h2 className="mt-1.5 font-heading text-xl font-semibold tracking-tight text-white">
              {solved ? "Case solved" : "Case reviewed"}
            </h2>
            <p className="mt-1 text-[11.5px] text-white/40">
              {gameCase.title} · {faculty.label}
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
              +{result.total}
            </p>
            <p className="mt-1 text-[10.5px] uppercase tracking-[0.14em] text-white/35">points</p>
          </motion.div>
        </div>

        <div className="border-t border-white/[0.07] px-5 py-4 sm:px-6">
          <ul className="space-y-2">
            {rows.map((row) => (
              <li key={row.label} className="flex items-center justify-between gap-3 text-[12px]">
                <span className="text-white/50">{row.label}</span>
                <span className="num font-medium text-white/90">+{row.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="panel p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
            <p className="eyebrow">Correct diagnosis</p>
            <p className="mt-1.5 text-[12.5px] leading-snug text-white/85">
              {correctDiagnosis?.label}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5">
            <p className="eyebrow">Correct treatment</p>
            <p className="mt-1.5 text-[12.5px] leading-snug text-white/85">
              {correctTreatment?.label}
            </p>
          </div>
        </div>
        <p className="mt-4 text-[13px] leading-relaxed text-white/60">{gameCase.debrief}</p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-[12px] font-semibold"
            style={{ background: faculty.accent, color: faculty.accentInk }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Repeat case
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-[12px] font-medium text-white/75 transition-colors hover:border-white/30 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to cases
          </button>
        </div>
      </div>
    </div>
  );
}