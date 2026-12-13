// mistakeFilter.js — بحث وترتيب في بنك الأخطاء.
//
// نُطبّع العربية قبل المطابقة: التشكيل والتطويل والهمزات واختلاف الياء/التاء
// المربوطة. الطالب يكتب «القلب» أو «القلب» بلا تشكيل فيجد السؤال نفسه.

const DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** يوحّد النص العربي للمقارنة. */
export function normalizeArabic(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();
}

function searchBlob(item) {
  return normalizeArabic(
    `${item?.prompt || ''} ${item?.explanation || ''} ${item?.source || ''} ${item?.subjectId || ''}`,
  );
}

/**
 * يفلتر ويرتّب بنك الأخطاء.
 * @param {Array} items
 * @param {{query?: string, sort?: 'recent'|'frequent'}} options
 */
export function filterMistakes(items, { query = '', sort = 'recent' } = {}) {
  const list = (Array.isArray(items) ? items : [])
    .filter((item) => item && typeof item === 'object');
  const q = normalizeArabic(query);
  const matched = q ? list.filter((item) => searchBlob(item).includes(q)) : list.slice();

  if (sort === 'frequent') {
    matched.sort((a, b) => (Number(b?.times) || 0) - (Number(a?.times) || 0)
      || String(b?.at || '').localeCompare(String(a?.at || '')));
  } else {
    matched.sort((a, b) => String(b?.at || '').localeCompare(String(a?.at || '')));
  }
  return matched;
}
