// importData.js — استعادة نسخة محمولة صدّرها التطبيق.
//
// نقبل فقط ملفاً من إنتاج MEDDY BUDDY وبنسخة معروفة، ثم نستبدل التقدّم
// والبطاقات بعد تنظيم progress.js. لا نلمس الحساب ولا السحابة.
import { replaceProgress } from '../features/learn/progress.js';
import { clearSrs, mergeCards, getReviewCards } from '../features/learn/srs.js';

export const IMPORT_VERSION = 1;

export const IMPORT_ERRORS = {
  'invalid-json': 'الملف ليس JSON صالحاً.',
  'not-meddy': 'هذا الملف ليس نسخة من MEDDY BUDDY.',
  'bad-version': 'نسخة الملف غير مدعومة.',
  empty: 'الملف لا يحتوي تقديماً.',
};

/**
 * يقرأ نص الملف ويتحقق من شكله فقط.
 * @returns {{ok:true, data:{progress:object, cards:Array, exportedAt:string|null}}|{ok:false, reason:string}}
 */
export function parseExport(text) {
  let data;
  try {
    data = JSON.parse(String(text ?? ''));
  } catch {
    return { ok: false, reason: 'invalid-json' };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, reason: 'invalid-json' };
  }
  if (data.app !== 'MEDDY BUDDY' || data.kind !== 'local-progress') {
    return { ok: false, reason: 'not-meddy' };
  }
  if (Number(data.version) !== IMPORT_VERSION) {
    return { ok: false, reason: 'bad-version' };
  }
  if (!data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) {
    return { ok: false, reason: 'empty' };
  }
  return {
    ok: true,
    data: {
      progress: data.progress,
      cards: Array.isArray(data.review?.cards) ? data.review.cards : [],
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : null,
    },
  };
}

/** يستبدل الحالة المحلية بعد التحقق. */
export function restoreExport(data) {
  if (!data || typeof data !== 'object' || !data.progress) return { ok: false };
  replaceProgress(data.progress);
  clearSrs();
  const cards = Array.isArray(data.cards) ? data.cards : [];
  if (cards.length) mergeCards(cards);
  return { ok: true, cards: getReviewCards().length };
}
