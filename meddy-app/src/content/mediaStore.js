// mediaStore.js — تخزين وسائط R2 محلياً: Cache Storage على الويب/WebView مع بديل ذاكرة.
// المفاتيح عناوين URL كاملة (مفتاح الملف أو مفتاح جزء غير مكتمل).
const MEDIA_CACHE = 'meddy-media-v1';
const memory = new Map();
const objectUrls = new Map();

const MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.epub': 'application/epub+zip',
  '.mobi': 'application/x-mobipocket-ebook',
  '.azw3': 'application/vnd.amazon.ebook',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

/** نوع MIME من امتداد المسار (للـ Blob والوسائط المحلية). */
export function mimeFromPath(filePath) {
  const name = String(filePath || '').toLowerCase();
  const dot = name.lastIndexOf('.');
  return (dot >= 0 && MIME_BY_EXT[name.slice(dot)]) || 'application/octet-stream';
}

function cacheAvailable() {
  return typeof caches !== 'undefined' && typeof caches.open === 'function';
}

function makeObjectUrl(key, blob) {
  if (!blob || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return null;
  if (objectUrls.has(key)) return objectUrls.get(key);
  const url = URL.createObjectURL(blob);
  objectUrls.set(key, url);
  return url;
}

async function readBlob(key) {
  if (!cacheAvailable()) return memory.get(key) || null;
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const hit = await cache.match(key);
    return hit ? await hit.blob() : null;
  } catch {
    return null;
  }
}

/** مخزن الويب (Cache Storage إن توفر وإلا ذاكرة الجلسة). */
export function getWebMediaStore() {
  return {
    read: readBlob,
    async write(key, blob) {
      if (!cacheAvailable()) {
        memory.set(key, blob);
        return;
      }
      const cache = await caches.open(MEDIA_CACHE);
      await cache.put(key, new Response(blob, {
        headers: { 'Content-Type': blob.type || 'application/octet-stream' },
      }));
    },
    async remove(key) {
      objectUrls.delete(key);
      if (!cacheAvailable()) {
        memory.delete(key);
        return;
      }
      try {
        const cache = await caches.open(MEDIA_CACHE);
        await cache.delete(key);
      } catch {}
    },
    async has(key) {
      if (!cacheAvailable()) return memory.has(key);
      try {
        const cache = await caches.open(MEDIA_CACHE);
        return !!(await cache.match(key));
      } catch {
        return false;
      }
    },
    async url(key) {
      const blob = await readBlob(key);
      return blob ? makeObjectUrl(key, blob) : null;
    },
    async clear() {
      objectUrls.clear();
      if (!cacheAvailable()) {
        memory.clear();
        return;
      }
      try { await caches.delete(MEDIA_CACHE); } catch {}
    },
  };
}
