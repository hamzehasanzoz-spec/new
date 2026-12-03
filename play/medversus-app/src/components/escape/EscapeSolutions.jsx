import { Check } from "lucide-react";

export function EscapeSolutions({ room }) {
  return (
    <div className="mt-6 space-y-4">
      <p className="label-mono">The solution, step by step</p>
      {room.puzzles.map((puzzle, index) => (
        <div key={puzzle.id} className="panel p-5">
          <p className="label-mono">
            {index + 1} · {puzzle.type}
          </p>
          <p className="mt-3 text-sm font-medium leading-snug">{puzzle.prompt}</p>
          <p className="mt-3 inline-flex items-start gap-2 rounded-lg border border-primary/25 bg-primary/[0.07] px-3 py-2 text-[13px] font-medium text-foreground">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={2.6} />
            {puzzle.options[puzzle.answer]}
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{puzzle.explanation}</p>
        </div>
      ))}
    </div>
  );
}