// friendlyError.js — يحوّل خطأ تقنياً إلى رسالة يفهمها الطالب ونوع يحدد التصرف.
//
// المشكلة التي يحلها: الدردشة كانت تكتب «عذراً، حدث خطأ: HTTP 502 ...» داخل المحادثة.
// الطالب لا يحتاج اسم المزوّد ولا رقم الحالة؛ يحتاج أن يعرف: انتهى الاتصال؟ انتهت
// الجلسة؟ الخدمة مشغولة؟ وهل إعادة المحاولة ستنفع؟
//
// لا يعيد أي تفاصيل تقنية: الرسائل الإنجليزية أو التي تحمل HTTP/Error/path تُستبدل
// برسالة عامة، والرسائل العربية القصيرة الآمنة تُعرض كما هي.
const NETWORK = /failed to fetch|networkerror|load failed|network request failed|err_network/i;
const TIMEOUT = /abort|timed? ?out|استغرقت الاستجابة/i;
const BUSY = /\b429\b|الطلبات كثيرة|rate.?limit/i;
const AUTH = /\b401\b|\b403\b|سجّل الدخول|تسجيل الدخول|unauthorized|jwt/i;
const SERVER = /\b5\d{2}\b|تعذر الاتصال|تعذّر الاتصال|فشل التوليد|فشل الاتصال|المزودين|provider|internal server/i;
const UNSAFE = /http|error|details|undefined|null|stack|\bat\s.+:\d+/i;

const MESSAGES = {
  offline: { title: 'لا يوجد اتصال', message: 'تحقّق من الشبكة ثم أعد المحاولة.', retryable: true },
  timeout: { title: 'تأخّر الرد', message: 'استغرق الرد وقتاً أطول من المعتاد. أعد المحاولة.', retryable: true },
  busy: { title: 'الخدمة مشغولة الآن', message: 'جرّب مرة أخرى بعد لحظات قصيرة.', retryable: true },
  auth: { title: 'انتهت الجلسة', message: 'سجّل الدخول من جديد ثم أعد المحاولة.', retryable: false },
  server: { title: 'المساعد غير متاح مؤقتاً', message: 'تعذّر الوصول إلى خدمة المساعد. أعد المحاولة بعد لحظات.', retryable: true },
  network: { title: 'تعذّر الوصول إلى المساعد', message: 'تحقّق من الاتصال ثم أعد المحاولة.', retryable: true },
  unknown: { title: 'تعذّر إكمال الطلب', message: 'حدث خطأ غير متوقع. أعد المحاولة بعد لحظات.', retryable: true },
};

function rawMessage(input) {
  if (!input) return '';
  if (typeof input === 'string') return input.trim();
  if (typeof input.message === 'string') return input.message.trim();
  return '';
}

function isSafeArabic(text) {
  if (text.length < 3 || text.length > 90) return false;
  if (UNSAFE.test(text)) return false;
  return /[\u0600-\u06FF]/.test(text);
}

/** offline: تُحقن في الاختبارات؛ undefined يعني اقرأ من المتصفح. */
export function friendlyError(input, { offline } = {}) {
  const raw = rawMessage(input);
  const isOffline = typeof offline === 'boolean'
    ? offline
    : (typeof navigator !== 'undefined' && navigator.onLine === false);

  if (isOffline) return { kind: 'offline', ...MESSAGES.offline };
  if (TIMEOUT.test(raw)) return { kind: 'timeout', ...MESSAGES.timeout };
  if (AUTH.test(raw)) return { kind: 'auth', ...MESSAGES.auth };
  if (BUSY.test(raw)) return { kind: 'busy', ...MESSAGES.busy };
  if (SERVER.test(raw)) return { kind: 'server', ...MESSAGES.server };
  if (NETWORK.test(raw)) return { kind: 'network', ...MESSAGES.network };
  if (isSafeArabic(raw)) {
    return { kind: 'info', title: 'تعذّر إكمال الطلب', message: raw, retryable: true };
  }
  return { kind: 'unknown', ...MESSAGES.unknown };
}

/** نص واحد جاهز لـ ErrorState أو للـ toast. */
export function friendlyMessage(input, options) {
  const result = friendlyError(input, options);
  return `${result.title} — ${result.message}`;
}

// سبب مختصر يُذيّل اسم الإجراء: «تعذّر حفظ المحادثة — …».
const REASON = {
  offline: 'تحقّق من الشبكة ثم أعد المحاولة.',
  timeout: 'أعد المحاولة.',
  busy: 'جرّب بعد لحظات قصيرة.',
  auth: 'سجّل الدخول من جديد.',
  server: 'الخادم غير متاح مؤقتاً، أعد المحاولة بعد لحظات.',
  network: 'تحقّق من الاتصال ثم أعد المحاولة.',
  unknown: 'أعد المحاولة بعد لحظات.',
};

/**
 * friendlyAction — رسالة إخفاق محدّدة للعملية: «تعذّر حذف المحادثة — …».
 *
 * كانت الشاشات تكتب `'فشل الحفظ: ' + err.message`، فيصل نص Supabase الإنجليزي
 * أو رمز الحالة إلى الطالب. هنا يبقى اسم العملية عربياً واضحاً، ويُستبدل السبب
 * التقني بما يستطيع الطالب فعله، والرسائل العربية القصيرة الآمنة تبقى كما هي.
 */
export function friendlyAction(action, input, options) {
  const result = friendlyError(input, options);
  if (typeof action !== 'string' || !action.trim()) return friendlyMessage(input, options);
  const reason = result.kind === 'info' ? result.message : REASON[result.kind];
  return `تعذّر ${action.trim()}${reason ? ` — ${reason}` : ''}`;
}
