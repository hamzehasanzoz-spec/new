import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, X } from "lucide-react";
import { getTrack } from "@/data/tracks";
import { ShareGrid } from "@/components/wordle/ShareGrid";
import { TutorLauncher } from "@/components/tutor/TutorLauncher";

export function WordleResult({ track, puzzle, record }) {
  const trackInfo = getTrack(track);
  const trackLabel = trackInfo?.label ?? track;
  const solved = Boolean(record.solved);

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="panel p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-primary">
            MedWordle #{record.puzzle_number ?? puzzle.number}
          </span>
          <span
            className={
              solved
                ? "inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-primary/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-primary"
                : "inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-400/10 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-amber-300"
            }
          >
            {solved ? <Check className="h-3 w-3" strokeWidth={3} /> : <X className="h-3 w-3" strokeWidth={3} />}
            {solved ? `Solved on clue ${record.clues_used}` : "Out of clues"}
          </span>
        </div>

        <h1 className="mt-4 font-heading text-2xl font-semibold tracking-tight">{puzzle.answer}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {solved
            ? `You named it with ${record.clues_used} of 6 clues revealed.`
            : "All six clues were on the table. Read the discriminators below and it will be yours tomorrow."}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3 text-center">
            <p className="font-heading text-sm font-semibold">{record.clues_used}/6</p>
            <p className="label-mono mt-1 text-[8px]">Clues</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3 text-center">
            <p className="font-heading text-sm font-semibold">{record.guess_count ?? 0}</p>
            <p className="label-mono mt-1 text-[8px]">Guesses</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3 text-center">
            <p className="font-heading text-sm font-semibold">+{record.xp ?? 0}</p>
            <p className="label-mono mt-1 text-[8px]">XP</p>
          </div>
        </div>

        <ShareGrid
          grid={record.grid}
          number={record.puzzle_number ?? puzzle.number}
          trackLabel={trackLabel}
          solved={solved}
          cluesUsed={record.clues_used}
        />
      </div>

      <div className="panel p-5 sm:p-6">
        <p className="label-mono">Why</p>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{puzzle.explanation}</p>

        <p className="label-mono mt-5">Key discriminators</p>
        <ul className="mt-2.5 space-y-1.5">
          {puzzle.keyFeatures.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-[13px] leading-relaxed text-foreground/85">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" strokeWidth={3} />
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <TutorLauncher
        modeName="MedWordle"
        context={`Daily diagnosis: ${puzzle.answer}. ${puzzle.explanation}`}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Link
          to="/"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Back to dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <p className="text-center text-[11px] text-muted-foreground">
        A new diagnosis lands at midnight. Your other modes still reset separately.
      </p>
    </div>
  );
}