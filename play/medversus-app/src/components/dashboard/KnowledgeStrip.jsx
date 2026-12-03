import { ArrowUpRight, BookOpen } from "lucide-react";

export function KnowledgeStrip({ readyCount, processingCount, onOpen }) {
  return (
    <section className="panel animate-rise flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/80 bg-secondary/60 text-foreground/80">
          <BookOpen className="h-4 w-4" strokeWidth={1.8} />
        </span>
        <div>
          <p className="text-sm font-medium">Knowledge sources</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {readyCount} {readyCount === 1 ? "file" : "files"} ready for the question engine
            {processingCount > 0 ? ` · ${processingCount} still processing` : ""}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpen}
        className="inline-flex items-center gap-1.5 self-start rounded-lg border border-border/80 px-3.5 py-2 text-xs font-medium text-foreground/85 transition-colors hover:border-primary/40 hover:text-primary sm:self-auto"
      >
        Manage library
        <ArrowUpRight className="h-3.5 w-3.5" />
      </button>
    </section>
  );
}