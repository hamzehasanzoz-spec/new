import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export default function FindingButton({ finding, revealed, pending, disabled, accent, onReveal }) {
  return (
    <button
      type="button"
      onClick={onReveal}
      disabled={revealed || pending || disabled}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-start transition-colors",
        revealed
          ? "border-white/[0.12] bg-white/[0.04]"
          : "border-white/[0.08] bg-white/[0.02] hover:border-white/25 disabled:cursor-not-allowed disabled:opacity-40"
      )}
    >
      <span
        className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[9px] font-semibold"
        style={{
          background: revealed ? `${accent}26` : "rgba(255,255,255,0.07)",
          color: revealed ? accent : "rgba(255,255,255,0.5)",
        }}
      >
        {pending ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : revealed ? (
          <Check className="h-3 w-3" />
        ) : (
          <span className="num">1</span>
        )}
      </span>
      <span
        className={cn(
          "flex-1 text-[12px] leading-snug",
          revealed ? "text-white/45" : "text-white/85"
        )}
      >
        {finding.label}
      </span>
      {revealed && <span className="shrink-0 text-[9px] text-white/25">revealed</span>}
    </button>
  );
}