import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export default function OptionList({ options, selectedId, onSelect, accent }) {
  return (
    <div className="space-y-2">
      {options.map((option, index) => {
        const selected = option.id === selectedId;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onSelect(option.id)}
            className={cn(
              "flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-start transition-colors",
              selected ? "" : "border-white/[0.08] bg-white/[0.02] hover:border-white/25"
            )}
            style={
              selected
                ? { borderColor: `${accent}80`, background: `${accent}14` }
                : undefined
            }
          >
            <span
              className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-semibold"
              style={{
                borderColor: selected ? accent : "rgba(255,255,255,0.18)",
                background: selected ? accent : "transparent",
                color: selected ? "#0B0A1A" : "rgba(255,255,255,0.45)",
              }}
            >
              {selected ? <Check className="h-3 w-3" /> : index + 1}
            </span>
            <span
              className={cn(
                "flex-1 text-[12.5px] leading-relaxed",
                selected ? "text-white" : "text-white/75"
              )}
            >
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}