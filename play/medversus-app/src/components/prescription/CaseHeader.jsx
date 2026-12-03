export function CaseHeader({ caseData, showMedications = true }) {
  return (
    <div className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="label-mono">Patient case</span>
        <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">{caseData.patient}</span>
      </div>

      <h1 className="mt-3 font-heading text-xl font-semibold tracking-tight sm:text-2xl">{caseData.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{caseData.summary}</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="label-mono">Comorbidities</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {caseData.comorbidities.map((item) => (
              <span
                key={item}
                className="rounded-full border border-border/70 bg-background/40 px-2.5 py-1 text-[11px] text-foreground/80"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {showMedications && (
          <div>
            <p className="label-mono">Current medicines</p>
            <ul className="mt-2 space-y-1">
              {caseData.currentMedications.map((item) => (
                <li key={item} className="text-[11px] leading-relaxed text-muted-foreground">
                  · {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}