// installPrompt.js — مخزن مفرد لحدث تثبيت PWA.
// يُهيّأ من main.jsx باكراً كي لا يضيع beforeinstallprompt قبل فتح شاشة الحساب.
let deferredEvent = null;
let installedFlag = false;
let initialized = false;
let version = 0;
const subscribers = new Set();

function emit() {
  version += 1;
  subscribers.forEach((fn) => fn());
}

export function initInstallPrompt() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (e) => {
    // منع الشريط الافتراضي كي نعرض زر التثبيت داخل التطبيق
    e.preventDefault();
    deferredEvent = e;
    emit();
  });

  window.addEventListener('appinstalled', () => {
    deferredEvent = null;
    installedFlag = true;
    emit();
  });
}

export function subscribeInstall(cb) {
  subscribers.add(cb);
  return () => {
    subscribers.delete(cb);
  };
}

export function getInstallVersion() {
  return version;
}

export function canInstall() {
  return !!deferredEvent;
}

export function isStandalone() {
  try {
    return window.matchMedia('(display-mode: standalone)').matches
      || window.navigator.standalone === true;
  } catch {
    return false;
  }
}

export function isInstalled() {
  return installedFlag || isStandalone();
}

export async function promptInstall() {
  if (!deferredEvent) return 'unavailable';
  const event = deferredEvent;
  deferredEvent = null;
  emit();
  event.prompt();
  const { outcome } = await event.userChoice;
  return outcome;
}
