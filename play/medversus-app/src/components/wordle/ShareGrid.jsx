import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function ShareGrid({ grid, number, trackLabel, solved, cluesUsed }) {
  const [copied, setCopied] = useState(false);
  const share = `Meddy Buddy · MedWordle #${number}\n${grid}\n${
    solved ? `Solved on clue ${cluesUsed}` : "Out of clues"
  } · ${trackLabel}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(share);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-6 rounded-xl border border-border/70 bg-background/40 p-4 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="label-mono">Share your grid</p>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">No diagnosis shown</span>
      </div>

      <p className="mt-3 text-2xl leading-none tracking-[0.18em]">{grid}</p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[11px] text-muted-foreground">
          MedWordle #{number} · {trackLabel}
        </p>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-2 rounded-lg border border-border/80 px-3 py-2 text-xs font-medium transition-colors hover:border-primary/40 hover:text-primary"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy result"}
        </button>
      </div>
    </div>
  );
}