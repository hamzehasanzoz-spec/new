import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: "investigate", label: "Investigate" },
  { id: "diagnose", label: "Diagnose" },
  { id: "treat", label: "Treat" },
];

export default function PhaseSteps({ phase, accent }) {
  const activeIndex = phase === "debrief" ? STEPS.length : STEPS.findIndex((s) => s.id === phase);

  return (
    <ol className="flex items-center gap-2">
      {STEPS.map((step, i) => {
        const done = i < activeIndex;
        const active = i === activeIndex;
        return (
          <li key={step.id} className="flex flex-1 items-center gap-2">
            <span
              className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold transition-colors"
              style={{
                background: done || active ? accent : "rgba(255,255,255,0.06)",
                color: done || active ? "#0B0A1A" : "rgba(255,255,255,0.4)",
              }}
            >
              {done ? <Check className="h-3 w-3" /> : i + 1}
            </span>
            <span
              className={cn(
                "whitespace-nowrap text-[11.5px]",
                active ? "font-medium text-white" : "text-white/40"
              )}
            >
              {step.label}
            </span>
            {i < STEPS.length - 1 && <span className="h-px flex-1 bg-white/10" />}
          </li>
        );
      })}
    </ol>
  );
}