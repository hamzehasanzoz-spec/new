// storageWrite.js — كتابة آمنة إلى localStorage مع تنبيه عند نفاد المساحة.
//
// كتابة التقدّم قد تفشل (مساحة ممتلئة، وضع التصفح الخاص) وكان الفشل صامتاً،
// فيرى الطالب جلسته محسوبة ثم تختفي بعد التحديث. هنا نرجع النتيجة بدل
// ابتلاع الخطأ، وننبّه مرة واحدة حتى تنجح كتابة تالية (بلا إغراق المستخدم).

const QUOTA_MESSAGE =
  'مساحة التخزين ممتلئة — لم يُحفظ آخر تقدّم. صدّر نسخة احتياطية من «حسابي» أو فرّغ مساحة ثم أعد المحاولة.';

export function isQuotaError(error) {
  if (!error) return false;
  return (
    error.name === 'QuotaExceededError'
    || error.name === 'NS_ERROR_DOM_QUOTA_REACHED'
    || error.code === 22
    || error.code === 1014
  );
}

/**
 * ينشئ كاتباً يحفظ النتيجة. notify يُستدعى مرة واحدة عند أول فشل مساحة،
 * ثم يُصفَّر بعد أول كتابة ناجحة كي يُنبَّه مجدداً لو تكرر النفاد.
 */
export function createStorageWriter({ getStorage, notify, message = QUOTA_MESSAGE } = {}) {
  let warned = false;

  return function write(key, value) {
    let store = null;
    try {
      store = typeof getStorage === 'function' ? getStorage() : globalThis.localStorage;
    } catch {
      store = null;
    }
    if (!store) return false;

    try {
      store.setItem(key, value);
      warned = false;
      return true;
    } catch (error) {
      if (!warned && isQuotaError(error) && typeof notify === 'function') {
        warned = true;
        try {
          notify(message);
        } catch {}
      }
      return false;
    }
  };
}
