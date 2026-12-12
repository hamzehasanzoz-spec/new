// prefetch.js — تسخين الشاشات مسبقاً في وقت الخمول.
//
// الفائدة: أول ضغطة على تبويب «تعلّم» أو «تدرّب» أو «حسابي» تفتح فوراً
// بدل انتظار تنزيل الحزمة. لا نُحمّل شيئاً على شبكات 2G أو عند تفعيل
// «توفير البيانات»، لأن الهدف تحسين الإحساس بالسرعة لا استهلاك الباقة.

/** هل يسمح اتصال المستخدم بالتحميل المسبق؟ (دالة نقية قابلة للاختبار) */
export function shouldPrefetch(connection) {
  if (!connection) return true;
  if (connection.saveData) return false;
  const type = String(connection.effectiveType || '');
  return !/(^|-)2g$/.test(type) && type !== 'slow-2g';
}

/** ينفّذ fn عند خمول المتصفح، مع مهلة احتياطية للمتصفحات القديمة. */
export function runWhenIdle(fn, { timeout = 2500 } = {}) {
  if (typeof window === 'undefined') return () => {};
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(fn, { timeout });
    return () => window.cancelIdleCallback?.(id);
  }
  const id = window.setTimeout(fn, timeout);
  return () => window.clearTimeout(id);
}

/** يجرّب تحميل وحدات دون إفشال شيء إن فشل أحدها. */
export function warmModules(importers = []) {
  for (const load of importers) {
    try {
      Promise.resolve(load()).catch(() => {});
    } catch {
      // تجاهل: التحميل المسبق تحسين اختياري
    }
  }
}
