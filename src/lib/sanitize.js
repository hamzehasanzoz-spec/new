/**
 * sanitizeAiText - تنظيف نص رد المساعد قبل عرضه في الدردشة
 * يزيل:
 * - وسوم HTML
 * - صيغ Markdown (عناوين، خط عريض، مائل، روابط، أزرار)
 * - الأحرف التحكم غير المسموحة
 * - الأسطر الزائدة
 */
export function sanitizeAiText(raw) {
  if (raw === null || raw === undefined) return '';
  let text = String(raw);

  // إزالة أي وسوم HTML
  text = text.replace(/<[^>]*>/g, '');

  // إزالة روابط Markdown مثل [نص](رابط)
  text = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

  // إزالة علامات التنسيق (Markdown): خط عريض، مائل، عنوان، كود
  text = text
    .replace(/(\*\*|__)(.*?)(?:\1|$)/gs, '$2')
    .replace(/(\*|_)(.*?)(?:\1|$)/gs, '$2')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/`{1,3}.*?`{1,3}/gs, '')
    .replace(/~~/g, '');

  // إزالة الأحرف التحكم غير المسموحة (مع الحفاظ على \n و \t)
  text = Array.from(text)
    .filter((ch) => {
      const code = ch.codePointAt(0) || 0;
      return code === 9 || code === 10 || (code > 31 && code !== 127);
    })
    .join('');

  // ضغط الأسطر الزائدة
  text = text.replace(/\n{3,}/g, '\n\n');

  return text.trim();
}
