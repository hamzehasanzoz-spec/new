import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/streak';

/**
 * store.js - طبقة حفظ نتائج التحديات في Supabase
 * الجداول:
 *   game_results: { id, user_id, mode, score, max_score, xp, meta(jsonb), created_at }
 * الحفظ عبر جدول user_activity (الموجود) للـ streak.
 */

export async function saveGameResult(userId, { mode, score = 0, maxScore = 0, xp = 0, meta = {} }) {
  if (!userId) return null;
  try {
    const { data, error } = await supabase
      .from('game_results')
      .insert({ user_id: userId, mode, score, max_score: maxScore, xp, meta })
      .select()
      .single();
    if (error) throw error;
    // تسجيل نشاط اليوم (للحفاظ على الـ streak)
    logActivity(userId, 'game').catch(() => {});
    return data;
  } catch (err) {
    console.error('saveGameResult error:', err);
    return null;
  }
}

export async function getGameResults(userId, mode = null) {
  if (!userId) return [];
  try {
    let q = supabase.from('game_results').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (mode) q = q.eq('mode', mode);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  } catch (err) {
    console.error('getGameResults error:', err);
    return [];
  }
}

export async function getGameProfile(userId) {
  const results = await getGameResults(userId);
  const totalXp = results.reduce((sum, r) => sum + (r.xp || 0), 0);
  const gamesPlayed = results.length;
  const bestByMode = {};
  for (const r of results) {
    const pct = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
    if (bestByMode[r.mode] === undefined || pct > bestByMode[r.mode]) bestByMode[r.mode] = pct;
  }
  return { totalXp, gamesPlayed, bestByMode, results };
}

/** هل لعب المستخدم نمطاً معيناً اليوم؟ */
export async function hasPlayedToday(userId, mode) {
  const today = new Date().toISOString().split('T')[0];
  const results = await getGameResults(userId, mode);
  return results.some((r) => (r.created_at || '').split('T')[0] === today);
}

/** أفضل نتيجة لنمط */
export async function getBestScore(userId, mode) {
  const results = await getGameResults(userId, mode);
  let best = 0;
  for (const r of results) {
    const pct = r.max_score ? Math.round((r.score / r.max_score) * 100) : 0;
    if (pct > best) best = pct;
  }
  return best;
}