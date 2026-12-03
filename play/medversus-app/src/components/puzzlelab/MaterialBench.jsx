import { useMemo, useState } from "react";
import { FileUp, Layers, Play, Sparkles } from "lucide-react";
import { MaterialDrafts } from "@/components/materials/MaterialDrafts";
import { GenerateQuestionsButton } from "@/components/materials/GenerateQuestionsButton";

export function MaterialBench({ materials, pending, reviewed, onChanged, onPlay }) {
  const ready = materials.filter((material) => material.status === "ready");
  const [selectedId, setSelectedId] = useState(ready[0]?.id ?? "");
  const selected = useMemo(
    () => ready.find((material) => material.id === selectedId) ?? ready[0],
    [ready, selectedId],
  );

  return (
    <section className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="label-mono">From your materials</p>
            <h2 className="mt-2 font-heading text-base font-semibold tracking-tight">Draft questions from one file</h2>
            <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">
              The AI reads one uploaded file and drafts three multiple-choice questions grounded only in its own text.
              Every draft waits for your review before it can be played.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-primary">
            <Layers className="h-3 w-3" />
            {reviewed.length} in your pool
          </span>
        </div>

        {ready.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-border/70 px-4 py-5 text-center text-[12px] text-muted-foreground">
            No processed files yet. Upload a PDF, PPTX or DOCX on your profile page first.
          </p>
        ) : (
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={selected?.id ?? ""}
              onChange={(event) => setSelectedId(event.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-border/70 bg-background/50 px-3 py-2 text-[12.5px] outline-none focus:border-primary/50"
            >
              {ready.map((material) => (
                <option key={material.id} value={material.id}>
                  {material.file_name || material.title}
                </option>
              ))}
            </select>
            {selected && (
              <GenerateQuestionsButton
                material={selected}
                onGenerated={onChanged}
                label="Generate from my materials"
              />
            )}
          </div>
        )}

        {selected && (
          <p className="mt-2 inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            <FileUp className="h-2.5 w-2.5" />
            Source label: From uploaded file: {selected.file_name || selected.title}
          </p>
        )}
      </div>

      <div className="panel p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <p className="label-mono">Drafts to review</p>
          </div>
          <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
            {pending.length} waiting
          </span>
        </div>

        <div className="mt-3">
          <MaterialDrafts questions={pending} onChanged={onChanged} />
        </div>

        <button
          type="button"
          onClick={onPlay}
          disabled={reviewed.length === 0}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-[13px] font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Play className="h-3.5 w-3.5" />
          {reviewed.length === 0
            ? "Review a draft to unlock your pool"
            : `Play ${reviewed.length} reviewed question${reviewed.length === 1 ? "" : "s"}`}
        </button>
      </div>
    </section>
  );
}