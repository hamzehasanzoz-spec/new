// riveAssets.js — ثوابت أصول Rive المستضافة محلياً.
//
// لا نستورد هنا runtime Rive ولا ملف .riv: هذا الملف خفيف ويُستورد من
// المكوّنات والاختبارات معاً، بينما يبقى @rive-app/react-canvas في حزمة كسولة.
export const RIVE_RUNTIME_VERSION = '2.57.0';
export const RIVE_WASM_URL = `/rive/rive-${RIVE_RUNTIME_VERSION}.wasm`;

// مفتاح واحد لإيقاف Rive والعودة للصورة الثابتة دون حذف الكود.
// القيمة الافتراضية مفعّلة؛ أوقفه بـ VITE_RIVE_ENABLED=false.
export function isRiveEnabled() {
  try {
    const raw = import.meta.env && import.meta.env.VITE_RIVE_ENABLED;
    if (raw === undefined || raw === null || raw === '') return true;
    return !['0', 'false', 'off', 'no'].includes(String(raw).trim().toLowerCase());
  } catch {
    return true;
  }
}
