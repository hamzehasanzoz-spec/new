import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { DAILY_LIMIT_MESSAGE, DAILY_SESSION_LIMIT, utcDayStartISO } from "@/lib/dailyLimit";
import { weekStartOf } from "@/lib/leagues";
import { streakBonus } from "@/lib/scoring";
import { boardFor, syncLeague } from "@/lib/leagueBoard.server";
import { dayGap, recordSession } from "@/lib/sessionScore.server";
import { MAX_CLUES, getDailyPuzzle, gridFor, puzzleNumber } from "@/data/wordlePuzzles";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Scores a finished session: awards XP, advances the daily streak and keeps the
 * weekly league counter in sync. The daily simulation can only be scored once a day.
 */
export const submitGameResult = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      kind: z.enum(["practice", "simulation"]),
      modeId: z.string().min(1).max(64),
      modeName: z.string().min(1).max(80),
      correct: z.number().int().min(0).max(100),
      total: z.number().int().min(1).max(100),
      elapsedSeconds: z.number().int().min(0).max(7200).optional(),
      localDate: z.string().regex(DATE_RE),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const today = data.localDate;
    const serverToday = new Date().toISOString().slice(0, 10);
    const drift = Math.abs(dayGap(serverToday, today) ?? 99);
    if (drift > 1) throw Object.assign(new Error("Invalid session date"), { status: 400 });

    const profiles = await db.entities.StudentProfile.list({ sort: "-created_date", limit: 1 });
    const profile = profiles.items?.[0];
    if (!profile) throw Object.assign(new Error("Complete your profile first"), { status: 400 });

    const correct = Math.min(data.correct, data.total);

    if (data.kind === "practice") {
      const usedToday = await db.entities.GameResult.filter(
        { kind: "practice", created_date: { $gte: utcDayStartISO() } },
        { limit: DAILY_SESSION_LIMIT },
      );
      if ((usedToday.items ?? []).length >= DAILY_SESSION_LIMIT) {
        throw Object.assign(new Error(DAILY_LIMIT_MESSAGE), { status: 429 });
      }
    }

    if (data.kind === "simulation") {
      const existing = await db.entities.GameResult.filter({ kind: "simulation", played_on: today });
      if (existing.length > 0) {
        throw Object.assign(new Error("Today's simulation is already complete"), { status: 409 });
      }
    }

    return recordSession(db, profile, {
      kind: data.kind,
      modeId: data.modeId,
      modeName: data.modeName,
      correct,
      total: data.total,
      elapsedSeconds: data.elapsedSeconds || 0,
      localDate: today,
    });
  });

/**
 * The caller's weekly league board: their tier, rank and the standings of the
 * students in that tier. Only display names and scores leave the server.
 */
export const getLeagueBoard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const db = context.getBase44();
    const profiles = await db.entities.StudentProfile.list({ sort: "-created_date", limit: 1 });
    const profile = profiles.items?.[0];
    if (!profile) return null;

    const { state, patch } = await syncLeague(db, profile);
    if (Object.keys(patch).length > 0) {
      await db.entities.StudentProfile.update(profile.id, patch);
    }

    return boardFor(db, profile, state);
  });

/**
 * Confirms an uploaded document is readable in private storage and flips it from
 * "processing" to "ready" so the question engine can use it.
 */
export const finalizeStudyMaterial = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1).max(64) }))
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const material = await db.entities.StudyMaterial.get(data.id);
    if (material.created_by_id !== context.user.id) {
      throw Object.assign(new Error("Not your document"), { status: 403 });
    }
    if (material.status === "ready") return { status: "ready", file_size: material.file_size ?? 0 };

    const { signed_url } = await db.integrations.Core.CreateFileSignedUrl({
      file_uri: material.file_uri,
      expires_in: 300,
    });

    let status = "ready";
    let fileSize = material.file_size ?? 0;
    try {
      const response = await fetch(signed_url, { method: "HEAD" });
      if (!response.ok && response.status !== 405) status = "failed";
      const length = Number(response.headers.get("content-length"));
      if (Number.isFinite(length) && length > 0) fileSize = length;
    } catch {
      status = "failed";
    }

    await db.entities.StudyMaterial.update(material.id, { status, file_size: fileSize });
    return { status, file_size: fileSize };
  });

/**
 * Scores today's MedWordle: one puzzle per track per day, with its own reset
 * separate from the daily practice-session cap. The answer and the clue count
 * are derived from the puzzle bank, so a tampered client cannot farm XP.
 */
export const submitWordleResult = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      track: z.enum(["medicine", "pharmacy", "dental"]),
      localDate: z.string().regex(DATE_RE),
      guesses: z.array(z.string().min(1).max(80)).min(1).max(MAX_CLUES),
    }),
  )
  .handler(async ({ data, context }) => {
    const db = context.getBase44();
    const serverToday = new Date().toISOString().slice(0, 10);
    const drift = Math.abs(dayGap(serverToday, data.localDate) ?? 99);
    if (drift > 1) throw Object.assign(new Error("Invalid puzzle date"), { status: 400 });

    const puzzle = getDailyPuzzle(data.track, data.localDate);
    if (!puzzle) throw Object.assign(new Error("No puzzle available for this track"), { status: 400 });

    const existing = await db.entities.WordleResult.filter(
      { puzzle_date: data.localDate, track: data.track },
      { limit: 1 },
    );
    const prior = existing.items?.[0];
    if (prior) return { ...prior, alreadyPlayed: true };

    const profiles = await db.entities.StudentProfile.list({ sort: "-created_date", limit: 1 });
    const profile = profiles.items?.[0];
    if (!profile) throw Object.assign(new Error("Complete your profile first"), { status: 400 });

    const answerIndex = data.guesses.findIndex((guess) => guess === puzzle.answer);
    const solved = answerIndex >= 0;
    const attempts = solved ? data.guesses.slice(0, answerIndex + 1) : data.guesses.slice(0, MAX_CLUES);
    const cluesUsed = solved ? answerIndex + 1 : MAX_CLUES;

    const gap = profile.last_played_date ? dayGap(profile.last_played_date, data.localDate) : null;
    let streak = 1;
    if (gap === 0) streak = Math.max(1, profile.streak || 1);
    else if (gap === 1) streak = (profile.streak || 0) + 1;

    const xp = (solved ? Math.max(10, 70 - (cluesUsed - 1) * 12) : 0) + streakBonus(streak);

    const weekStart = weekStartOf(data.localDate);
    const weeklyXp = profile.week_start === weekStart ? (profile.weekly_xp || 0) + xp : xp;

    const updated = await db.entities.StudentProfile.update(profile.id, {
      xp: (profile.xp || 0) + xp,
      weekly_xp: weeklyXp,
      streak,
      best_streak: Math.max(profile.best_streak || 0, streak),
      last_played_date: data.localDate,
      week_start: weekStart,
    });

    const record = await db.entities.WordleResult.create({
      puzzle_date: data.localDate,
      puzzle_number: puzzleNumber(data.localDate),
      track: data.track,
      solved,
      clues_used: cluesUsed,
      guess_count: attempts.length,
      grid: gridFor(data.track, puzzle.answer, attempts).join(""),
      xp,
    });

    return {
      ...record,
      xp,
      streak: updated?.streak ?? streak,
      totalXp: updated?.xp ?? (profile.xp || 0) + xp,
      alreadyPlayed: false,
    };
  });