import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { generateMaterialQuestions } from "@/lib/material-fns";
import { cn } from "@/lib/utils";

export function GenerateQuestionsButton({ material, onGenerated, className, label = "Generate questions" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      await generateMaterialQuestions({ data: { materialId: material.id } });
      await onGenerated?.();
    } catch (err) {
      setError(err?.message || "Questions could not be generated from this file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={run}
        disabled={busy || material.status !== "ready"}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-[11px] font-medium text-primary transition-colors hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-40",
        )}
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
        {busy ? "Reading the file…" : label}
      </button>
      {error && <p className="mt-1 max-w-xs text-[10.5px] leading-snug text-destructive">{error}</p>}
    </div>
  );
}