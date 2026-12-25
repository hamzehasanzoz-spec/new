// sw.js — Service Worker للعمل دون اتصال (Offline-first)
// استراتيجية:
//  - التنقل (HTML): الشبكة أولاً ثم الكاش ثم app shell
//  - الأصول الثابتة (JS/CSS/خطوط/صور): الكاش أولاً مع تحديث في الخلفية
//  - لا نعترض طلبات الـ API
// v5: Rive WASM وملف .riv يُخزَّنان عند الطلب فقط، ولا يدخلان PRECACHE.
// v6: هوية MEDDY BUDDY الجديدة (أيقونات السحابة الطبية) تستبدل الكاش القديم.
// v7: لا نخزّن إلا استجابات التنقل الناجحة (res.ok) كي لا تثبّت صفحة خطأ 5xx.
const VERSION = 'v7';
const CACHE = `meddy-${VERSION}`;

const PRECACHE = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/fonts/fonts.css',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(u))))
    // لا skipWaiting هنا: النسخة الجديدة تنتظر موافقة الطالب عبر رسالة SKIP_WAITING،
    // فلا يحلّ الـSW الجديد محل القديم وسط جلسة ويطلب حزماً حُذفت من الخادم.
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// اسمح للصفحة بتفعيل نسخة جديدة فوراً عند توفرها
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

// إشعارات الدفع — جاهزة عند إرسال الخادم؛ تعمل حتى بلا مفاتيح في العميل.
self.addEventListener('push', (e) => {
  let data = {};
  try {
    data = e.data ? e.data.json() : {};
  } catch {
    data = { body: e.data ? e.data.text() : '' };
  }
  const title = data.title || 'MEDDY BUDDY';
  const options = {
    body: data.body || 'لديك تحديث جديد في مسارك.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    dir: 'rtl',
    lang: 'ar',
    tag: data.tag || 'meddy-update',
    data: { url: data.url || '/' },
  };
  e.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url || '/';
  e.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows[0];
    if (existing) {
      await existing.focus();
      if (existing.navigate) await existing.navigate(url);
      return;
    }
    if (self.clients.openWindow) await self.clients.openWindow(url);
  })());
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
        .then((res) => {
          if (res && res.ok) cachePut(req, res.clone());
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/index.html')))
    );
    return;
  }

  // الأصول: الكاش أولاً ثم الشبكة، مع تحديث صامت في الخلفية
  e.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) cachePut(req, res.clone());
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
