import { motion } from "framer-motion";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import { hasAbnormalVitals } from "@/game/mockData";

const VITALS = [
  { key: "hr", label: "HR" },
  { key: "bp", label: "BP" },
  { key: "spo2", label: "SpO₂" },
  { key: "rr", label: "RR" },
];

export default function PatientCard({ patient, frozen, wrong, onDragStart, onDrag, onDragEnd }) {
  const abnormal = hasAbnormalVitals(patient.vitals);

  return (
    <motion.div
      drag={!frozen}
      dragSnapToOrigin
      dragElastic={0.1}
      dragMomentum={false}
      whileDrag={{ scale: 1.05, zIndex: 40 }}
      onDragStart={onDragStart}
      onDrag={onDrag}
      onDragEnd={onDragEnd}
      className={cn(
        "relative w-[168px] shrink-0 sm:w-auto sm:min-w-0",
        frozen ? "cursor-default" : "cursor-grab active:cursor-grabbing"
      )}
      style={{ touchAction: "none" }}
    >
      <motion.div
        animate={wrong ? { x: [0, -9, 9, -7, 7, -4, 4, 0] } : { x: 0 }}
        transition={wrong ? { duration: 0.5, ease: "easeInOut" } : { duration: 0.2 }}
        className="min-h-[128px] rounded-2xl border-2 p-2.5"
        style={{
          borderColor: wrong
            ? "#FF5C5C"
            : abnormal
              ? "rgba(255, 92, 92, 0.6)"
              : "rgba(255, 255, 255, 0.12)",
          background: wrong
            ? "rgba(255, 92, 92, 0.2)"
            : abnormal
              ? "rgba(255, 92, 92, 0.07)"
              : "rgba(255, 255, 255, 0.035)",
          boxShadow: wrong ? "0 0 26px rgba(255, 92, 92, 0.5)" : "0 12px 30px -22px #000",
        }}
      >
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0">
            <p className="truncate text-[11.5px] font-semibold leading-tight text-white">
              {patient.name}
            </p>
            <p className="num mt-0.5 text-[9.5px] text-white/40">
              {patient.age}y · {patient.gender}
            </p>
          </div>
          {abnormal && <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-[#FF8B8B]" />}
        </div>

        <p className="mt-1.5 h-[28px] overflow-hidden text-[10px] leading-snug text-white/65">
          {patient.complaint}
        </p>

        <dl className="mt-1.5 grid grid-cols-2 gap-x-1.5 gap-y-0.5 border-t border-white/10 pt-1.5">
          {VITALS.map((vital) => (
            <div key={vital.key} className="flex items-baseline justify-between gap-1 overflow-hidden">
              <dt className="whitespace-nowrap text-[8px] uppercase tracking-[0.06em] text-white/30">
                {vital.label}
              </dt>
              <dd className="num whitespace-nowrap text-[9.5px] font-semibold text-white/85">
                {patient.vitals[vital.key]}
              </dd>
            </div>
          ))}
        </dl>
      </motion.div>
    </motion.div>
  );
}