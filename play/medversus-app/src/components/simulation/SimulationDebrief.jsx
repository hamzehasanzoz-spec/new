import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Check, Clock, Sparkles, X } from "lucide-react";
import { maxScoreFor, optimalChoices } from "@/data/simulationCase";
import { TutorLauncher } from "@/components/tutor/TutorLauncher";
import { cn } from "@/lib/utils";

function parseList(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function SimulationDebrief({ run, caseData }) {
  const decisions = parseList(run.decisions_json);
  const orders = parseList(run.orders_json);
  const maxScore = maxScoreFor(caseData);
  const score = Math.max(0, run.score || 0);
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;

  const events = caseData.deterioration.filter((event) => (run.deterioration || 0) >= event.at);
  const missed = caseData.essentialTests.filter((test) => !orders.some((order) => order.testId === test.id));
  const optimal = optimalChoices(caseData);

  const finalDiagnosis = caseData.final.diagnoses.find((item) => item.id === run.diagnosis);
  const finalPlan = caseData.final.plans.find((item) => item.id === run.plan);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="panel p-6 text-center sm:p-8">
        <p className="label-mono">Daily Full Simulation · {run.case_date}</p>
        <h1 className="mt-3 font-heading text-2xl font-semibold tracking-tight">
          {run.status === "submitted" ? "Case debrief" : "The window closed"}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-muted-foreground">
          {run.status === "submitted"
            ? "Here is how your decisions compare with the guideline-optimal path."
            : "The 24-hour window ended before you submitted, so this is the debrief for the decisions you had already made."}
        </p>

        <div className="mt-6 flex items-baseline justify-center gap-2">
          <span className="font-heading text-5xl font-semibold leading-none tracking-tight">{percentage}</span>
          <span className="font-heading text-xl text-muted-foreground">%</span>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {score} of {maxScore} points
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <Sparkles className="mx-auto h-3.5 w-3.5 text-primary" />
            <p className="mt-2 font-heading text-sm font-semibold">+{run.xp_earned || 0}</p>
            <p className="label-mono mt-1 text-[8px]">XP earned</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <Check className="mx-auto h-3.5 w-3.5 text-primary" />
            <p className="mt-2 font-heading text-sm font-semibold">{decisions.length}</p>
            <p className="label-mono mt-1 text-[8px]">Decisions</p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/40 px-2 py-3">
            <AlertTriangle className="mx-auto h-3.5 w-3.5 text-amber-300" />
            <p className="mt-2 font-heading text-sm font-semibold">{events.length}</p>
            <p className="label-mono mt-1 text-[8px]">Deteriorations</p>
          </div>
        </div>
      </section>

      {events.length > 0 && (
        <section className="space-y-2">
          {events.map((event) => (
            <div key={event.id} className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-destructive">{event.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-foreground/85">{event.text}</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{event.rationale}</p>
            </div>
          ))}
        </section>
      )}

      <section className="panel p-5 sm:p-6">
        <p className="label-mono">Your decisions</p>
        <div className="mt-3 space-y-2.5">
          {decisions.map((decision, index) => {
            const node = caseData.nodes[decision.node];
            const best = node
              ? node.choices.reduce((winner, choice) => (choice.points > winner.points ? choice : winner), node.choices[0])
              : null;
            const isBest = best && decision.choice === best.id;
            return (
              <div key={`${decision.node}-${index}`} className="rounded-xl border border-border/60 bg-card/40 px-3.5 py-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                    {node?.title || decision.node}
                  </p>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9px]",
                      isBest ? "bg-primary/15 text-primary" : "bg-amber-400/15 text-amber-300",
                    )}
                  >
                    {isBest ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : <X className="h-2.5 w-2.5" strokeWidth={3} />}
                    {decision.points} pts
                  </span>
                </div>
                <p className="mt-1.5 text-[12.5px] leading-snug">{decision.label}</p>
                {!isBest && best && (
                  <div className="mt-2 rounded-lg border border-primary/25 bg-primary/5 px-2.5 py-2">
                    <p className="text-[11.5px] font-medium text-primary">Optimal: {best.label}</p>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{best.rationale}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {(finalDiagnosis || finalPlan) && (
        <section className="panel p-5 sm:p-6">
          <p className="label-mono">Final submission</p>
          {finalDiagnosis && (
            <p className="mt-2 text-[12.5px] leading-snug">
              <span className="text-muted-foreground">Diagnosis: </span>
              {finalDiagnosis.label}
            </p>
          )}
          {finalPlan && (
            <p className="mt-1.5 text-[12.5px] leading-snug">
              <span className="text-muted-foreground">Plan: </span>
              {finalPlan.label}
            </p>
          )}
        </section>
      )}

      <section className="panel p-5 sm:p-6">
        <p className="label-mono">Missed findings</p>
        {missed.length === 0 ? (
          <p className="mt-2 text-[12.5px] text-primary">You ordered every essential investigation for this case.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {missed.map((test) => (
              <li key={test.id} className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2">
                <p className="text-[12.5px] font-medium">{caseData.tests[test.id]?.name}</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">{test.why}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-5 sm:p-6">
        <p className="label-mono">The optimal path</p>
        <ol className="mt-3 space-y-3">
          {optimal.map(({ node, choice }, index) => (
            <li key={node.id} className="flex gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-mono text-[10px] text-primary">
                {index + 1}
              </span>
              <div>
                <p className="text-[12.5px] font-medium leading-snug">{choice.label}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{choice.rationale}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-4 flex items-start gap-1.5 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          <Clock className="mt-0.5 h-3 w-3 shrink-0 text-primary" />
          Rationale follows the {caseData.guideline}, translated into plain language.
        </p>
      </section>

      <TutorLauncher
        modeName="Daily Full Simulation"
        context={`${caseData.title}: ${percentage}% of the optimal score.`}
      />

      <div className="flex justify-center pb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110"
        >
          Back to dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}