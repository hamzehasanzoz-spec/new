import { cn } from "@/lib/utils";

export function StatCard({ icon: Icon, label, value, unit, footnote, tone = "teal", delay = 0 }) {
  const tones = {
    teal: "border-primary/25 bg-primary/10 text-primary",
    amber: "border-amber-400/25 bg-amber-400/10 text-amber-300",
    sky: "border-sky-400/25 bg-sky-400/10 text-sky-300",
  };

  return (
    <div
      className="panel animate-rise relative overflow-hidden p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-border to-transparent" />
      <div className="flex items-start justify-between">
        <p className="label-mono">{label}</p>
        <span className={cn("flex h-8 w-8 items-center justify-center rounded-lg border", tones[tone])}>
          <Icon className="h-4 w-4" strokeWidth={1.9} />
        </span>
      </div>
      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="font-heading text-[2rem] font-semibold leading-none tracking-tight">{value}</span>
        {unit && <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{unit}</span>}
      </div>
      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">{footnote}</p>
    </div>
  );
}