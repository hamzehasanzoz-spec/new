import { AlertTriangle, ArrowRight, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  good: {
    wrap: "border-primary/40 bg-primary/10",
    icon: CheckCircle2,
    iconClass: "text-primary",
    label: "Sound decision",
  },
  partial: {
    wrap: "border-amber-400/40 bg-amber-400/10",
    icon: Info,
    iconClass: "text-amber-300",
    label: "Partly right",
  },
  bad: {
    wrap: "border-destructive/40 bg-destructive/10",
    icon: AlertTriangle,
    iconClass: "text-destructive",
    label: "This costs him time",
  },
};

export function DecisionPanel({ node, onChoose, busy, closed, blocked, feedback }) {
  const tone = feedback ? TONES[feedback.tone] ?? TONES.partial : null;

  return (
    <section className="space-y-3">
      {tone && (
        <div className={cn("rounded-xl border px-4 py-3", tone.wrap)}>
          <div className="flex items-center gap-1.5">
            <tone.icon className={cn("h-3.5 w-3.5", tone.iconClass)} strokeWidth={2.4} />
            <span className="font-mono text-[9px] uppercase tracking-[0.16em]">{tone.label}</span>
          </div>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-foreground/85">{feedback.text}</p>
        </div>
      )}

      <div className="panel p-5 sm:p-6">
        <p className="label-mono">{node.title}</p>
        <h3 className="mt-2 font-heading text-[17px] font-semibold leading-snug tracking-tight">{node.prompt}</h3>

        {blocked && (
          <div className="mt-3 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3.5 py-2.5 text-[12px] leading-relaxed text-amber-200">
            {blocked}
          </div>
        )}

        <div className="mt-4 space-y-2">
          {node.choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              disabled={busy || closed}
              onClick={() => onChoose(choice.id)}
              className="group flex w-full items-start gap-3 rounded-xl border border-border/70 bg-card/40 px-4 py-3 text-left text-[13px] leading-snug transition-colors hover:border-primary/40 hover:bg-card disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-border group-hover:border-primary/60">
                <span className="h-1.5 w-1.5 rounded-full bg-transparent group-hover:bg-primary" />
              </span>
              <span className="flex-1">{choice.label}</span>
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
            </button>
          ))}
        </div>

        {closed && (
          <p className="mt-3 text-[12px] text-destructive">The 24-hour window has closed. Reload to see the debrief.</p>
        )}
      </div>
    </section>
  );
}