import { AnimatePresence, motion } from "framer-motion";
import { FileText } from "lucide-react";
import VitalsGrid from "@/components/game/VitalsGrid";

export default function PatientChart({ gameCase, faculty, revealed, pendingLabel }) {
  return (
    <section className="panel flex flex-col p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10.5px] uppercase tracking-[0.16em] text-white/40">Patient chart</h2>
        <span className="num text-[10.5px] text-white/30">{revealed.length} findings</span>
      </div>

      <h3 className="mt-2.5 font-heading text-[17px] font-semibold leading-snug tracking-tight text-white">
        {gameCase.title}
      </h3>
      <p className="mt-1 text-[11px] text-white/40">
        {gameCase.patientInfo.age}-year-old {gameCase.patientInfo.gender.toLowerCase()} ·{" "}
        {gameCase.difficulty}
      </p>
      <p className="mt-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-[12px] leading-relaxed text-white/70">
        {gameCase.patientInfo.complaint}
      </p>

      <VitalsGrid vitals={gameCase.vitals} accent={faculty.accent} />

      <div className="mt-4 flex-1 border-t border-white/[0.07] pt-3">
        <p className="mb-2 text-[10.5px] uppercase tracking-[0.14em] text-white/30">Findings</p>

        {revealed.length === 0 && !pendingLabel ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center">
            <FileText className="h-4 w-4 text-white/25" />
            <p className="text-[11.5px] leading-relaxed text-white/30">
              Nothing revealed yet. Every investigation you order costs one time point.
            </p>
          </div>
        ) : (
          <ul className="max-h-[420px] space-y-2 overflow-y-auto pe-1 scrollbar-slim">
            <AnimatePresence initial={false}>
              {revealed.map((finding) => (
                <motion.li
                  key={finding.id}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-full px-2 py-0.5 text-[9px] font-medium"
                      style={{ background: faculty.accentSoft, color: faculty.accent }}
                    >
                      {finding.tabLabel}
                    </span>
                    <span className="truncate text-[10px] text-white/30">{finding.label}</span>
                  </div>
                  <p className="num mt-1.5 text-[12px] leading-relaxed text-white/70">
                    {finding.result}
                  </p>
                </motion.li>
              ))}
              {pendingLabel && (
                <motion.li
                  key="pending"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-3"
                >
                  <p className="animate-pulse text-[11.5px] text-white/40">
                    Running: {pendingLabel}…
                  </p>
                </motion.li>
              )}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </section>
  );
}