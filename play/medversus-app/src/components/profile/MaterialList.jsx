import { useState } from "react";
import { FileText, Layers, Loader2, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { formatBytes, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { GenerateQuestionsButton } from "@/components/materials/GenerateQuestionsButton";
import { MaterialDrafts } from "@/components/materials/MaterialDrafts";

const STATUS = {
  processing: {
    label: "Processing",
    className: "border-amber-400/30 bg-amber-400/10 text-amber-300",
    dot: "bg-amber-300 animate-pulse",
  },
  ready: {
    label: "Ready",
    className: "border-primary/30 bg-primary/10 text-primary",
    dot: "bg-primary",
  },
  failed: {
    label: "Failed",
    className: "border-destructive/30 bg-destructive/10 text-destructive",
    dot: "bg-destructive",
  },
};

function StatusBadge({ status }) {
  const meta = STATUS[status] ?? STATUS.processing;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em]",
        meta.className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
      {meta.label}
    </span>
  );
}

export function MaterialList({ materials, onChanged, questions = [], onQuestionsChanged }) {
  const [busyId, setBusyId] = useState(null);

  const remove = async (id) => {
    setBusyId(id);
    try {
      await base44.entities.StudyMaterial.delete(id);
      await onChanged?.();
    } finally {
      setBusyId(null);
    }
  };

  const pending = questions.filter((question) => question.status === "pending");

  return (
    <section className="panel animate-rise p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-base font-semibold tracking-tight">Library</h2>
        <span className="label-mono">{materials.length} files</span>
      </div>

      {materials.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-[13px] text-muted-foreground">
          No materials yet. Upload your first set of notes above.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border/60">
          {materials.map((material) => {
            const mine = questions.filter((question) => question.material_id === material.id);
            const reviewed = mine.filter((question) => question.status === "reviewed").length;
            const waiting = mine.filter((question) => question.status === "pending").length;

            return (
              <li key={material.id} className="flex items-start gap-3 py-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-secondary/40 text-foreground/70">
                  <FileText className="h-4 w-4" strokeWidth={1.7} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{material.title || material.file_name}</p>
                  <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                    {(material.file_type || "file").toUpperCase()} · {formatBytes(material.file_size)} ·{" "}
                    {formatDate(material.created_date)}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <span className="inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-muted-foreground">
                      <Layers className="h-2.5 w-2.5" />
                      {reviewed} in your pool · {waiting} pending
                    </span>
                    {material.status === "ready" && (
                      <GenerateQuestionsButton material={material} onGenerated={onQuestionsChanged} />
                    )}
                  </div>
                </div>

                <StatusBadge status={material.status} />

                <button
                  type="button"
                  onClick={() => remove(material.id)}
                  disabled={busyId === material.id}
                  aria-label={`Delete ${material.title}`}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                >
                  {busyId === material.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {pending.length > 0 && (
        <div className="mt-6 border-t border-border/60 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="font-heading text-sm font-semibold tracking-tight">Drafts to review</h3>
            <span className="label-mono">{pending.length} waiting</span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
            AI drafts never enter the playable pool until you mark them reviewed and correct.
          </p>
          <div className="mt-3">
            <MaterialDrafts questions={pending} onChanged={onQuestionsChanged} />
          </div>
        </div>
      )}
    </section>
  );
}