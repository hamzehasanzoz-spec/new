// push.js — تذكير يومي عبر إشعارات الويب (Web Push).
//
// كل شيء هنا «أفضل جهد»: التطبيق يعمل كاملاً بلا اشتراك، وفشل الشبكة أو
// غياب مفاتيح VAPID لا يكسر شيئاً. الاشتراك يُخزَّن في Supabase كي يستطيع
// مجدول (cron) إرسال تذكير واحد يومياً.
import { dayKey } from './dateKey.js';
import { DEFAULT_REMINDER_HOUR, getReminderHour } from './setupPrefs.js';

export const PUSH_TABLE = 'push_subscriptions';
export { DEFAULT_REMINDER_HOUR } from './setupPrefs.js';

// مفتاح «سُئل مرة واحدة» — لا نطلب إذن الإشعارات أكثر من مرة بعد أول إنجاز.
export const PUSH_ASK_KEY = 'meddy_push_ask_v1';

// وصول مباشر لخاصية VITE_ (لا import.meta.env كاملاً) كي لا تُحقن أسماء متغيرات الخادم في الحزمة.
function readVapidPublic() {
  try {
    return import.meta.env.VITE_VAPID_PUBLIC_KEY || '';
  } catch {
    return '';
  }
}

// الإرسال الفعلي غير مفعّل بعد؛ لا نُظهر واجهة اشتراك توهم الطالب بأن التذكير سيعمل.
// يُفعَّل صراحة بـ VITE_PUSH_ENABLED=true بعد إضافة مرسل الإشعارات.
function readPushDeliveryEnabled() {
  try {
    return import.meta.env.VITE_PUSH_ENABLED === 'true';
  } catch {
    return false;
  }
}

const VAPID_PUBLIC = readVapidPublic();
const PUSH_DELIVERY_ENABLED = readPushDeliveryEnabled();

/** هل مفعّل تسليم الإشعارات صراحة في هذه النسخة؟ */
export function isPushDeliveryEnabled(enabled = PUSH_DELIVERY_ENABLED) {
  return enabled === true;
}

// العميل يُحمَّل عند الحاجة فقط، كما في srsCloud، لتسهيل الاختبار بعميل وهمي.
let clientPromise = null;
function resolveClient() {
  if (!clientPromise) {
    clientPromise = import('./supabase.js')
      .then((m) => m.supabase)
      .catch(() => null);
  }
  return clientPromise;
}

/** هل تسمح هذه البيئة بإشعارات الويب؟ دالة نقية. */
export function pushSupport(scope = globalThis) {
  const nav = scope?.navigator;
  const win = scope?.window || scope;
  return {
    serviceWorker: !!nav?.serviceWorker,
    pushManager: !!win?.PushManager,
    notification: typeof scope?.Notification !== 'undefined',
  };
}

/** هل تتوفر الشروط الثلاثة كلها؟ */
export function isPushSupported(scope = globalThis) {
  const s = pushSupport(scope);
  return s.serviceWorker && s.pushManager && s.notification;
}

/** هل ضُبط مفتاح VAPID العام وقت البناء؟ */
export function isPushConfigured(key = VAPID_PUBLIC) {
  return typeof key === 'string' && key.length >= 40;
}

/**
 * هل نحن على iOS خارج تطبيق مثبّت؟ إشعارات الويب لا تعمل هناك إلا بعد
 * «إضافة إلى الشاشة الرئيسية»، فنؤجّل الطلب بدل إظهار مفتاح لا يعمل.
 */
export function isIOSNotInstalled(scope = globalThis) {
  const nav = scope?.navigator;
  const win = scope?.window || scope;
  if (!nav) return false;
  const ios = /iPad|iPhone|iPod/.test(nav.userAgent || '')
    || (nav.platform === 'MacIntel' && (nav.maxTouchPoints || 0) > 1);
  if (!ios) return false;
  const standalone = win?.navigator?.standalone === true
    || (typeof win?.matchMedia === 'function' && win.matchMedia('(display-mode: standalone)').matches);
  return !standalone;
}

/** هل سُئل الطالب عن التذكير بعد أول إنجاز سابقاً؟ */
export function hasAskedPush(store = globalThis.localStorage) {
  try {
    return !!store?.getItem(PUSH_ASK_KEY);
  } catch {
    return false;
  }
}

export function markPushAsked(store = globalThis.localStorage) {
  if (!store || typeof store.setItem !== 'function') return false;
  try {
    store.setItem(PUSH_ASK_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

/**
 * يفكّ ترميز مفتاح عام بصيغة base64url إلى بايتات.
 * الصيغة قد تأتي بلا حشو أو بحروف URL-safe — نتعامل مع الحالتين.
 */
export function urlBase64ToUint8Array(base64) {
  const raw = String(base64 || '');
  const padded = raw.replace(/-/g, '+').replace(/_/g, '/').padEnd(
    raw.length + ((4 - (raw.length % 4)) % 4),
    '=',
  );
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** يحوّل اشتراك المتصفح إلى صف قاعدة بيانات. دالة نقية. */
export function subscriptionToRow(subscription, {
  userId, hour = DEFAULT_REMINDER_HOUR, timezone = '', now = Date.now(),
} = {}) {
  if (!subscription || !userId) return null;
  const json = typeof subscription.toJSON === 'function'
    ? subscription.toJSON()
    : subscription;
  const endpoint = json?.endpoint;
  const p256dh = json?.keys?.p256dh;
  const auth = json?.keys?.auth;
  if (!endpoint || !p256dh || !auth) return null;
  return {
    user_id: userId,
    endpoint,
    p256dh,
    auth,
    reminder_hour: Math.max(0, Math.min(23, Number(hour) || DEFAULT_REMINDER_HOUR)),
    timezone: timezone || '',
    updated_at: new Date(now).toISOString(),
  };
}

function timezoneLabel() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
}

/** يمنع تعليق المفتاح إن لم يسجّل عامل الخدمة نفسه بعد. */
function withTimeout(promise, ms = 8000) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => reject(new Error('push-timeout')), ms);
    }),
  ]);
}

