import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { recordSession } from "@/lib/sessionScore.server";
import {
  NOT_ORDERED_MESSAGE,
  NOT_READY_MESSAGE,
  caseForDate,
  caseById,
  maxScoreFor,
} from "@/data/simulationCase";

const DAY_MS = 86400000;

function utcDayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

function endOfUtcDay(dateKey) {
  return Date.parse(`${dateKey}T00:00:00.000Z`) + DAY_MS;
}

function parseList(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isReady(order, now) {
  return Date.parse(order.ready_at) <= now;
}

async function loadRun(db, runId, userId) {
  const run = await db.entities.SimulationRun.get(runId);
  if (run.created_by_id !== userId) throw Object.assign(new Error("Not your case"), { status: 403 });
  return run;
}

function assertOpen(run) {
  if (run.status !== "active") {
    throw Object.assign(new Error("This case is closed."), { status: 409 });
  }
  if (Date.now() >= Date.parse(run.expires_at)) {
    throw Object.assign(new Error("The 24-hour window for this case has closed."), { status: 410 });
  }
}

/** Today's case run, created on first open and closed once its window passes. */
export const getSimulationRun = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const caseDate = utcDayKey();
    const existing = await db.entities.SimulationRun.filter(
      { case_date: caseDate, created_by_id: context.user.id },
      { limit: 1 },
    );
    const found = existing.items?.[0];

    if (found) {
      if (found.status === "active" && Date.now() >= Date.parse(found.expires_at)) {
        return db.entities.SimulationRun.update(found.id, { status: "expired" });
      }
      return found;
    }

    const profiles = await db.entities.StudentProfile.filter(
      { created_by_id: context.user.id },
      { limit: 1 },
    );
    const profile = profiles.items?.[0];
    const caseData = caseForDate(caseDate);

    return db.entities.SimulationRun.create({
      case_id: caseData.id,
      case_date: caseDate,
      track: profile?.track ?? "medicine",
      status: "active",
      node_id: caseData.startNode,
      expires_at: new Date(endOfUtcDay(caseDate)).toISOString(),
      decisions_json: "[]",
      orders_json: "[]",
      seen_json: "[]",
      notes: "",
      delays: 0,
      deterioration: 0,
      score: 0,
      xp_earned: 0,
    });
  });

/** Records one branching decision, its score and any deterioration it caused. */
export const chooseSimulationDecision = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      runId: z.string().min(1).max(64),
      nodeId: z.string().min(1).max(40),
      choiceId: z.string().min(1).max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const run = await loadRun(db, data.runId, context.user.id);
    assertOpen(run);

    if (run.node_id !== data.nodeId) {
      throw Object.assign(new Error("That decision has already been made."), { status: 409 });
    }

    const caseData = caseById(run.case_id);
    const node = caseData.nodes[data.nodeId];
    const choice = node?.choices.find((item) => item.id === data.choiceId);
    if (!node || !choice) throw Object.assign(new Error("Unknown decision"), { status: 400 });

    const now = Date.now();
    if (node.requires?.length) {
      const orders = parseList(run.orders_json);
      for (const testId of node.requires) {
        const order = orders.find((item) => item.testId === testId);
        if (!order) return { blocked: true, message: NOT_ORDERED_MESSAGE };
        if (!isReady(order, now)) return { blocked: true, message: NOT_READY_MESSAGE };
      }
    }

    const decisions = parseList(run.decisions_json);
    decisions.push({
      node: node.id,
      choice: choice.id,
      label: choice.label,
      points: choice.points,
      at: new Date(now).toISOString(),
    });

    const delays = (run.delays || 0) + (choice.delays ? 1 : 0);
    let deterioration = run.deterioration || 0;
    let score = (run.score || 0) + choice.points;

    for (const event of caseData.deterioration) {
      if (delays >= event.at && deterioration < event.at) {
        deterioration = event.at;
        score += event.penalty;
      }
    }

    const updated = await db.entities.SimulationRun.update(run.id, {
      node_id: choice.next ?? run.node_id,
      decisions_json: JSON.stringify(decisions),
      delays,
      deterioration,
      score,
    });

    const bestPoints = Math.max(...node.choices.map((item) => item.points));
    const tone = choice.points >= bestPoints ? "good" : choice.points > 0 ? "partial" : "bad";

    return { blocked: false, run: updated, feedback: choice.rationale, tone };
  });

