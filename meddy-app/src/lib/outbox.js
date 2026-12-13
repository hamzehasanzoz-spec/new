// outbox.js — صندوق صادر للتقدّم الذي لم يصل إلى السحابة.
//
// الطالب قد ينهي جلسة في القطار أو مع شبكة متقطعة. بدل إسقاط النتيجة،
// نحفظها هنا ثم نرفعها عند أول اتصال. localStorage هو المخزن، والمنطق نقي
// كي يُختبر بلا شبكة.

export const OUTBOX_KEY = 'meddy_sync_queue_v1';
export const MAX_QUEUE = 200;

function memoryStore() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

const fallback = memoryStore();

function store(scope) {
  try {
    const s = scope?.localStorage;
    if (s) {
      s.getItem(OUTBOX_KEY);
      return s;
    }
  } catch {}
  return fallback;
}

/** يقرأ الصفوف المخزّنة. مصفوفة فارغة عند أي تلف. */
export function readOutbox(scope = globalThis) {
  try {
    const raw = store(scope).getItem(OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((e) => e && e.userId && e.lessonId);
  } catch {
    return [];
  }
}

function writeOutbox(rows, scope) {
  try {
    store(scope).setItem(OUTBOX_KEY, JSON.stringify(rows.slice(-MAX_QUEUE)));
    return true;
  } catch {
    return false;
  }
}

/**
 * يضيف نتيجة درس إلى الصادر. نتيجة أحدث لنفس الدرس/المستخدم تستبدل القديمة،
 * فلا ينتفخ الصندوق بكل محاولة.
 */
export function enqueueLesson(entry, scope = globalThis) {
  const { userId, lessonId, score = 100, xp = 0, at = Date.now() } = entry || {};
  if (!userId || !lessonId) return false;
  const rows = readOutbox(scope).filter(
    (e) => !(e.userId === userId && e.lessonId === lessonId),
  );
  rows.push({ userId, lessonId, score, xp, at });
  return writeOutbox(rows, scope);
}

/** يحذف عنصراً بعد نجاح رفعه. */
export function removeFromOutbox(userId, lessonId, scope = globalThis) {
  const rows = readOutbox(scope);
  const next = rows.filter((e) => !(e.userId === userId && e.lessonId === lessonId));
  if (next.length === rows.length) return false;
  return writeOutbox(next, scope);
}

/** الصفوف الخاصة بمستخدم واحد (يُترك الآخرون كما هم). */
export function pendingFor(userId, scope = globalThis) {
  return readOutbox(scope).filter((e) => e.userId === userId);
}

/** يفرّغ الصادر بالكامل (إعادة ضبط محلية). */
export function clearOutbox(scope = globalThis) {
  try {
    store(scope).removeItem(OUTBOX_KEY);
    return true;
  } catch {
    return false;
  }
}

/** عدد ما ينتظر الرفع لمستخدم. */
export function outboxSize(userId, scope = globalThis) {
  return pendingFor(userId, scope).length;
}
