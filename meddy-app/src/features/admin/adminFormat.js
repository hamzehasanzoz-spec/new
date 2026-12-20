// adminFormat.js — مساعدات عرض صغيرة مشتركة بين مكوّنات الإدارة.

/** حجم الملف بصيغة مقروءة (B / KB / MB). */
export function formatSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