/** Orders a test: it becomes available once its simulated turnaround passes. */
export const orderSimulationTest = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      runId: z.string().min(1).max(64),
      testId: z.string().min(1).max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const run = await loadRun(db, data.runId, context.user.id);
    assertOpen(run);

    const caseData = caseById(run.case_id);
    const test = caseData.tests[data.testId];
    if (!test) throw Object.assign(new Error("Unknown test"), { status: 400 });

    const orders = parseList(run.orders_json);
    if (orders.some((order) => order.testId === data.testId)) return run;
    if (orders.length >= 12) throw Object.assign(new Error("You have ordered every available test."), { status: 400 });

    const now = Date.now();
    orders.push({
      testId: data.testId,
      ordered_at: new Date(now).toISOString(),
      ready_at: new Date(now + test.etaSeconds * 1000).toISOString(),
    });

    return db.entities.SimulationRun.update(run.id, { orders_json: JSON.stringify(orders) });
  });

/** Marks results the student has actually read, clearing the new-results badge. */
export const markSimulationResultsSeen = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      runId: z.string().min(1).max(64),
      testIds: z.array(z.string().min(1).max(40)).min(1).max(12),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const run = await loadRun(db, data.runId, context.user.id);
    const seen = new Set(parseList(run.seen_json));
    data.testIds.forEach((id) => seen.add(id));
    return db.entities.SimulationRun.update(run.id, { seen_json: JSON.stringify([...seen]) });
  });

/** Persists the clinical note the student writes while waiting for results. */
export const saveSimulationNote = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      runId: z.string().min(1).max(64),
      note: z.string().max(4000),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const run = await loadRun(db, data.runId, context.user.id);
    return db.entities.SimulationRun.update(run.id, { notes: data.note });
  });

/** Final submission: closes the case, scores it and awards progression XP. */
export const submitSimulation = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      runId: z.string().min(1).max(64),
      diagnosisId: z.string().min(1).max(40),
      planId: z.string().min(1).max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const run = await loadRun(db, data.runId, context.user.id);
    assertOpen(run);

    const caseData = caseById(run.case_id);
    const diagnosis = caseData.final.diagnoses.find((item) => item.id === data.diagnosisId);
    const plan = caseData.final.plans.find((item) => item.id === data.planId);
    if (!diagnosis || !plan) throw Object.assign(new Error("Unknown submission"), { status: 400 });

    const score = Math.max(0, (run.score || 0) + diagnosis.points + plan.points);
    const maxScore = maxScoreFor(caseData);
    const ratio = maxScore > 0 ? Math.min(1, score / maxScore) : 0;

    const profiles = await db.entities.StudentProfile.filter(
      { created_by_id: context.user.id },
      { limit: 1 },
    );
    const profile = profiles.items?.[0];
    if (!profile) throw Object.assign(new Error("Complete your profile first"), { status: 400 });

    const elapsedSeconds = Math.min(
      7200,
      Math.round((Date.now() - Date.parse(run.created_date || new Date().toISOString())) / 1000),
    );

    const progression = await recordSession(db, profile, {
      kind: "simulation",
      modeId: "daily-simulation",
      modeName: "Daily Full Simulation",
      correct: Math.round(8 * ratio),
      total: 8,
      elapsedSeconds,
      localDate: utcDayKey(),
    });

    const updated = await db.entities.SimulationRun.update(run.id, {
      status: "submitted",
      node_id: "final",
      score,
      diagnosis: diagnosis.id,
      plan: plan.id,
      xp_earned: progression.xp,
      submitted_at: new Date().toISOString(),
    });

    return { run: updated, progression, maxScore };
  });