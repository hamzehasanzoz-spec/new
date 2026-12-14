// errorMonitor.js — مراقبة أخطاء الإنتاج بلا خدمة خارجية ولا بيانات شخصية.
//
// لماذا: بلا مراقبة، يصل الخطأ للطالب ولا نعرف به. Sentry يحتاج حساباً ومفتاحاً،
// وهذا الحل يعمل اليوم: يلتقط أخطاء النافذة والوعود المرفوضة وحدود React،
// ينظّف الرسالة من أي معرّف أو رابط أو مسار، ثم يرسلها حدثاً مجهولاً مع القياس
// الموجود أعلاه. التكرار يُجمَّع في عدّاد بدل إغراق الشبكة.
import { track as defaultTrack, flushAnalytics } from './analytics.js';

const MAX_SIGNATURES = 20;
const MAX_MESSAGE = 80;
const MAX_NAME = 40;
const MAX_SOURCE = 40;
const REPEAT_EVERY = 10;

// ضجيج معروف لا يعني عطلاً حقيقياً.
const NOISE = [
  /ResizeObserver loop/i,
  /^Script error\.?$/i,
  /AbortError/i,
  /\baborted\b/i,
  /The user aborted a request/i,
];

/** يزيل ما قد يحمل هوية: روابط، بريداً، مسارات ملفات، معرّفات UUID. */
export function sanitizeMessage(value) {
  let text = String(value ?? '').replace(/\s+/g, ' ').trim();
  text = text.replace(/https?:\/\/\S+/gi, '[رابط]');
  text = text.replace(/[^\s@]+@[^\s@]+\.[^\s@]{2,}/g, '[بريد]');
  text = text.replace(/[A-Za-z]:\\[^\s"']+|\/(?:Users|home)\/[^\s"']+/g, '[مسار]');
  text = text.replace(/\b[0-9a-f]{8}-[0-9a-f-]{20,}\b/gi, '[معرّف]');
  return text.slice(0, MAX_MESSAGE);
}

function baseName(value) {
  if (typeof value !== 'string' || !value) return '';
  return value.split(/[\\/]/).pop().slice(0, MAX_SOURCE);
}

function isNoise(message, name) {
  if (name === 'AbortError') return true;
  return NOISE.some((pattern) => pattern.test(message));
}

/** يحوّل أي خطأ (Error أو نص أو كائن رفض) إلى شكل ثابت قابل للإرسال. */
export function normalizeError(input, context = {}) {
  const isError = input instanceof Error;
  const rawName = isError
    ? input.name
    : context.name || (input && typeof input.name === 'string' ? input.name : '');
  const name = sanitizeMessage(rawName || 'Error').slice(0, MAX_NAME) || 'Error';
  const rawMessage = isError
    ? input.message
    : typeof input === 'string'
      ? input
      : (input && (input.message || input.reason)) || String(input ?? '');
  const message = sanitizeMessage(rawMessage);
  const line = Number.isFinite(context.line) ? Math.trunc(context.line) : null;
  const col = Number.isFinite(context.col) ? Math.trunc(context.col) : null;
  return {
    name,
    message,
    source: context.source || (context.fatal ? 'boundary' : 'window'),
    file: baseName(context.file),
    line: line && line >= 0 ? line : null,
    col: col && col >= 0 ? col : null,
    fatal: !!context.fatal,
    noise: isNoise(message, name) || !message,
  };
}

/**
 * مُجمِّع أخطاء مستقل عن المتصفح، قابل للحقن والاختبار.
 * report(event) يُستدعى عند أول ظهور لكل بصمة وكل REPEAT_EVERY تكرار.
 */
export function createErrorTracker({ report = () => {}, limit = MAX_SIGNATURES, now = () => Date.now() } = {}) {
  const seen = new Map();

  return {
    capture(input, context = {}) {
      const error = normalizeError(input, context);
      if (error.noise) return null;

      const key = `${error.name}|${error.message}|${error.file}|${error.line ?? ''}`;
      let entry = seen.get(key);
      if (!entry) {
        if (seen.size >= limit) return null;
        entry = { key, count: 0, firstAt: now(), lastAt: 0 };
        seen.set(key, entry);
      }

      entry.count += 1;
      entry.lastAt = now();

      const shouldSend = entry.count === 1 || entry.count % REPEAT_EVERY === 0;
      if (!shouldSend) return null;

      const event = {
        name: error.name,
        msg: error.message,
        src: error.file,
        line: error.line,
        fatal: error.fatal ? 1 : 0,
        count: entry.count,
        kind: error.source,
      };
      try {
        report('error', event);
      } catch {
        // المراقبة لا تُسقط التطبيق أبداً
      }
      return event;
    },

    snapshot() {
      return [...seen.values()].map((entry) => ({ ...entry }));
    },

    reset() {
      seen.clear();
    },
  };
}

const tracker = createErrorTracker({
  report: (name, props) => defaultTrack(name, props),
});

/** إرسال خطأ صريح (من حدود React مثلاً) إلى نفس المُجمِّع. */
export function reportError(error, context = {}) {
  const event = tracker.capture(error, context);
  // خطأ قاتل: نرسله فوراً بدل انتظار إخفاء الصفحة، فقد يعيد الطالب التحميل.
  if (event?.fatal) {
    try { flushAnalytics(); } catch {}
  }
  return event;
}

export function getErrorSnapshot() {
  return tracker.snapshot();
}

/**
 * يربط مستمعات المتصفح مرة واحدة. target قابل للحقن في الاختبارات.
 * يعيد دالة إزالة للتنظيف.
 */
export function installErrorMonitor(target = typeof window !== 'undefined' ? window : null, localTracker = tracker) {
  if (!target || typeof target.addEventListener !== 'function') return () => {};
  if (target.__meddyErrorMonitor) return () => {};

  const onError = (event) => {
    const reported = localTracker.capture(event?.error || event?.message || 'unknown', {
      source: 'window',
      file: event?.filename,
      line: event?.lineno,
      col: event?.colno,
      fatal: false,
    });
    if (reported) {
      try { flushAnalytics(); } catch {}
    }
  };

  const onRejection = (event) => {
    const reported = localTracker.capture(event?.reason || 'unhandledrejection', { source: 'promise' });
    if (reported) {
      try { flushAnalytics(); } catch {}
    }
  };

  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  target.__meddyErrorMonitor = true;

  return () => {
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
    delete target.__meddyErrorMonitor;
  };
}
