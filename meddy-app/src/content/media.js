// media.js — وسائط R2 (صور/PDF/كتب): manifest الوسائط + تنزيل لكل مادة مع
// استكمال التنزيل، فحص SHA-256، تخطّي غير المتغيّر، والتخزين المحلي الدائم.
import { requestPersistentStorage } from '../lib/persist.js';
import { createSha256 } from '../lib/sha256.js';
import { isNativePlatform } from '../lib/platform.js';
import { getWebMediaStore, mimeFromPath } from './mediaStore.js';

const MEDIA_PACKS_KEY = 'meddy_media_packs_v1';
const MEDIA_SCHEMA_VERSION = 2;

let mediaBaseOverride = null;
let mediaManifest = null;
let mediaManifestPromise = null;
let nativeStorePromise = null;

function readEnvMediaBase() {
  try {
    const value = import.meta.env.VITE_MEDIA_BASE;
    return value ? String(value).trim().replace(/\/+$/, '') : '';
  } catch {
    return '';
  }
}

/** عنوان R2 العام للوسائط (VITE_MEDIA_BASE)، أو '' إن لم يُضبط. */
export function getMediaBase() {
  return mediaBaseOverride ?? readEnvMediaBase();
}

/** يضبط عنوان الوسائط وقت التشغيل (للاختبارات أو التهيئة الديناميكية). */
export function setMediaBase(base) {
  mediaBaseOverride = base ? String(base).trim().replace(/\/+$/, '') : '';
  mediaManifest = null;
  mediaManifestPromise = null;
}

function emptyMediaManifest() {
  return {
    schemaVersion: MEDIA_SCHEMA_VERSION,
    kind: 'media',
    generatedAt: null,
    subjects: {},
  };
}

export function isMediaManifest(data) {
  return Boolean(
    data && typeof data === 'object' && !Array.isArray(data)
    && data.kind === 'media'
    && Number(data.schemaVersion) === MEDIA_SCHEMA_VERSION
    && data.subjects && typeof data.subjects === 'object' && !Array.isArray(data.subjects),
  );
}

/** يحمّل manifest الوسائط من R2 (مع إبقاء آخر نسخة ناجحة عند فشل الشبكة). */
export async function loadMediaManifest({ force = false } = {}) {
  const base = getMediaBase();
  if (!base) return emptyMediaManifest();
  if (mediaManifest && !force) return mediaManifest;
  if (mediaManifestPromise && !force) return mediaManifestPromise;
  const task = (async () => {
    try {
      const res = await fetch(`${base}/manifest.json`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`media manifest ${res.status}`);
      const data = await res.json();
      if (!isMediaManifest(data)) throw new Error('invalid media manifest');
      mediaManifest = {
        schemaVersion: MEDIA_SCHEMA_VERSION,
        kind: 'media',
        generatedAt: data.generatedAt || null,
        subjects: data.subjects,
      };
      return mediaManifest;
    } catch {
      return mediaManifest || emptyMediaManifest();
    }
  })();
  mediaManifestPromise = task;
  try {
    return await task;
  } finally {
    if (mediaManifestPromise === task) mediaManifestPromise = null;
  }
}

function encodePath(rel) {
  return String(rel || '')
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
}

function partKeyFor(url, sha256) {
  return `${url}${url.includes('?') ? '&' : '?'}__part=${String(sha256 || '').slice(0, 12)}`;
}

