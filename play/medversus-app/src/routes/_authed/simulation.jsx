import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { useStudent } from "@/lib/StudentContext";
import {
  chooseSimulationDecision,
  getSimulationRun,
  markSimulationResultsSeen,
  orderSimulationTest,
  saveSimulationNote,
  submitSimulation,
} from "@/lib/simulation-fns";
import { caseById } from "@/data/simulationCase";
import { SimulationHeader } from "@/components/simulation/SimulationHeader";
import { CaseVignette } from "@/components/simulation/CaseVignette";
import { DecisionPanel } from "@/components/simulation/DecisionPanel";
import { PendingResults } from "@/components/simulation/PendingResults";
import { ClinicalNote } from "@/components/simulation/ClinicalNote";
import { FinalSubmission } from "@/components/simulation/FinalSubmission";
import { SimulationDebrief } from "@/components/simulation/SimulationDebrief";

export const Route = createFileRoute("/_authed/simulation")({
  head: () => ({ meta: [{ title: "Daily Full Simulation · Meddy Buddy" }] }),
  component: SimulationPage,
});

function parseList(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function SimulationPage() {
  const { refresh } = useStudent();
  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [blocked, setBlocked] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  const refreshed = useRef(false);

  useEffect(() => {
    let active = true;
    getSimulationRun()
      .then((data) => {
        if (active) setRun(data);
      })
      .catch(() => {
        if (active) setRun(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Close the case in the database the moment its window passes.
  useEffect(() => {
    if (!run || run.status !== "active" || refreshed.current) return;
    if (now < Date.parse(run.expires_at)) return;
    refreshed.current = true;
    getSimulationRun().then(setRun).catch(() => {});
  }, [now, run]);

  const choose = async (choiceId) => {
    setBusy(true);
    setBlocked("");
    try {
      const result = await chooseSimulationDecision({
        data: { runId: run.id, nodeId: run.node_id, choiceId },
      });
      if (result.blocked) {
        setBlocked(result.message);
        return;
      }
      setRun(result.run);
      setFeedback({ tone: result.tone, text: result.feedback });
    } catch (err) {
      setBlocked(err?.message || "That decision could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const order = async (testId) => {
    setBusy(true);
    try {
      setRun(await orderSimulationTest({ data: { runId: run.id, testId } }));
    } catch (err) {
      setBlocked(err?.message || "That test could not be ordered.");
    } finally {
      setBusy(false);
    }
  };

  const openResult = async (testId) => {
    try {
      setRun(await markSimulationResultsSeen({ data: { runId: run.id, testIds: [testId] } }));
    } catch {
      // A failed read receipt must not interrupt the case.
    }
  };

  const saveNote = async (note) => {
    setBusy(true);
    try {
      setRun(await saveSimulationNote({ data: { runId: run.id, note } }));
    } catch (err) {
      setBlocked(err?.message || "Your note could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const submit = async ({ diagnosisId, planId }) => {
    setBusy(true);
    setBlocked("");
    try {
      const result = await submitSimulation({ data: { runId: run.id, diagnosisId, planId } });
      setRun(result.run);
      await refresh();
    } catch (err) {
      setBlocked(err?.message || "The case could not be submitted.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="panel flex flex-col items-center gap-4 px-6 py-16">
          <div className="h-1 w-32 overflow-hidden rounded-full bg-secondary">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-primary" />
          </div>
          <p className="text-sm text-muted-foreground">Opening today&apos;s case…</p>
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="mx-auto max-w-xl py-6">
        <div className="panel p-7 text-center">
          <h1 className="font-heading text-xl font-semibold tracking-tight">The case could not be opened</h1>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
            Your profile may still be loading. Try again in a moment.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const caseData = caseById(run.case_id);

  if (run.status !== "active") {
    return <SimulationDebrief run={run} caseData={caseData} />;
  }

  const decisions = parseList(run.decisions_json);
  const orders = parseList(run.orders_json);
  const seen = parseList(run.seen_json);
  const node = caseData.nodes[run.node_id];
  const closed = now >= Date.parse(run.expires_at);
  const events = caseData.deterioration.filter((event) => (run.deterioration || 0) >= event.at);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Dashboard
      </Link>

      <SimulationHeader caseData={caseData} run={run} now={now} decisionsMade={decisions.length} />

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          <CaseVignette caseData={caseData} />

          {events.map((event) => (
            <div key={event.id} className="rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3">
              <p className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-destructive">
                <AlertTriangle className="h-3 w-3" />
                {event.title}
              </p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-foreground/85">{event.text}</p>
            </div>
          ))}

          {run.node_id === "final" ? (
            <FinalSubmission final={caseData.final} onSubmit={submit} busy={busy} />
          ) : node ? (
            <DecisionPanel
              node={node}
              onChoose={choose}
              busy={busy}
              closed={closed}
              blocked={blocked}
              feedback={feedback}
            />
          ) : null}
        </div>

        <div className="space-y-4">
          <PendingResults
            caseData={caseData}
            orders={orders}
            seen={seen}
            now={now}
            onOrder={order}
            onOpen={openResult}
            busy={busy}
          />
          <ClinicalNote value={run.notes} onSave={saveNote} busy={busy} />
        </div>
      </div>
    </div>
  );
}