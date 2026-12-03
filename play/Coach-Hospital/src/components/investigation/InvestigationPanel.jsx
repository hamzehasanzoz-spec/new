import { INVESTIGATION_TABS, findingsFor } from "@/game/investigationData";
import FindingButton from "@/components/investigation/FindingButton";
import { cn } from "@/lib/utils";

export default function InvestigationPanel({
  gameCase,
  faculty,
  activeTab,
  onTabChange,
  revealed,
  pendingId,
  timePoints,
  onReveal,
  onMakeDiagnosis,
}) {
  const revealedIds = revealed.map((f) => f.id);
  const findings = findingsFor(gameCase.id, activeTab);
  const tab = INVESTIGATION_TABS.find((t) => t.id === activeTab) ?? INVESTIGATION_TABS[0];

  return (
    <section className="panel flex flex-col p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10.5px] uppercase tracking-[0.16em] text-white/40">
          Investigation panel
        </h2>
        <span className="num text-[10.5px] text-white/30">{timePoints} time points left</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-white/[0.04] p-1 sm:grid-cols-4">
        {INVESTIGATION_TABS.map((item) => {
          const active = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={cn(
                "rounded-lg px-2 py-1.5 text-[11px] font-medium transition-colors",
                active ? "text-white" : "text-white/45 hover:text-white/75"
              )}
              style={active ? { background: faculty.accentSoft, color: faculty.accent } : undefined}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex-1 space-y-2">
        {findings.map((finding) => (
          <FindingButton
            key={finding.id}
            finding={finding}
            revealed={revealedIds.includes(finding.id)}
            pending={pendingId === finding.id}
            disabled={Boolean(pendingId) || timePoints === 0}
            accent={faculty.accent}
            onReveal={() => onReveal(tab, finding)}
          />
        ))}
        <p className="pt-1 text-[10.5px] leading-relaxed text-white/25">
          Each order costs one time point. Some findings decide the case; others waste an hour.
        </p>
      </div>

      <button
        type="button"
        onClick={onMakeDiagnosis}
        disabled={Boolean(pendingId)}
        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-[12.5px] font-semibold transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-40"
        style={{ background: faculty.accent, color: faculty.accentInk }}
      >
        Make diagnosis
      </button>
    </section>
  );
}