/** حالة التذكير كما تظهر في الإعدادات. لا ترمي أبداً. */
export async function getPushState({ scope = globalThis } = {}) {
  const supported = isPushSupported(scope);
  const configured = isPushDeliveryEnabled() && isPushConfigured();
  const permission = supported ? scope.Notification.permission : 'default';
  let subscribed = false;
  if (supported && permission === 'granted') {
    try {
      const reg = await scope.navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      subscribed = !!sub;
    } catch {
      subscribed = false;
    }
  }
  return { supported, configured, permission, subscribed };
}

/** يحفظ الاشتراك في Supabase. يعيد true عند النجاح. */
export async function saveSubscription(userId, subscription, {
  hour = DEFAULT_REMINDER_HOUR, timezone = timezoneLabel(), client, now = Date.now(),
} = {}) {
  const row = subscriptionToRow(subscription, { userId, hour, timezone, now });
  if (!row) return false;
  const db = client || await resolveClient();
  if (!db) return false;
  try {
    const { error } = await db.from(PUSH_TABLE).upsert(row, { onConflict: 'endpoint' });
    return !error;
  } catch {
    return false;
  }
}

/** يحذف اشتراكاً من Supabase. لا يرمي أبداً. */
export async function removeSubscription(endpoint, { client } = {}) {
  if (!endpoint) return false;
  const db = client || await resolveClient();
  if (!db) return false;
  try {
    const { error } = await db.from(PUSH_TABLE).delete().eq('endpoint', endpoint);
    return !error;
  } catch {
    return false;
  }
}

/**
 * يشغّل التذكير اليومي: إذن → اشتراك بالمتصفح → حفظ في السحابة.
 * الساعة الافتراضية هي ما اختاره الطالب في التهيئة/الإعدادات.
 * @returns {Promise<'enabled'|'denied'|'unsupported'|'unconfigured'|'error'>}
 */
export async function enableDailyPush(userId, {
  hour, scope = globalThis, client, now = Date.now(), vapidKey = VAPID_PUBLIC,
  deliveryEnabled = PUSH_DELIVERY_ENABLED,
} = {}) {
  if (!userId) return 'error';
  if (!isPushSupported(scope)) return 'unsupported';
  if (!isPushDeliveryEnabled(deliveryEnabled) || !isPushConfigured(vapidKey)) return 'unconfigured';

  const reminderHour = Number.isFinite(Number(hour))
    ? Math.max(0, Math.min(23, Math.round(Number(hour))))
    : getReminderHour(scope?.localStorage);

  let permission = scope.Notification.permission;
  if (permission === 'default') {
    try {
      permission = await scope.Notification.requestPermission();
    } catch {
      permission = 'denied';
    }
  }
  if (permission !== 'granted') return 'denied';

  try {
    const reg = await withTimeout(scope.navigator.serviceWorker.ready);
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidKey),
      });
    }
    const saved = await saveSubscription(userId, sub, {
      hour: reminderHour, timezone: timezoneLabel(), client, now,
    });
    if (!saved) {
      // لا نُبقي اشتراكاً لا يعرفه الخادم
      await sub.unsubscribe().catch(() => {});
      return 'error';
    }
    return 'enabled';
  } catch {
    return 'error';
  }
}

/** يوقف التذكير ويلغي الاشتراك. يعيد true إن صار الحال «متوقف». */
export async function disableDailyPush({ scope = globalThis, client } = {}) {
  if (!isPushSupported(scope)) return true;
  try {
    const reg = await withTimeout(scope.navigator.serviceWorker.getRegistration());
    const sub = reg ? await reg.pushManager.getSubscription() : null;
    if (!sub) return true;
    const endpoint = sub.endpoint;
    await removeSubscription(endpoint, { client });
    await sub.unsubscribe();
    return true;
  } catch {
    return false;
  }
}

/** يخزّن آخر تذكير أُرسل محلياً — يمنع تكرار التذكير في اليوم نفسه. */
export const LAST_REMINDER_KEY = 'meddy_push_last_v1';

export function markReminderDay(store = globalThis.localStorage, today = dayKey()) {
  try {
    store.setItem(LAST_REMINDER_KEY, today);
    return true;
  } catch {
    return false;
  }
}

export function remindedToday(store = globalThis.localStorage, today = dayKey()) {
  try {
    return store.getItem(LAST_REMINDER_KEY) === today;
  } catch {
    return false;
  }
}
