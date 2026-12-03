import { Clock } from "lucide-react";
import { formatClock } from "@/lib/time";

export default function TriageTimer({ secondsLeft, total }) {
  const pct = Math.max(0, Math.min(100, (secondsLeft / total) * 100));
  const color = pct > 50 ? "#5CE08A" : pct > 20 ? "#FFD166" : "#FF5C5C";

  return (
    <div className="panel px-4 py-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] text-white/45">
          <Clock className="h-3.5 w-3.5" style={{ color }} />
          Time left
        </span>
        <span
          className="num font-heading text-[15px] font-semibold leading-none"
          style={{ color }}
        >
          {formatClock(secondsLeft)}
        </span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-500 ease-linear"
          style={{ width: `${pct}%`, background: color, boxShadow: `0 0 12px ${color}` }}
        />
      </div>
    </div>
  );
}