// srsCloud.js — مزامنة بطاقات المراجعة المتباعدة مع Supabase (أفضل جهد).
//
// المصدر الأساسي يبقى localStorage (يعمل بلا اتصال)، والسحابة مرآة تسمح
// بمواصلة المراجعة من جهاز آخر. أي فشل شبكي يُتجاهل بهدوء.
import { getReviewCards, mergeCards, MAX_STEP } from './srs.js';

export const SRS_TABLE = 'srs_cards';

// العميل يُحمّل عند الحاجة فقط: يسمح باختبار الدوال بعميل وهمي دون تهيئة Supabase.
let clientPromise = null;
function resolveClient() {
  if (!clientPromise) {
    clientPromise = import('../../lib/supabase.js')
      .then((m) => m.supabase)
      .catch(() => null);
  }
  return clientPromise;
}

/** يحوّل بطاقة محلية إلى صف قاعدة بيانات. دالة نقية. */
export function cardToRow(card, userId) {
  if (!card || !card.id || !userId) return null;
  const step = Math.max(0, Math.min(MAX_STEP, Number(card.step) || 0));
  return {
    user_id: userId,
    question_id: card.id,
    subject_id: card.subjectId || null,
    step,
    due_at: new Date(Number(card.due) || Date.now()).toISOString(),
    payload: card,
    updated_at: new Date(Number(card.at) || Date.now()).toISOString(),
  };
}

/** يحوّل صفاً سحابياً إلى بطاقة محلية (يعتمد الحمولة الكاملة إن وُجدت). */
export function rowToCard(row) {
  if (!row) return null;
  const base = row.payload && typeof row.payload === 'object' ? row.payload : {};
  const id = base.id || row.question_id;
  if (!id) return null;
  return {
    ...base,
    id,
    subjectId: base.subjectId || row.subject_id || '',
    step: typeof base.step === 'number' ? base.step : (Number(row.step) || 0),
    due: typeof base.due === 'number' ? base.due : Date.parse(row.due_at) || Date.now(),
    at: typeof base.at === 'number' ? base.at : Date.parse(row.updated_at) || 0,
  };
}

/** يرفع بطاقات محدّدة (أو كل البطاقات) إلى السحابة. لا يرمي أبداً. */
export async function pushReviewCards(userId, cards = getReviewCards(), { client } = {}) {
  if (!userId) return { ok: false, count: 0 };
  const rows = cards.map((c) => cardToRow(c, userId)).filter(Boolean);
  if (!rows.length) return { ok: true, count: 0 };
  const db = client || await resolveClient();
  if (!db) return { ok: false, count: 0 };
  try {
    const { error } = await db
      .from(SRS_TABLE)
      .upsert(rows, { onConflict: 'user_id,question_id' });
    return { ok: !error, count: error ? 0 : rows.length };
  } catch {
    return { ok: false, count: 0 };
  }
}

/** يجلب بطاقات المستخدم من السحابة (مصفوفة فارغة عند أي خطأ). */
export async function fetchReviewCards(userId, { client } = {}) {
  if (!userId) return [];
  const db = client || await resolveClient();
  if (!db) return [];
  try {
    const { data, error } = await db
      .from(SRS_TABLE)
      .select('question_id, subject_id, step, due_at, payload, updated_at')
      .eq('user_id', userId);
    if (error || !Array.isArray(data)) return [];
    return data.map(rowToCard).filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * مزامنة كاملة عند الدخول: نجلب، ندمج (الأحدث يفوز)، ثم نرفع البطاقات
 * المحلية الأحدث من نسختها السحابية فقط.
 * @returns {Promise<{ merged: number, pushed: number }>}
 */
export async function syncReviewCards(userId, { client } = {}) {
  if (!userId) return { merged: 0, pushed: 0 };
  const db = client || await resolveClient();
  if (!db) return { merged: 0, pushed: 0 };
  const cloud = await fetchReviewCards(userId, { client: db });
  const merged = mergeCards(cloud);
  const cloudAt = new Map(cloud.map((c) => [c.id, c.at || 0]));
  const toPush = getReviewCards().filter((c) => (c.at || 0) > (cloudAt.get(c.id) || 0));
  const res = await pushReviewCards(userId, toPush, { client: db });
  return { merged, pushed: res.count };
}
