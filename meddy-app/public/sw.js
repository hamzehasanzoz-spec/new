// sw.js — Service Worker للعمل دون اتصال (Offline-first)
const CACHE = 'meddy-v1';

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

function cachePut(req, res) {
  return caches.open(CACHE).then((c) => c.put(req, res)).catch(() => {});
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // لا نعترض طلبات الـ API (بيانات ديناميكية)
  if (url.pathname.startsWith('/api/')) return;

  // التنقل: الشبكة أولاً ثم الكاش ثم index.html
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => { cachePut(req, res.clone()); return res; })
        .catch(() => caches.match(req).then((r) => r || caches.match('/index.html')))
    );
    return;
  }

  // الأصول: الكاش أولاً ثم الشبكة (مع التخزين)
  e.respondWith(
    caches.match(req).then((cached) =>
      cached ||
      fetch(req).then((res) => {
        if (res && res.status === 200) cachePut(req, res.clone());
        return res;
      })
    )
  );
});