import { motion } from "framer-motion";

export default function StabilityBar({ value }) {
  const color = value > 60 ? "#5CE08A" : value > 30 ? "#FFD166" : "#FF5C5C";

  return (
    <div className="panel px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="text-[9.5px] uppercase tracking-[0.2em] text-white/40">
          Patient stability
        </span>
        <span className="num text-[13px] font-semibold leading-none" style={{ color }}>
          {value}%
        </span>
      </div>
      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
        <motion.div
          animate={{ width: `${value}%` }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="h-full rounded-full"
          style={{ background: color, boxShadow: `0 0 14px ${color}` }}
        />
      </div>
    </div>
  );
}