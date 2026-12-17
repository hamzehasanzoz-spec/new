// examHistory.js — سجل محلي لمحاكاة الامتحان (آخر 20 محاولة).
//
// لماذا محلي؟ محاكاة الامتحان تعمل أصلاً في المتصفح، والتقدّم محلي أولاً.
// يُستخدم السجل في «مركز الامتحان» (جاهزية + آخر نتيجة) وفي تقرير ما بعد
// الامتحان، ويُمسح مع «إعادة ضبط التقدّم» كي لا تبقى أرقام قديمة.
import { createStorageWriter } from '../../lib/storageWrite.js';
import { toast } from '../../lib/toast.js';

export const EXAM_HISTORY_KEY = 'meddy_exam_history_v1';
export const MAX_EXAM_HISTORY = 20;

let memory = [];

const save = createStorageWriter({
  notify: (message) => toast.warning(message, 7000),
});

function sanitize(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const total = Number(entry.total);
  const safeTotal = Number.isFinite(total) && total > 0 ? Math.round(total) : 0;
  if (!safeTotal) return null;
  const rawScore = Number(entry.score);
  const score = Number.isFinite(rawScore) && rawScore >= 0
    ? Math.min(safeTotal || rawScore, Math.round(rawScore))
    : 0;
  const rawPct = Number(entry.percentage);
  const percentage = Number.isFinite(rawPct)
    ? Math.max(0, Math.min(100, Math.round(rawPct)))
    : safeTotal
      ? Math.round((score / safeTotal) * 100)
      : 0;
  const rawAt = entry.at ? new Date(entry.at).getTime() : Date.now();
  return {
    subject: typeof entry.subject === 'string' ? entry.subject.trim().slice(0, 120) : '',
    score,
    total: safeTotal,
    percentage,
    timeUsed: Math.max(0, Math.round(Number(entry.timeUsed) || 0)),
    answered: Math.max(0, Math.round(Number(entry.answered) || 0)),
    flagged: Math.max(0, Math.round(Number(entry.flagged) || 0)),
    at: new Date(Number.isFinite(rawAt) ? rawAt : Date.now()).toISOString(),
  };
}

function read() {
  try {
    const raw = localStorage.getItem(EXAM_HISTORY_KEY);
    if (!raw) return memory;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitize).filter(Boolean).slice(-MAX_EXAM_HISTORY);
  } catch {
    return memory;
  }
}

function write(list) {
  memory = list;
  save(EXAM_HISTORY_KEY, JSON.stringify(list));
  try {
    window.dispatchEvent(new CustomEvent('meddy-exam-change'));
  } catch {}
}

/** يحفظ نتيجة محاكاة امتحان. يعيد السجل المحفوظ أو null. */
export function saveExamResult(input = {}) {
  const src = input && typeof input === 'object' ? input : {};
  const entry = sanitize({ ...src, at: src.at || new Date().toISOString() });
  if (!entry) return null;
  const list = read();
  list.push(entry);
  write(list.slice(-MAX_EXAM_HISTORY));
  return entry;
}

export function getExamHistory() {
  return read();
}

export function getLastExam() {
  const list = read();
  return list.length ? list[list.length - 1] : null;
}

/** ملخّص سريع: العدد، المتوسط، الأفضل، والأخير. */
export function getExamSummary() {
  const list = read();
  if (!list.length) return { count: 0, average: null, best: null, last: null };
  const sum = list.reduce((acc, exam) => acc + exam.percentage, 0);
  const best = list.reduce((top, exam) => (exam.percentage > top.percentage ? exam : top), list[0]);
  return {
    count: list.length,
    average: Math.round(sum / list.length),
    best,
    last: list[list.length - 1],
  };
}

export function clearExamHistory() {
  memory = [];
  try { localStorage.removeItem(EXAM_HISTORY_KEY); } catch {}
  try {
    window.dispatchEvent(new CustomEvent('meddy-exam-change'));
  } catch {}
}
