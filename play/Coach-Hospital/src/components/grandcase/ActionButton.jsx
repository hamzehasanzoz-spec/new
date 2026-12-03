import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const LETTERS = ["A", "B", "C", "D"];

export default function ActionButton({ action, index, accent, onChoose }) {
  return (
    <button
      type="button"
      onClick={() => onChoose(action)}
      className={cn(
        "group flex w-full items-center gap-3 rounded-2xl border border-white/[0.09] bg-white/[0.03] px-4 py-3.5 text-start transition-all",
        "hover:border-white/25 hover:bg-white/[0.06]"
      )}
    >
      <span
        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-semibold"
        style={{ background: `${accent}22`, color: accent }}
      >
        {LETTERS[index] ?? index + 1}
      </span>
      <span className="flex-1 text-[13px] leading-snug text-white/85">{action.label}</span>
      <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-white/20 transition-transform group-hover:-translate-x-0.5 group-hover:text-white/60" />
    </button>
  );
}