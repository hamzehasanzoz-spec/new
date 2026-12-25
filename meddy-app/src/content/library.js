// library.js — تحميل مكتبة الأسئلة خارج حزمة JS (manifest + ملف لكل مادة).
// الأسئلة تبقى في public/content/subjects/*.json وتُحمَّل عند فتح المادة فقط،
// ثم تُخزَّن في الذاكرة + Cache Storage (إن توفر) لتفادي الشبكة في الزيارات التالية.
import { normalizeQuestion, validateQuestion } from './schema.js';
import { requestPersistentStorage } from '../lib/persist.js';

// وصول مباشر لخاصيتي VITE_ كي يستبدلهما Vite وقت البناء ولا يُحقن كائن import.meta.env كاملاً.
function readContentBase() {
  try {
    const custom = import.meta.env.VITE_CONTENT_BASE;
    const baseUrl = import.meta.env.BASE_URL;
    return String(custom || `${baseUrl || '/'}content`).replace(/\/+$/, '');
  } catch {
    return '/content';
  }
}
const BASE = readContentBase();
const CACHE_NAME = 'meddy-content-v1';

let manifest = null;
let manifestPromise = null;
const subjects = new Map(); // subjectId -> { subjectId, questions, found, version, error? }
const pending = new Map();
const listeners = new Set();
let contentVersion = 0;

export function getContentBase() {
  return BASE;
}

export function getContentVersion() {
  return contentVersion;
}

/** يُشترك في تغيّر المحتوى المحمّل (لإعادة رسم الشاشات). */
export function subscribeContent(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit() {
  contentVersion += 1;
  listeners.forEach((listener) => {
    try { listener(contentVersion); } catch {}
  });
}

/* ── Cache Storage (اختياري) ──────────────────────────────────────────────── */
async function readCached(url) {
  if (typeof caches === 'undefined') return null;
  try {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(url);
    return hit ? await hit.json() : null;
  } catch {
    return null;
  }
}

async function writeCached(url, data) {
  if (typeof caches === 'undefined') return;
  try {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(url, new Response(JSON.stringify(data), {
      headers: { 'Content-Type': 'application/json' },
    }));
  } catch {}
}

/** يعيد manifest المحتوى، أو manifestاً فارغاً إن لم يوجد (لا يكسر التطبيق). */
export async function loadManifest({ force = false } = {}) {
  if (manifest && !force) return manifest;
  if (manifestPromise && !force) return manifestPromise;
  manifestPromise = (async () => {
    try {
      const res = await fetch(`${BASE}/manifest.json`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`manifest ${res.status}`);
      const data = await res.json();
      manifest = {
        schemaVersion: 1,
        generatedAt: null,
        subjects: {},
        ...data,
        subjects: data?.subjects && typeof data.subjects === 'object' ? data.subjects : {},
      };
    } catch {
      manifest = { schemaVersion: 1, generatedAt: null, subjects: {} };
    }
    return manifest;
  })();
  return manifestPromise;
}

function sanitizeQuestions(rawList) {
  const out = [];
  (Array.isArray(rawList) ? rawList : []).forEach((raw) => {
    const normalized = normalizeQuestion(raw);
    if (!normalized) return;
    const result = validateQuestion(normalized);
    if (result.ok) out.push(result.question);
  });
  return out;
}

/**
 * يحمّل ملف مادة واحدة (أو يعيد المحمّل سابقاً).
 * إن لم يكن للمادة ملف في manifest يعيد { found:false, questions:[] } بلا شبكة.
 */
export async function loadSubject(subjectId, { force = false } = {}) {
  if (!subjectId) return null;
  if (!force && subjects.has(subjectId)) return subjects.get(subjectId);
  if (!force && pending.has(subjectId)) return pending.get(subjectId);

  const task = (async () => {
    const data = await loadManifest();
    const meta = data.subjects?.[subjectId];
    if (!meta?.file) {
      const empty = { subjectId, questions: [], found: false, version: null };
      subjects.set(subjectId, empty);
      return empty;
    }

    const versionKey = encodeURIComponent(meta.version ?? meta.count ?? 1);
    const url = `${BASE}/${String(meta.file).replace(/^\/+/, '')}?v=${versionKey}`;

    let raw = force ? null : await readCached(url);
    if (!raw) {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`subject ${subjectId}: ${res.status}`);
      raw = await res.json();
      await writeCached(url, raw);
    }

    const list = Array.isArray(raw) ? raw : (raw?.questions || []);
    const entry = {
      subjectId,
      questions: sanitizeQuestions(list),
      found: true,
      version: meta.version ?? null,
    };
    subjects.set(subjectId, entry);
    emit();
    return entry;
  })()
    .catch(() => {
      const failed = { subjectId, questions: [], found: false, version: null, error: true };
      subjects.set(subjectId, failed);
      return failed;
    })
    .finally(() => pending.delete(subjectId));

  pending.set(subjectId, task);
  return task;
}