function readMediaPacks() {
  try {
    const raw = localStorage.getItem(MEDIA_PACKS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeMediaPacks(packs) {
  try { localStorage.setItem(MEDIA_PACKS_KEY, JSON.stringify(packs)); } catch {}
}

/** حالة حزمة وسائط مادة: `{ version, at, bytes, files }` أو null. */
export function getMediaPack(subjectId) {
  if (!subjectId) return null;
  return readMediaPacks()[subjectId] || null;
}

async function getMediaStore() {
  if (isNativePlatform()) {
    if (!nativeStorePromise) {
      nativeStorePromise = import('./nativeMediaStore.js').then((mod) => mod.createNativeMediaStore());
    }
    return nativeStorePromise;
  }
  return getWebMediaStore();
}

async function hasStorageSpace(bytesNeeded) {
  const storage = globalThis.navigator?.storage;
  if (!storage || typeof storage.estimate !== 'function' || bytesNeeded <= 0) return true;
  try {
    const { usage = 0, quota = 0 } = await storage.estimate();
    if (!quota) return true;
    return usage + Math.ceil(bytesNeeded * 1.05) <= quota;
  } catch {
    return true;
  }
}

async function feedBlob(hasher, blob) {
  const chunk = 1024 * 1024;
  for (let pos = 0; pos < blob.size; pos += chunk) {
    const buf = await blob.slice(pos, pos + chunk).arrayBuffer();
    hasher.update(new Uint8Array(buf));
  }
}

function failure(code, message) {
  return Object.assign(new Error(message || code), { code });
}

/**
 * ينزّل ملفاً واحداً مع استكمال عبر Range عند انقطاع الشبكة، ثم يتحقق من
 * الحجم وSHA-256 قبل كتابته في المخزن النهائي. يحفظ الجزء المنزَّل عند الفشل.
 */
async function downloadFile(store, url, file, onBytes) {
  const expected = String(file.sha256 || '').toLowerCase();
  const partKey = partKeyFor(url, expected);
  const expectedBytes = Number(file.bytes);
  let lastError = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let prefix = null;
    try {
      const partial = await store.read(partKey).catch(() => null);
      if (partial && partial.size > 0 && (!(expectedBytes > 0) || partial.size < expectedBytes)) {
        prefix = partial;
      } else if (partial) {
        await store.remove(partKey);
      }

      const offset = prefix ? prefix.size : 0;
      let res;
      try {
        res = await fetch(url, offset ? { headers: { Range: `bytes=${offset}-` } } : undefined);
      } catch {
        lastError = failure('network', 'fetch failed');
        continue;
      }

      if (res.status === 416 && offset > 0) {
        await store.remove(partKey);
        lastError = failure('network', 'range not satisfiable');
        continue;
      }
      if (!res.ok) {
        lastError = failure('network', `HTTP ${res.status}`);
        continue;
      }

      const resuming = offset > 0 && res.status === 206;
      if (!resuming) prefix = null;

      const hasher = createSha256();
      if (prefix) await feedBlob(hasher, prefix);
      const chunks = [];
      let received = 0;
      let streamError = null;

      try {
        const reader = res.body && typeof res.body.getReader === 'function' ? res.body.getReader() : null;
        if (reader) {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value && value.length) {
              hasher.update(value);
              chunks.push(value);
              received += value.length;
              if (typeof onBytes === 'function') onBytes((prefix ? prefix.size : 0) + received);
            }
          }
        } else {
          const buf = new Uint8Array(await res.arrayBuffer());
          if (buf.length) {
            hasher.update(buf);
            chunks.push(buf);
            received = buf.length;
            if (typeof onBytes === 'function') onBytes((prefix ? prefix.size : 0) + received);
          }
        }
      } catch {
        streamError = failure('network', 'stream interrupted');
      }

      if (streamError) {
        if (received > 0) {
          try {
            const partial = new Blob([...(prefix ? [prefix] : []), ...chunks], { type: mimeFromPath(file.path) });
            await store.write(partKey, partial);
          } catch {}
        }
        lastError = streamError;
        continue;
      }

      const totalReceived = (prefix ? prefix.size : 0) + received;
      if (expectedBytes > 0 && totalReceived !== expectedBytes) {
        await store.remove(partKey);
        throw failure('integrity', `size ${totalReceived} != ${expectedBytes}`);
      }
      if (expected && hasher.hex() !== expected) {
        await store.remove(partKey);
        throw failure('integrity', 'sha256 mismatch');
      }

      const blob = new Blob([...(prefix ? [prefix] : []), ...chunks], { type: mimeFromPath(file.path) });
      await store.write(url, blob);
      await store.remove(partKey);
      return { bytes: blob.size, attempts: attempt + 1 };
    } catch (error) {
      if (error?.code === 'integrity') throw error;
      lastError = failure('network', error?.message);
    }
  }

  throw lastError || failure('network', 'download failed');
}

/**
 * ينزّل وسائط مادة من R2 (أو يكمل الناقص فقط) ويعيد ملخصاً.
 * الملفات غير المتغيّرة (نفس sha256 وموجودة محلياً) تُتخطّى.
 */
