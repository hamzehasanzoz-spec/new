// library.js — تحميل مكتبة الأسئلة المضمّنة (manifest+وحدات) ووسائط R2 للعمل بلا إنترنت.
// الأولوية لـ bundle/manifest.json (schemaVersion 2: وحدات لكل مادة داخل الحزمة)،
// مع توافق خلفي مع manifest.json القديم (schemaVersion 1: ملف لكل مادة).
import { normalizeQuestion, validateQuestion } from './schema.js';
import { requestPersistentStorage } from '../lib/persist.js';
import {
  clearMediaCache, downloadSubjectMedia, getMediaBase, removeSubjectMedia,
} from './media.js';

export { getMediaBase, loadMediaManifest, getMediaPack, resolveMediaUrl, setMediaBase } from './media.js';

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
const BUNDLE_BASE = `${BASE}/bundle`;
const CACHE_NAME = 'meddy-content-v1';
const BUNDLE_MANIFEST = 'bundle/manifest.json';
const LEGACY_MANIFEST = 'manifest.json';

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

function normalizeManifest(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data) || data.kind === 'media') return null;
  const core = data.kind === 'core' || Number(data.schemaVersion) >= 2;
  return {
    schemaVersion: core ? 2 : 1,
    kind: core ? 'core' : 'legacy',
    generatedAt: data.generatedAt || null,
    subjects: data.subjects && typeof data.subjects === 'object' && !Array.isArray(data.subjects)
      ? data.subjects
      : {},
  };
}

/** يعيد manifest المحتوى (الحزمة المضمّنة أولاً)، أو manifestاً فارغاً إن لم يوجد. */
export async function loadManifest({ force = false } = {}) {
  if (manifest && !force) return manifest;
  if (manifestPromise && !force) return manifestPromise;
  const task = (async () => {
    for (const rel of [BUNDLE_MANIFEST, LEGACY_MANIFEST]) {
      try {
        const res = await fetch(`${BASE}/${rel}`, { cache: 'no-cache' });
        if (!res.ok) continue;
        const data = await res.json();
        const normalized = normalizeManifest(data);
        if (normalized) {
          manifest = normalized;
          return manifest;
        }
      } catch {}
    }
    manifest = { schemaVersion: 1, kind: 'legacy', generatedAt: null, subjects: {} };
    return manifest;
  })();
  manifestPromise = task;
  return task;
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

async function fetchJson(url, { force = false } = {}) {
  if (!force) {
    const cached = await readCached(url);
    if (cached) return cached;
  }
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  await writeCached(url, data);
  return data;
}

function textUrlsFor(meta) {
  if (!meta || typeof meta !== 'object') return [];
  const versionKey = encodeURIComponent(meta.version ?? meta.count ?? 1);
  if (Array.isArray(meta.units)) {
    return meta.units
      .filter((unit) => unit && typeof unit.file === 'string')
      .map((unit) => {
        const v = encodeURIComponent(unit.sha256 ? String(unit.sha256).slice(0, 16) : versionKey);
        return `${BUNDLE_BASE}/${String(unit.file).replace(/^\/+/, '')}?v=${v}`;
      });
  }
  if (typeof meta.file === 'string' && meta.file) {
    return [`${BASE}/${meta.file.replace(/^\/+/, '')}?v=${versionKey}`];
  }
  return [];
}

/**
 * يحمّل أسئلة مادة واحدة (وحدات الحزمة أو ملفاً قديماً)، أو يعيد المحمّل سابقاً.
 * إن لم تكن للمادة بيانات في manifest يعيد { found:false, questions:[] } بلا شبكة.
 */
export async function loadSubject(subjectId, { force = false } = {}) {
  if (!subjectId) return null;
  if (!force && subjects.has(subjectId)) return subjects.get(subjectId);
  if (!force && pending.has(subjectId)) return pending.get(subjectId);

  const task = (async () => {
    const data = await loadManifest();
    const meta = data.subjects?.[subjectId];
    const hasUnits = Array.isArray(meta?.units);
    const hasFile = typeof meta?.file === 'string' && meta.file;
    if (!meta || typeof meta !== 'object' || (!hasUnits && !hasFile)) {
      const empty = { subjectId, questions: [], found: false, version: null };
      subjects.set(subjectId, empty);
      return empty;
    }

    const urls = textUrlsFor(meta);
    let list;
    if (hasUnits) {
      const unitLists = await Promise.all(urls.map(async (url) => {
        const raw = await fetchJson(url, { force });
        return Array.isArray(raw) ? raw : (raw?.questions || []);
      }));
      list = unitLists.flat();
    } else {
      const raw = await fetchJson(urls[0], { force });
      list = Array.isArray(raw) ? raw : (raw?.questions || []);
    }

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
// تحميلها الآن + وسائط R2 الخاصة بها (إن ضُبط VITE_MEDIA_BASE) + تسجيلها حتى
// يجدها الطالب جاهزة بلا إنترنت.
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

/**
 * حمّل أسئلة المادة (ووسائطها إن ضُبط عنوان R2) الآن وعلّمها كحزمة أوفلاين.
 * يعيد `{ ok:true, count }` أو مع `media` إن كان R2 مفعّلاً.
 */
export async function downloadSubjectPack(subjectId, { title, onProgress } = {}) {
  const entry = await loadSubject(subjectId);
  if (!entry?.found) return { ok: false, reason: entry?.error ? 'error' : 'missing' };

  let media = null;
  if (getMediaBase()) {
    media = await downloadSubjectMedia(subjectId, { onProgress });
    if (!media.ok) return { ok: false, reason: media.reason, media };
  }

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
  return { ok: true, count: entry.questions.length, ...(media ? { media } : {}) };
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

/** أزل ملف/وحدات المادة من الكاش ووسائطها المحلية وامسح تسجيل الحزمة (يبقى manifest). */
export async function removeSubjectPack(subjectId) {
  const packs = readPacks();
  delete packs[subjectId];
  writePacks(packs);
  try {
    const data = await loadManifest();
    const meta = data.subjects?.[subjectId];
    if (meta && typeof caches !== 'undefined') {
      const cache = await caches.open(CACHE_NAME);
      for (const url of textUrlsFor(meta)) {
        await cache.delete(url);
      }
    }
  } catch {}
  try { await removeSubjectMedia(subjectId); } catch {}
  return true;
}

/** يفرّغ الذاكرة و manifest و Cache Storage وحزم الوسائط (للتحديث القسري أو الاختبارات). */
export async function clearContentCache() {
  manifest = null;
  manifestPromise = null;
  subjects.clear();
  pending.clear();
  emit();
  if (typeof caches !== 'undefined') {
    try { await caches.delete(CACHE_NAME); } catch {}
  }
  await clearMediaCache();
}
