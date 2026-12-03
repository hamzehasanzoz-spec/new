import { motion } from "framer-motion";
import { RotateCcw, Trophy } from "lucide-react";

export default function GameOverModal({ score, stats, cleared, faculty, onReplay }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0A0718]/85 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="w-full max-w-sm rounded-3xl border border-white/[0.12] bg-[#1A1233] p-6 text-center shadow-2xl"
      >
        <span
          className="mx-auto grid h-12 w-12 place-items-center rounded-2xl"
          style={{ background: faculty.accentSoft, color: faculty.accent }}
        >
          <Trophy className="h-5 w-5" />
        </span>

        <h2 className="mt-3 font-heading text-xl font-semibold tracking-tight text-white">
          {cleared ? "Waiting room cleared" : "Time's up"}
        </h2>
        <p className="mt-1 text-[11.5px] leading-relaxed text-white/40">
          {cleared
            ? "Every patient sorted before the clock ran out."
            : "The shift is over — here is how you triaged."}
        </p>

        <p className="num mt-4 font-heading text-4xl font-semibold leading-none" style={{ color: faculty.accent }}>
          {score}
        </p>
        <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-white/35">final score</p>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-[#5CE08A]/30 bg-[#5CE08A]/10 py-2.5">
            <p className="num font-heading text-lg font-semibold leading-none text-[#7BEBA3]">
              {stats.correct}
            </p>
            <p className="mt-1 text-[10px] text-white/40">Correct</p>
          </div>
          <div className="rounded-xl border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 py-2.5">
            <p className="num font-heading text-lg font-semibold leading-none text-[#FF8B8B]">
              {stats.wrong}
            </p>
            <p className="mt-1 text-[10px] text-white/40">Incorrect</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onReplay}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[12.5px] font-semibold transition-transform hover:scale-[1.01]"
          style={{ background: faculty.accent, color: faculty.accentInk }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Play again
        </button>
      </motion.div>
    </div>
  );
}