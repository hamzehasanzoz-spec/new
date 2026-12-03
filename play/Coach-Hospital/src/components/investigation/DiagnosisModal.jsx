import { motion } from "framer-motion";
import { X } from "lucide-react";
import { diagnosisOptions } from "@/game/investigationData";
import OptionList from "@/components/game/OptionList";

export default function DiagnosisModal({ gameCase, faculty, selectedId, onSelect, onCancel, onConfirm }) {
  const options = diagnosisOptions(gameCase);

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0A0718]/85 p-4 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="w-full max-w-md rounded-3xl border border-white/[0.12] bg-[#1A1233] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-semibold tracking-tight text-white">
              Make a diagnosis
            </h2>
            <p className="mt-1 text-[11.5px] leading-relaxed text-white/40">
              Commit to one answer. A wrong diagnosis ends the case.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/10 text-white/45 transition-colors hover:text-white"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4">
          <OptionList
            options={options}
            selectedId={selectedId}
            onSelect={onSelect}
            accent={faculty.accent}
          />
        </div>

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-full border border-white/15 py-2.5 text-[12px] font-medium text-white/70 transition-colors hover:text-white"
          >
            Keep investigating
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={!selectedId}
            className="flex-1 rounded-full py-2.5 text-[12px] font-semibold transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-35"
            style={{ background: faculty.accent, color: faculty.accentInk }}
          >
            Confirm
          </button>
        </div>
      </motion.div>
    </div>
  );
}