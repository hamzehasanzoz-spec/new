// sync.js — مزامنة تقدّم الدروس مع Supabase (أفضل جهد)
// لا يعتمد عليها张家inale؛ localStorage هو المصدر الأساسي، والسحابة مرآة.
import { supabase } from '../../lib/supabase';

/** رفع نتيجة درس إلى السحابة (fire-and-forget) */
export async function syncLesson(userId, lessonId, { score = 100, xp = 0 } = {}) {
  if (!userId) return;
  try {
    await supabase
      .from('user_progress')
      .upsert(
        { user_id: userId, lesson_id: lessonId, score, xp },
        { onConflict: 'user_id,lesson_id' }
      );
  } catch {
    // تجاهل — المزامنة اختيارية
  }
}

/** جلب التقدّم من السحابة (للدمج عند الدخول) */
export async function fetchCloudProgress(userId) {
  if (!userId) return [];
  try {
    const { data } = await supabase
      .from('user_progress')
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