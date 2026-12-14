// swUpdate.js — إدارة تحديث الـService Worker بيد الطالب لا خلف ظهره.
//
// المشكلة: النسخة الجديدة تُثبَّت وتُفعَّل فوراً (skipWaiting) بينما الصفحة تعمل
// بجافاسكربت قديم. إن حُذفت حزمة كسولة في النشر الجديد، تظهر أخطاء تحميل حقيقية
// للطالب، ولهذا وُجد lazyWithRetry أصلاً. الأفضل: نُعلن «تحديث جاهز» ونعيد التحميل
// عند موافقة الطالب، مرة واحدة، بلا حلقات إعادة تحميل.
export const UPDATE_EVENT = 'meddy:update-ready';

const CHECK_EVERY_MS = 30 * 60 * 1000;

function defaultReload() {
  if (typeof window !== 'undefined') window.location.reload();
}

/**
 * يربط مراقبة تسجيل موجود (قابل للحقن في الاختبارات).
 * يعيد { applyUpdate, stop }.
 */
export function watchRegistration(registration, {
  onUpdate,
  reload = defaultReload,
  container,
  checkEveryMs = CHECK_EVERY_MS,
  setIntervalFn = typeof setInterval === 'function' ? setInterval : null,
  clearIntervalFn = typeof clearInterval === 'function' ? clearInterval : null,
} = {}) {
  const sw = container || (typeof navigator !== 'undefined' ? navigator.serviceWorker : null);
  if (!registration || !sw) return { applyUpdate: () => {}, stop: () => {} };

  let askedToReload = false;
  let announced = false;
  let timer = null;
  let fallbackTimer = null;

  const announce = () => {
    if (announced) return;
    announced = true;
    onUpdate?.(applyUpdate);
  };

  function applyUpdate() {
    askedToReload = true;
    const waiting = registration.waiting;
    if (waiting) {
      waiting.postMessage('SKIP_WAITING');
      // لو لم يصل controllerchange خلال 4 ثوانٍ (متصفح قديم) نعيد التحميل مباشرة.
      if (typeof setTimeout === 'function') {
        fallbackTimer = setTimeout(() => {
          fallbackTimer = null;
          if (askedToReload) reload();
        }, 4000);
      }
      return;
    }
    reload();
  }

  const onControllerChange = () => {
    if (!askedToReload) return;
    askedToReload = false;
    if (fallbackTimer && typeof clearTimeout === 'function') {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    reload();
  };

  const onUpdateFound = () => {
    const worker = registration.installing;
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state !== 'installed') return;
      // أول تثبيت: لا يوجد متحكّم سابق، فلا حاجة لإزعاج الطالب.
      if (!sw.controller) return;
      announce();
    });
  };

  registration.addEventListener('updatefound', onUpdateFound);
  sw.addEventListener('controllerchange', onControllerChange);

  const check = () => {
    if (typeof registration.update !== 'function') return;
    try {
      Promise.resolve(registration.update()).catch(() => {});
    } catch {}
  };

  if (setIntervalFn) timer = setIntervalFn(check, checkEveryMs);

  const onVisible = () => {
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') check();
  };
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', onVisible);
  }

  return {
    applyUpdate,
    stop() {
      registration.removeEventListener('updatefound', onUpdateFound);
      sw.removeEventListener('controllerchange', onControllerChange);
      if (typeof document !== 'undefined' && document.removeEventListener) {
        document.removeEventListener('visibilitychange', onVisible);
      }
      if (timer && clearIntervalFn) clearIntervalFn(timer);
      timer = null;
      if (fallbackTimer && typeof clearTimeout === 'function') clearTimeout(fallbackTimer);
      fallbackTimer = null;
    },
  };
}

/**
 * يسجّل /sw.js ويتابع التحديثات. الأخطاء صامتة: التطبيق يعمل بلا Service Worker.
 * onUpdate(applyUpdate) يُستدعى مرة واحدة عند توفّر نسخة جديدة فوق نسخة عاملة.
 */
export function registerServiceWorker({ onUpdate, reload, container } = {}) {
  const sw = container || (typeof navigator !== 'undefined' ? navigator.serviceWorker : null);
  if (!sw || typeof sw.register !== 'function') return null;

  let watcher = null;
  const start = async () => {
    try {
      const registration = await sw.register('/sw.js');
      watcher = watchRegistration(registration, { onUpdate, reload, container: sw });
      // تحقّق فوري: من فتح التطبيق بعد نشر جديد لا ينتظر نصف ساعة.
      if (typeof registration.update === 'function') {
        try {
          Promise.resolve(registration.update()).catch(() => {});
        } catch {}
      }
    } catch {
      // بلا SW يبقى التطبيق يعمل من الشبكة
    }
  };

  if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.readyState === 'complete') start();
  else if (typeof window !== 'undefined') window.addEventListener('load', start, { once: true });

  return {
    stop() { watcher?.stop(); },
    applyUpdate() { watcher?.applyUpdate(); },
  };
}
