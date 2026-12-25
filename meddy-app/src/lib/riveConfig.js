/**
 * إعدادات Rive المعزولة عن runtime.
 *
 * هذا الملف صغير عمداً: يُستورد من المكوّنات التي تحتاج معرفة وجود الملف
 * دون سحب @rive-app/react-canvas (~400KB) إلى الحزمة الأساسية.
 *
 * المصدر الافتراضي هو meddy.riv المرفق مع التطبيق (Vite ينسخه إلى assets
 * باسم يحمل hash). يبقى VITE_RIVE_MASCOT_URL تجاوزاً اختيارياً للتطوير.
 */
import { isRiveEnabled } from './rive/riveAssets.js';

const BUNDLED_MASCOT_URL = new URL('../assets/rive/meddy.riv', import.meta.url).href;

export { isRiveEnabled };

export function getRiveMascotSrc() {
  // ملاحظة: وصول مباشر لخاصية VITE_ كي يستبدلها Vite وقت البناء
  // ولا يُحقن كائن import.meta.env كاملاً (وفيه أسماء مفاتيح الخادم) في الحزمة.
  try {
    const override = import.meta.env.VITE_RIVE_MASCOT_URL;
    if (override) return override;
  } catch {
    // خارج Vite (اختبارات Node) نعود إلى عنوان الملف المرفق.
  }
  return BUNDLED_MASCOT_URL;
}
