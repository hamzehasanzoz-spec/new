// safeUrl.js — سماح صريح لبروتوكولات الروابط الآمنة في نصوص Markdown.
// يمنع javascript:/data:/vbscript: وأي محارف تحكم مخفية قبل الفحص.

const ALLOWED_PROTOCOLS = ['http:', 'https:', 'mailto:'];
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

/**
 * يعيد الرابط الآمن كما هو، أو سلسلة فارغة إن كان بروتوكوله غير مسموح.
 * يسمح أيضاً بالمسارات النسبية لأنها تُحلّ ضمن أصل التطبيق نفسه.
 */
export function safeExternalUrl(raw) {
  if (typeof raw !== 'string') return '';
  const value = raw.trim();
  if (!value || CONTROL_CHARS.test(value)) return '';
  if (value.startsWith('//') || value.includes('\\')) return '';
  try {
    const parsed = new URL(value, 'https://meddy.local');
    return ALLOWED_PROTOCOLS.includes(parsed.protocol) ? value : '';
  } catch {
    return '';
  }
}
