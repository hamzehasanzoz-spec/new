const STYLES = {
  interaction: {
    label: "Dangerous interaction",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  contraindication: {
    label: "Contraindicated",
    className: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  },
  appropriate: {
    label: "Appropriate",
    className: "border-primary/40 bg-primary/10 text-primary",
  },
};

export function VerdictBadge({ verdict }) {
  const style = STYLES[verdict];
  if (!style) return null;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] ${style.className}`}
    >
      {style.label}
    </span>
  );
}