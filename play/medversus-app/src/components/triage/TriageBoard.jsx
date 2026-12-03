import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ClipboardCheck, X } from "lucide-react";
import { TRIAGE_CATEGORIES, TRIAGE_TIME_LIMIT, triageCategoryLabel } from "@/data/triageCases";
import { ShiftClock } from "@/components/triage/ShiftClock";
import { cn } from "@/lib/utils";

const CATEGORY_STYLES = {
  immediate: {
    slot: "border-destructive/45 bg-destructive/10",
    active: "border-destructive/70 bg-destructive/15",
    label: "text-destructive",
  },
  urgent: {
    slot: "border-amber-400/40 bg-amber-400/10",
    active: "border-amber-400/70 bg-amber-400/15",
    label: "text-amber-300",
  },
  "less-urgent": {
    slot: "border-sky-400/40 bg-sky-400/10",
    active: "border-sky-400/70 bg-sky-400/15",
    label: "text-sky-300",
  },
  "non-urgent": {
    slot: "border-emerald-400/40 bg-emerald-400/10",
    active: "border-emerald-400/70 bg-emerald-400/15",
    label: "text-emerald-300",
  },
};

export function TriageBoard({ caseData, onScored, onContinue }) {
  const patients = caseData.patients;
  const [assignments, setAssignments] = useState({});
  const [selected, setSelected] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(TRIAGE_TIME_LIMIT);
  const [result, setResult] = useState(null);
  const stored = useRef({});
  const finished = useRef(false);

  const assign = (next) => {
    stored.current = next;
    setAssignments(next);
  };

  const finish = (remaining) => {
    if (finished.current) return;
    finished.current = true;
    const placements = stored.current;
    const correctPlacements = patients.filter((patient) => placements[patient.id] === patient.category).length;
    const bonus = remaining >= 30 ? 2 : remaining >= 10 ? 1 : 0;
    setResult({ correctPlacements, bonus, placements });
    onScored({ correct: correctPlacements + bonus, total: patients.length + 2 });
  };

  useEffect(() => {
    if (result) return undefined;
    const id = setInterval(() => setSecondsLeft((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(id);
  }, [result]);

  useEffect(() => {
    if (secondsLeft === 0 && !result) finish(0);
  }, [secondsLeft, result]);

  const pick = (patientId) => {
    if (assignments[patientId]) {
      const next = { ...assignments };
      delete next[patientId];
      assign(next);
      setSelected(patientId);
      return;
    }
    setSelected(selected === patientId ? null : patientId);
  };

  const place = (categoryId) => {
    const next = { ...assignments };

    if (!selected) {
      const occupant = Object.keys(next).find((id) => next[id] === categoryId);
      if (occupant) {
        delete next[occupant];
        assign(next);
      }
      return;
    }

    Object.keys(next).forEach((id) => {
      if (next[id] === categoryId) delete next[id];
    });
    next[selected] = categoryId;
    assign(next);
    setSelected(null);
  };

  if (result) {
    const ordered = [...patients].sort(
      (a, b) =>
        TRIAGE_CATEGORIES.findIndex((category) => category.id === a.category) -
        TRIAGE_CATEGORIES.findIndex((category) => category.id === b.category),
    );

    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="panel p-5 sm:p-6">
          <span className="label-mono">Triage review</span>
          <h1 className="mt-2 font-heading text-xl font-semibold tracking-tight">
            {result.correctPlacements} of {patients.length} sorted correctly
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
            {result.bonus > 0
              ? `Speed bonus +${result.bonus} for locking in with ${secondsLeft} seconds left.`
              : "No speed bonus this time. In triage, minutes change outcomes."}
          </p>
        </div>

        <div className="space-y-2.5">
          {ordered.map((patient) => {
            const placed = result.placements[patient.id];
            const right = placed === patient.category;
            return (
              <div key={patient.id} className="panel p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="label-mono">
                      {patient.bed} · {patient.name}
                    </span>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/85">{patient.presentation}</p>
                  </div>
                  {right ? (
                    <Check className="mt-1 h-4 w-4 shrink-0 text-primary" strokeWidth={3} />
                  ) : (
                    <X className="mt-1 h-4 w-4 shrink-0 text-destructive" strokeWidth={3} />
                  )}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full border border-border/70 px-2.5 py-1 text-muted-foreground">
                    You: {placed ? triageCategoryLabel(placed) : "not sorted"}
                  </span>
                  <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-1 text-primary">
                    Correct: {triageCategoryLabel(patient.category)}
                  </span>
                </div>

                <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-foreground">{patient.rationale}</p>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Bay 1 is deteriorating
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    );
  }

  const placedCount = Object.keys(assignments).length;

  return (
    <div className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="label-mono">Phase 1 · Triage the board</span>
          <ShiftClock secondsLeft={secondsLeft} totalSeconds={TRIAGE_TIME_LIMIT} label="to sort" />
        </div>
        <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">{caseData.title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{caseData.shiftNote}</p>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {patients.map((patient) => {
          const placed = assignments[patient.id];
          const isSelected = selected === patient.id;
          return (
            <button
              key={patient.id}
              type="button"
              onClick={() => pick(patient.id)}
              className={cn(
                "flex h-full flex-col rounded-2xl border p-4 text-left transition-all",
                isSelected
                  ? "border-primary/60 bg-primary/10 shadow-[0_20px_50px_-34px_hsl(172_68%_45%_/_0.9)]"
                  : placed
                    ? "border-border/50 bg-card/35"
                    : "border-border/70 bg-card/60 hover:border-primary/35 hover:bg-card",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="label-mono">{patient.bed}</span>
                <span
                  className={cn(
                    "font-mono text-[9px] uppercase tracking-[0.16em]",
                    placed ? "text-primary" : "text-muted-foreground/60",
                  )}
                >
                  {placed ? triageCategoryLabel(placed) : isSelected ? "selected" : "waiting"}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium">{patient.name}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{patient.presentation}</p>
            </button>
          );
        })}
      </div>

      <div className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="label-mono">Assign to a triage category</p>
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
            {placedCount} of {patients.length} sorted
          </span>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {TRIAGE_CATEGORIES.map((category) => {
            const styles = CATEGORY_STYLES[category.id];
            const occupant = patients.find((patient) => assignments[patient.id] === category.id);
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => place(category.id)}
                className={cn(
                  "flex min-h-[108px] flex-col rounded-xl border p-3.5 text-left transition-all",
                  selected ? cn(styles.slot, styles.active) : styles.slot,
                )}
              >
                <span className={cn("font-mono text-[9px] uppercase tracking-[0.16em]", styles.label)}>
                  {category.label}
                </span>
                <span className="mt-0.5 text-[10px] leading-snug text-muted-foreground">{category.hint}</span>
                <span className="mt-auto pt-3 text-[12px] leading-snug text-foreground/85">
                  {occupant ? occupant.name : selected ? "Tap to place" : "Empty"}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => finish(secondsLeft)}
          disabled={placedCount === 0}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ClipboardCheck className="h-4 w-4" />
          Lock in triage
        </button>
      </div>
    </div>
  );
}