export function CaseVignette({ caseData }) {
  const { vignette } = caseData;

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="label-mono">Patient</p>
          <h2 className="mt-1 font-heading text-lg font-semibold tracking-tight">
            {vignette.name}, {vignette.age}, {vignette.sex.toLowerCase()}
          </h2>
        </div>
        <span className="rounded-full border border-border/70 bg-card/60 px-3 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
          {caseData.guideline}
        </span>
      </div>

      <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">{vignette.presentation}</p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {vignette.vitals.map((vital) => (
          <div key={vital.label} className="rounded-lg border border-border/60 bg-background/40 px-3 py-2">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">{vital.label}</p>
            <p className="mt-0.5 text-[13px] font-medium">{vital.value}</p>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground/85">Examination: </span>
        {vignette.exam}
      </p>

      <ul className="mt-3 flex flex-wrap gap-1.5">
        {vignette.history.map((item) => (
          <li key={item} className="rounded-full border border-border/60 bg-card/50 px-2.5 py-1 text-[11px] text-muted-foreground">
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}