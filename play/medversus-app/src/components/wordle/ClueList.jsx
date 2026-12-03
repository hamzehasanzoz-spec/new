import { cn } from "@/lib/utils";

export function ClueList({ clues, revealed }) {
  return (
    <ol className="space-y-2.5">
      {clues.slice(0, revealed).map((clue, index) => (
        <li key={clue} className="rounded-xl border border-border/70 bg-card/40 px-4 py-3">
          <div className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[9px]",
                index === revealed - 1
                  ? "border-primary/45 bg-primary/10 text-primary"
                  : "border-border/70 text-muted-foreground",
              )}
            >
              {index + 1}
            </span>
            <p className="text-[13px] leading-relaxed text-foreground/85">{clue}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}