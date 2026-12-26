// analytics.js — قياس أداء (RUM) وأحداث مجهولة، بلا أي بيانات شخصية.
// لا كوكيز ولا معرّفات دائمة: معرّف الجلسة عشوائي ويُحفظ في sessionStorage فقط.
// الإرسال دفعة واحدة عند إخفاء الصفحة عبر sendBeacon، وإلى /api/analytics افتراضياً.
// وصول مباشر لخاصية VITE_ كي يستبدله Vite وقت البناء ولا يُحقن كائن import.meta.env كاملاً.
import { apiUrl, isCrossOriginUrl } from './api.js';

function readAnalyticsEndpoint() {
  try {
    return import.meta.env.VITE_ANALYTICS_ENDPOINT || '/api/analytics';
  } catch {
    return '/api/analytics';
  }
}
const ENDPOINT = apiUrl(readAnalyticsEndpoint());
const ENABLED_KEY = 'meddy_analytics_enabled';
const SESSION_KEY = 'meddy_analytics_sid';
const MAX_EVENTS = 50;
const MAX_PROP_LEN = 80;

let enabled = readEnabled();
let initialized = false;
let sessionId = '';
let events = [];
let observers = [];
const vitals = { lcp: null, cls: 0, inp: null, ttfb: null };

function readEnabled() {
  try {
    return localStorage.getItem(ENABLED_KEY) !== '0';
  } catch {
    return true;
  }
}

export function isAnalyticsEnabled() {
  return enabled;
}

export function setAnalyticsEnabled(value) {
  enabled = !!value;
  try {
    localStorage.setItem(ENABLED_KEY, enabled ? '1' : '0');
  } catch {}
  if (!enabled) {
    events = [];
    observers.forEach((o) => {
      try { o.disconnect(); } catch {}
    });
    observers = [];
  }
}

function newSessionId() {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const id = (crypto.randomUUID && crypto.randomUUID()) || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return `anon-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/** تقليم الخصائص: أرقام/نصوص/منطقية فقط وبطول محدود — لا محتوى دراسي ولا معرّفات. */
function cleanProps(props) {
  if (!props || typeof props !== 'object') return {};
  const out = {};
  Object.keys(props).slice(0, 12).forEach((key) => {
    const v = props[key];
    if (typeof v === 'number' || typeof v === 'boolean') out[key] = v;
    else if (typeof v === 'string') out[key] = v.slice(0, MAX_PROP_LEN);
  });
  return out;
}

/** تسجيل حدث مجهول (اسم + خصائص بدائية فقط). */
export function track(name, props) {
  if (!enabled || !name) return;
  if (events.length >= MAX_EVENTS) events.shift();
  events.push({ n: String(name).slice(0, 40), p: cleanProps(props), t: Date.now() });
}

function observe(type, cb, opts) {
  try {
    const obs = new PerformanceObserver((list) => cb(list.getEntries()));
    obs.observe({ type, buffered: true, ...(opts || {}) });
    observers.push(obs);
  } catch {}
}

function readNavigation() {
  try {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) vitals.ttfb = Math.round(nav.responseStart);
  } catch {}
}

function buildPayload() {
  return {
    v: 1,
    sid: sessionId,
    path: typeof location !== 'undefined' ? location.pathname.slice(0, 120) : '',
    ts: Date.now(),
    vitals,
    events: events.slice(0, MAX_EVENTS),
    meta: {
      conn: navigator.connection?.effectiveType || null,
      dpr: Math.round((typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1) * 100) / 100,
      vw: typeof innerWidth !== 'undefined' ? innerWidth : null,
      vh: typeof innerHeight !== 'undefined' ? innerHeight : null,
      lang: navigator.language || null,
    },
  };
}

/** إرسال ما تراكم الآن. يُستدعى تلقائياً عند إخفاء الصفحة. */
export function flushAnalytics(beacon = false) {
  if (!enabled || !initialized) return;
  if (!events.length && !vitals.lcp && !vitals.inp && !vitals.ttfb) return;

  const body = JSON.stringify(buildPayload());
  events = [];

  try {
    // sendBeacon لا يستطيع إرسال طلب JSON عبر أصول مختلفة (يفرض preflight).
    // داخل التطبيق أو عند خادم API منفصل نستخدم fetch keepalive بدلاً منه.
    const pageOrigin = typeof location !== 'undefined' ? location.origin : undefined;
    const crossOrigin = isCrossOriginUrl(ENDPOINT, pageOrigin);
    if (beacon && navigator.sendBeacon && !crossOrigin) {
      const sent = navigator.sendBeacon(ENDPOINT, new Blob([body], { type: 'application/json' }));
      if (sent) return;
    }
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // القياس أفضل جهد — لا يؤثر على التطبيق
  }
}

/** لقطة محلية مفيدة للتشخيص ولا تُرسل تلقائياً. */
export function getAnalyticsSnapshot() {
  return { sessionId, vitals: { ...vitals }, events: events.slice() };
}

export function initAnalytics() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  sessionId = newSessionId();
  if (!enabled) return;

  readNavigation();

  observe('largest-contentful-paint', (entries) => {
    const last = entries[entries.length - 1];
    if (last) vitals.lcp = Math.round(last.startTime);
  });
  observe('layout-shift', (entries) => {
    entries.forEach((e) => {
      if (!e.hadRecentInput) vitals.cls = Math.round((vitals.cls + e.value) * 1000) / 1000;
    });
  });
  observe('event', (entries) => {
    entries.forEach((e) => {
      if (e.duration && (vitals.inp === null || e.duration > vitals.inp)) {
        vitals.inp = Math.round(e.duration);
      }
    });
  }, { durationThreshold: 40 });

  const onHide = () => {
    if (document.visibilityState === 'hidden') flushAnalytics(true);
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', () => flushAnalytics(true));
}