/** أسئلة مادة محمّلة، أو null إن لم تُحمّل بعد. */
export function getSubjectQuestions(subjectId) {
  return subjects.get(subjectId)?.questions || null;
}

export function getLoadedSubjectIds() {
  return [...subjects.keys()];
}

/* ── حزم أوفلاين لكل مادة ────────────────────────────────────────────────── */
// الأسئلة تُخزَّن تلقائياً في Cache Storage عند أول تحميل. «تنزيل الحزمة» يعني
// تحميلها الآن + تسجيلها حتى يجدها الطالب جاهزة بلا إنترنت.
const PACKS_KEY = 'meddy_offline_packs_v1';

function readPacks() {
  try {
    const raw = localStorage.getItem(PACKS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writePacks(packs) {
  try { localStorage.setItem(PACKS_KEY, JSON.stringify(packs)); } catch {}
}

/** حالة حزمة مادة: `{ at, count, version }` أو null. */
export function getSubjectPack(subjectId) {
  if (!subjectId) return null;
  return readPacks()[subjectId] || null;
}

/** حمّل أسئلة المادة الآن وعلّمها كحزمة أوفلاين. */
export async function downloadSubjectPack(subjectId, { title } = {}) {
  const entry = await loadSubject(subjectId);
  if (!entry?.found) return { ok: false, reason: entry?.error ? 'error' : 'missing' };
  const packs = readPacks();
  packs[subjectId] = {
    at: Date.now(),
    count: entry.questions.length,
    version: entry.version,
    ...(title ? { title: String(title).slice(0, 80) } : {}),
  };
  writePacks(packs);
  // اطلب من المتصفح عدم حذف الحزمة عند ضغط المساحة (قد يرفض، فلا يهم).
  requestPersistentStorage();
  return { ok: true, count: entry.questions.length };
}

/** كل الحزم المخزّنة، الأحدث أولاً (للإدارة والمسح من الإعدادات). */
export function listSubjectPacks() {
  const packs = readPacks();
  return Object.keys(packs)
    .map((subjectId) => {
      const row = packs[subjectId];
      if (!row || typeof row !== 'object') return null;
      return {
        subjectId,
        title: row.title || '',
        at: Number(row.at) || 0,
        count: Number(row.count) || 0,
        version: row.version ?? null,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.at - a.at);
}

/** أزل ملف المادة من الكاش وامسح تسجيل الحزمة (يبقى manifest). */
export async function removeSubjectPack(subjectId) {
  const packs = readPacks();
  delete packs[subjectId];
  writePacks(packs);
  try {
    const data = await loadManifest();
    const meta = data.subjects?.[subjectId];
    if (meta?.file && typeof caches !== 'undefined') {
      const cache = await caches.open(CACHE_NAME);
      const versionKey = encodeURIComponent(meta.version ?? meta.count ?? 1);
      const url = `${BASE}/${String(meta.file).replace(/^\/+/, '')}?v=${versionKey}`;
      await cache.delete(url);
    }
  } catch {}
  return true;
}

/** يفرّغ الذاكرة و manifest و Cache Storage (للتحديث القسري أو الاختبارات). */
export async function clearContentCache() {
  manifest = null;
  manifestPromise = null;
  subjects.clear();
  pending.clear();
  emit();
  if (typeof caches !== 'undefined') {
    try { await caches.delete(CACHE_NAME); } catch {}
  }
}
