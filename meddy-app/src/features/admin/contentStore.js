// contentStore.js — مخزن محتوى المرحلة E (أسئلة + ملفات) بتدفّق: مسودة → مراجعة → نشر.
// يعمل offline-first عبر localStorage، مع محاولة مزامنة Supabase إن كانت الجداول موجودة.
import { supabase } from '../../lib/supabase';

const QKEY = 'meddy_questions_v1';
const FKEY = 'meddy_files_v1';
const EVENT = 'meddy-content-change';

export const QUESTION_TYPES = {
  mcq: 'اختيار من متعدد',
  tf: 'صح أو خطأ',
  term: 'مصطلح',
  matching: 'مطابقة',
  case: 'حالة سريرية',
};

export const STATUS_LABELS = {
  draft: 'مسودة',
  review: 'قيد المراجعة',
  published: 'منشور',
  rejected: 'مرفوض',
};

export const FILE_KINDS = {
  pdf: 'PDF',
  image: 'صورة',
  link: 'رابط',
  doc: 'مستند',
};

export const LICENSES = ['CC BY', 'CC BY-SA', 'Public Domain', 'حكومي', 'مصدر داخلي'];

function uid(prefix) {
  const rnd = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}_${rnd}`;
}

function read(key) {
  try {
    const raw = localStorage.getItem(key);
    const val = raw ? JSON.parse(raw) : [];
    return Array.isArray(val) ? val : [];
  } catch {
    return [];
  }
}

function write(key, list) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* ignore quota */ }
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENT));
}

function notify() {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENT));
}

/* ── الأسئلة ───────────────────────────────────────────────────────────────── */
export function getQuestions() {
  return read(QKEY);
}

export function getPublishedQuestions() {
  return read(QKEY).filter((q) => q.status === 'published');
}

export function getQuestionsBySubject(subjectId) {
  return read(QKEY).filter((q) => q.subjectId === subjectId);
}

export function addQuestion(input) {
  const now = new Date().toISOString();
  const question = {
    id: uid('q'),
    subjectId: input.subjectId || '',
    topic: input.topic || 'عام',
    type: input.type || 'mcq',
    stem: input.stem || '',
    options: Array.isArray(input.options) ? input.options : [],
    answer: Number.isInteger(input.answer) ? input.answer : 0,
    explanation: input.explanation || '',
    difficulty: input.difficulty || 'medium',
    source: input.source || '',
    license: input.license || 'مصدر داخلي',
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };
  const list = read(QKEY);
  list.unshift(question);
  write(QKEY, list);
  syncQuestion(question).catch(() => {});
  return question;
}

export function setQuestionStatus(id, status) {
  const list = read(QKEY).map((q) => (
    q.id === id ? { ...q, status, updatedAt: new Date().toISOString() } : q
  ));
  write(QKEY, list);
  const q = list.find((x) => x.id === id);
  if (q) syncQuestion(q).catch(() => {});
  return q || null;
}

export function deleteQuestion(id) {
  write(QKEY, read(QKEY).filter((q) => q.id !== id));
  if (supabase) supabase.from('questions').delete().eq('id', id).then(() => {}, () => {});
}

async function syncQuestion(q) {
  if (!supabase) return;
  try {
    await supabase.from('questions').upsert({
      id: q.id,
      subject_id: q.subjectId,
      topic_id: q.topic,
      type: q.type,
      stem: q.stem,
      options: q.options,
      correct: q.answer,
      explanation: q.explanation,
      difficulty: q.difficulty,
      status: q.status,
      source_id: q.source,
      updated_at: q.updatedAt,
    });
  } catch {
    // الجدول غير موجود بعد — نكتفي بالنسخة المحلية
  }
}

/* ── الملفات ───────────────────────────────────────────────────────────────── */
export function getFiles() {
  return read(FKEY);
}

export function getPublishedFiles() {
  return read(FKEY).filter((f) => f.status === 'published');
}

export function addFile(input) {
  const now = new Date().toISOString();
  const file = {
    id: uid('f'),
    subjectId: input.subjectId || '',
    title: input.title || 'ملف بدون عنوان',
    kind: input.kind || 'link',
    url: input.url || '',
    dataUrl: input.dataUrl || '',
    size: input.size || 0,
    license: input.license || 'مصدر داخلي',
    offline: !!input.offline,
    status: input.status || 'published',
    createdAt: now,
    updatedAt: now,
  };
  const list = read(FKEY);
  list.unshift(file);
  write(FKEY, list);
  syncFile(file).catch(() => {});
  return file;
}

export function updateFile(id, patch) {
  const list = read(FKEY).map((f) => (f.id === id ? { ...f, ...patch, updatedAt: new Date().toISOString() } : f));
  write(FKEY, list);
  const f = list.find((x) => x.id === id);
  if (f) syncFile(f).catch(() => {});
  return f || null;
}

export function deleteFile(id) {
  write(FKEY, read(FKEY).filter((f) => f.id !== id));
  if (supabase) supabase.from('files').delete().eq('id', id).then(() => {}, () => {});
}

async function syncFile(f) {
  if (!supabase) return;
  try {
    await supabase.from('files').upsert({
      id: f.id,
      subject_id: f.subjectId,
      title: f.title,
      kind: f.kind,
      url: f.url,
      size: f.size,
      license: f.license,
      offline: f.offline,
      status: f.status,
      updated_at: f.updatedAt,
    });
  } catch {
    // الجدول غير موجود بعد
  }
}

/* ── مساعدات ───────────────────────────────────────────────────────────────── */
export function countByStatus(list) {
  return list.reduce((acc, item) => {
    const s = item.status || 'draft';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {});
}

export { notify as notifyContentChange, EVENT as CONTENT_EVENT };