export async function downloadSubjectMedia(subjectId, { onProgress } = {}) {
  const base = getMediaBase();
  if (!base) return { ok: true, files: 0, downloaded: 0, skipped: 0, bytes: 0 };

  const manifest = await loadMediaManifest();
  const subjectMeta = manifest.subjects?.[subjectId] || null;
  const files = (Array.isArray(subjectMeta?.files) ? subjectMeta.files : [])
    .filter((file) => file && typeof file.path === 'string' && /^[0-9a-f]{64}$/i.test(String(file.sha256 || '')))
    .map((file) => ({
      path: file.path,
      title: file.title ? String(file.title) : '',
      kind: file.kind || 'file',
      bytes: Number(file.bytes) || 0,
      sha256: String(file.sha256).toLowerCase(),
    }));
  const urlOf = (filePath) => `${base}/${encodePath(filePath)}`;

  const store = await getMediaStore();
  const packs = readMediaPacks();
  const previous = packs[subjectId] && typeof packs[subjectId] === 'object' ? packs[subjectId] : {};
  const localFiles = previous.files && typeof previous.files === 'object' ? { ...previous.files } : {};

  // احذف من الجهاز الملفات التي أزيلت من manifest الجديد.
  const wanted = new Set(files.map((file) => file.path));
  let stateChanged = false;
  for (const oldPath of Object.keys(localFiles)) {
    if (!wanted.has(oldPath)) {
      const oldUrl = localFiles[oldPath]?.url || urlOf(oldPath);
      await store.remove(oldUrl);
      delete localFiles[oldPath];
      stateChanged = true;
    }
  }
  if (stateChanged) {
    packs[subjectId] = { ...previous, files: localFiles };
    writeMediaPacks(packs);
  }

  const pending = [];
  let skipped = 0;
  let neededBytes = 0;
  for (const file of files) {
    const url = urlOf(file.path);
    const local = localFiles[file.path];
    const intact = local
      && String(local.sha256 || '').toLowerCase() === file.sha256
      && Number(local.bytes) === file.bytes
      && await store.has(url);
    if (intact) {
      skipped += 1;
    } else {
      pending.push({ file, url });
      neededBytes += file.bytes;
    }
  }

  if (pending.length && !(await hasStorageSpace(neededBytes))) {
    return { ok: false, reason: 'storage', files: files.length, downloaded: 0, skipped, bytes: 0 };
  }

  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
  let completedBytes = 0;
  let downloaded = 0;
  let bytes = 0;

  for (const { file, url } of pending) {
    try {
      const result = await downloadFile(store, url, file, (current) => {
        if (typeof onProgress !== 'function') return;
        try {
          onProgress({
            subjectId,
            file: file.path,
            fileIndex: files.indexOf(file),
            totalFiles: files.length,
            loaded: completedBytes + Math.min(current, file.bytes || current),
            totalBytes,
          });
        } catch {}
      });
      completedBytes += file.bytes || result.bytes;
      downloaded += 1;
      bytes += result.bytes;
      localFiles[file.path] = { sha256: file.sha256, bytes: file.bytes || result.bytes, url };
      packs[subjectId] = { ...(packs[subjectId] || previous), files: localFiles };
      writeMediaPacks(packs);
    } catch (error) {
      return {
        ok: false,
        reason: error?.code === 'integrity' ? 'integrity' : 'network',
        files: files.length,
        downloaded,
        skipped,
        bytes,
      };
    }
  }

  packs[subjectId] = {
    ...(packs[subjectId] || previous),
    version: subjectMeta?.version || null,
    at: Date.now(),
    bytes: totalBytes,
    files: localFiles,
  };
  writeMediaPacks(packs);
  if (files.length) requestPersistentStorage();
  return { ok: true, files: files.length, downloaded, skipped, bytes };
}

/** يحذف وسائط مادة مخزّنة محلياً (يبقى manifest). */
export async function removeSubjectMedia(subjectId) {
  const packs = readMediaPacks();
  const row = packs[subjectId];
  delete packs[subjectId];
  writeMediaPacks(packs);
  if (!row || typeof row !== 'object' || !row.files) return;
  const base = getMediaBase();
  const store = await getMediaStore();
  for (const filePath of Object.keys(row.files)) {
    const entry = row.files[filePath] || {};
    const url = entry.url || (base ? `${base}/${encodePath(filePath)}` : '');
    if (!url) continue;
    await store.remove(url);
    if (entry.sha256) await store.remove(partKeyFor(url, entry.sha256));
  }
}

/** عنوان محلي (أو بعيد) لملف وسائط معروف ضمن manifest. */
export async function resolveMediaUrl(filePath) {
  const rel = String(filePath || '').replace(/^\/+/, '');
  if (!rel) return null;
  const base = getMediaBase();
  if (!base) return rel;
  const url = `${base}/${encodePath(rel)}`;
  const store = await getMediaStore();
  if (await store.has(url)) {
    const local = await store.url(url);
    if (local) return local;
  }
  return url;
}

/** يفرّغ manifest الوسائط المخزّن وحزم الوسائط المحلية (للاختبارات/التحديث القسري). */
export async function clearMediaCache() {
  mediaManifest = null;
  mediaManifestPromise = null;
  try { localStorage.removeItem(MEDIA_PACKS_KEY); } catch {}
  try {
    const store = await getMediaStore();
    if (typeof store.clear === 'function') await store.clear();
  } catch {}
}
