/**
 * إعدادات Rive المعزولة عن runtime.
 *
 * هذا الملف صغير عمداً: يُستورد من المكوّنات التي تحتاج معرفة وجود الملف
 * دون سحب @rive-app/react-canvas (~400KB) إلى الحزمة الأساسية.
 */
export function getRiveMascotSrc() {
  try {
    return (import.meta.env && import.meta.env.VITE_RIVE_MASCOT_URL) || '';
  } catch {
    return '';
  }
}
