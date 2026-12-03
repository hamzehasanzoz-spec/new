import { useState } from "react";
import { AlertTriangle, Check, ChevronDown, FileText, Loader2, X } from "lucide-react";
import { reviewMaterialQuestion } from "@/lib/material-fns";
import { cn } from "@/lib/utils";

const CHECKS = [
  { key: "factCorrect", label: "Is the medical fact correct?", hint: "It matches the source excerpt and current practice." },
  { key: "answerUnambiguous", label: "Is the answer unambiguous?", hint: "Exactly one option is defensible." },
  { key: "explanationClear", label: "Is the explanation clear?", hint: "It says why the right answer is right." },
];

export function ReviewChecklist({ question, onReviewed }) {
  const [checks, setChecks] = useState({ factCorrect: false, answerUnambiguous: false, explanationClear: false });
  const [showSource, setShowSource] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const options = (() => {
    try {
      const parsed = JSON.parse(question.options_json || "[]");
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const allChecked = checks.factCorrect && checks.answerUnambiguous && checks.explanationClear;

  const submit = async (reject) => {
    setBusy(true);
    setError("");
    try {
      await reviewMaterialQuestion({ data: { id: question.id, ...checks, reject } });
      await onReviewed?.();
    } catch (err) {
      setError(err?.message || "The review could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-amber-400/25 bg-card/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-2.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-amber-300">
          <AlertTriangle className="h-2.5 w-2.5" />
          Pending review
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
          <FileText className="h-2.5 w-2.5" />
          {question.source_label}
        </span>
      </div>

      <p className="mt-2.5 text-[13px] font-medium leading-snug">{question.prompt}</p>

      <ul className="mt-2 space-y-1">
        {options.map((option, index) => (
          <li
            key={`${question.id}-${index}`}
            className={cn(
              "flex items-start gap-2 rounded-lg px-2.5 py-1.5 text-[12px] leading-snug",
              index === question.answer_index ? "bg-primary/10 text-foreground" : "text-muted-foreground",
            )}
          >
            <span className="font-mono text-[10px]">{String.fromCharCode(65 + index)}</span>
            <span className="flex-1">{option}</span>
            {index === question.answer_index && <Check className="mt-0.5 h-3 w-3 shrink-0 text-primary" strokeWidth={3} />}
          </li>
        ))}
      </ul>

      <p className="mt-2 rounded-lg border border-border/60 bg-background/40 px-2.5 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
        {question.explanation}
      </p>

      <button
        type="button"
        onClick={() => setShowSource((value) => !value)}
        className="mt-2 inline-flex items-center gap-1 text-[11px] text-muted-foreground transition-colors hover:text-primary"
      >
        <ChevronDown className={cn("h-3 w-3 transition-transform", showSource && "rotate-180")} />
        {showSource ? "Hide source excerpt" : "Check against the source excerpt"}
      </button>
      {showSource && (
        <blockquote className="mt-1.5 max-h-40 overflow-y-auto rounded-lg border border-border/60 bg-background/60 px-2.5 py-2 font-mono text-[10.5px] leading-relaxed text-muted-foreground">
          {question.excerpt || "No excerpt stored for this draft."}
        </blockquote>
      )}

      <div className="mt-3 space-y-1.5">
        {CHECKS.map((check) => (
          <label key={check.key} className="flex cursor-pointer items-start gap-2 rounded-lg px-1 py-1 hover:bg-secondary/30">
            <input
              type="checkbox"
              checked={checks[check.key]}
              onChange={(event) => setChecks((current) => ({ ...current, [check.key]: event.target.checked }))}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[hsl(var(--primary))]"
            />
            <span>
              <span className="block text-[12px] font-medium leading-snug">{check.label}</span>
              <span className="block text-[10.5px] leading-snug text-muted-foreground">{check.hint}</span>
            </span>
          </label>
        ))}
      </div>

      {error && <p className="mt-2 text-[11.5px] text-destructive">{error}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => submit(false)}
          disabled={!allChecked || busy}
          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11.5px] font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" strokeWidth={3} />}
          Reviewed and correct
        </button>
        <button
          type="button"
          onClick={() => submit(true)}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 px-3 py-1.5 text-[11.5px] font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive disabled:opacity-40"
        >
          <X className="h-3 w-3" />
          Discard
        </button>
      </div>

      <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
        Drafted by AI. All three checks are required before it can be played.
      </p>
    </div>
  );
}