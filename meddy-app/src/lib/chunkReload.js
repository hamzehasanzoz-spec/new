// chunkReload.js — إعادة تحميل واحدة عند فشل تنزيل حزمة كسولة.
//
// بعد كل نشر جديد تُستبدل ملفات JavaScript القديمة بأسماء جديدة. مستخدم فتح التطبيق
// قبل النشر يحتفظ بـ index قديم؛ وعند فتح تبويب كسول يطلب حزمة لم تعد
// موجودة فيرى شاشة خطأ. الحل المعتاد: إعادة تحميل الصفحة مرة واحدة فقط لكل
// جلسة كي يحصل على index الجديد، مع منع حلقة إعادة تحميل لا نهائية.

const FLAG = 'meddy_chunk_reload_v1';

function pickStore(storage) {
  if (storage) return storage;
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

/**
 * يحاول إعادة التحميل مرة واحدة لكل جلسة.
 * @returns {boolean} true إذا أعدنا التحميل، false إذا استُهلكت المحاولة سابقاً.
 */
export function reloadOnce(storage, reload) {
  const store = pickStore(storage);
  let used = false;
  try { used = store?.getItem(FLAG) === '1'; } catch {}
  if (used) return false;
  try { store?.setItem(FLAG, '1'); } catch {}
  const doReload = reload || (() => {
    if (typeof window !== 'undefined') window.location.reload();
  });
  doReload();
  return true;
}

/** يُصفَّر العلم بعد نجاح أي تحميل، فتظل الحماية متاحة للنشر التالي. */
export function clearChunkReload(storage) {
  const store = pickStore(storage);
  try { store?.removeItem(FLAG); } catch {}
}
