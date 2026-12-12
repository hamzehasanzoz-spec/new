// sync.js — مزامنة تقدّم الدروس مع Supabase (أفضل جهد).
// localStorage هو المصدر الأساسي، والسحابة مرآة. أي نتيجة تفشل في الوصول
// تُحفظ في صندوق الصادر (lib/outbox.js) وتُرفع عند أول اتصال.
import {
  enqueueLesson, pendingFor, removeFromOutbox, outboxSize,
} from '../../lib/outbox.js';

export const PROGRESS_TABLE = 'user_progress';

// العميل يُحمَّل عند الحاجة، فلا يتعطّل استيراد الوحدة في الاختبارات.
let clientPromise = null;
function getClient() {
  if (!clientPromise) {
    clientPromise = import('../../lib/supabase.js')
      .then((m) => m.supabase)
      .catch(() => null);
  }
  return clientPromise;
}

/**
 * رفع نتيجة درس إلى السحابة. إن فشلت الشبكة تُحفظ في الصادر بلا انتظار.
 * @returns {Promise<{ok:boolean, queued?:boolean}>}
 */
export async function syncLesson(userId, lessonId, { score = 100, xp = 0 } = {}) {
  if (!userId || !lessonId) return { ok: false };
  const db = await getClient();
  if (!db) {
    enqueueLesson({ userId, lessonId, score, xp });
    return { ok: false, queued: true };
  }
  try {
    const { error } = await db
      .from(PROGRESS_TABLE)
      .upsert(
        { user_id: userId, lesson_id: lessonId, score, xp },
        { onConflict: 'user_id,lesson_id' },
      );
    if (error) throw error;
    return { ok: true };
  } catch {
    enqueueLesson({ userId, lessonId, score, xp });
    return { ok: false, queued: true };
  }
}

/**
 * يفرّغ الصادر لمستخدم واحد. يتوقف عند أول فشل شبكي ويترك الباقي للمرة القادمة.
 * @returns {Promise<{sent:number,left:number}>}
 */
export async function flushLessonQueue(userId, { client } = {}) {
  const pending = pendingFor(userId);
  if (!userId || !pending.length) return { sent: 0, left: pending.length };
  const db = client || await getClient();
  if (!db) return { sent: 0, left: pending.length };

  let sent = 0;
  for (const entry of pending) {
    try {
      const { error } = await db
        .from(PROGRESS_TABLE)
        .upsert(
          { user_id: userId, lesson_id: entry.lessonId, score: entry.score, xp: entry.xp },
          { onConflict: 'user_id,lesson_id' },
        );
      if (error) throw error;
      removeFromOutbox(userId, entry.lessonId);
      sent += 1;
    } catch {
      break;
    }
  }
  return { sent, left: outboxSize(userId) };
}

/** جلب التقدّم من السحابة (للدمج عند الدخول) */
export async function fetchCloudProgress(userId, { client } = {}) {
  if (!userId) return [];
  const db = client || await getClient();
  if (!db) return [];
  try {
    const { data } = await db
      .from(PROGRESS_TABLE)
      .select('lesson_id, score, xp, completed_at')
      .eq('user_id', userId);
    return data || [];
  } catch {
    return [];
  }
}

/** دمج التقدّم السحابي في المحلي دون تكرار */
export function mergeCloudIntoLocal(cloudRows) {
  if (!Array.isArray(cloudRows) || cloudRows.length === 0) return;
  try {
    const KEY = 'meddy_progress_v1';
    const raw = localStorage.getItem(KEY);
    const p = raw ? JSON.parse(raw) : { completed: {}, xp: 0, gems: 0, hearts: 5, streak: { current: 0, longest: 0, lastActive: null }, daily: { date: null, lessons: 0, highScores: 0, xp: 0, claimed: {} }, weekly: { weekStart: null, xp: 0 } };
    let changed = false;
    cloudRows.forEach((r) => {
      if (r.lesson_id && !p.completed[r.lesson_id]) {
        p.completed[r.lesson_id] = { score: r.score ?? 100, xp: r.xp ?? 0, at: r.completed_at || new Date().toISOString() };
        changed = true;
      }
    });
    if (changed) {
      localStorage.setItem(KEY, JSON.stringify(p));
      window.dispatchEvent(new CustomEvent('meddy-progress-change'));
    }
  } catch {
    // تجاهل
  }
}
