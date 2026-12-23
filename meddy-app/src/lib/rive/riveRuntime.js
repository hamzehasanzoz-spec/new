// riveRuntime.js — ضبط محمّل WASM ليستخدم النسخة المستضافة محلياً فقط.
//
// نستدعي هذه الدالة قبل إنشاء أول Rive instance. إلغاء fallback مهم:
// القيمة الافتراضية في runtime تحاول CDN خارجياً عند فشل التحميل، وهذا يخالف
// سياسة self-hosting ويسبب طلباً خارجياً غير متوقع.
//
// لا نستورد runtime هنا: RiveStage يمرّر RuntimeLoader، فيبقى هذا الملف
// نقياً وقابلاً للاختبار في Node دون تحميل حزمة Rive.
import { RIVE_WASM_URL } from './riveAssets.js';

let configured = false;

export function configureRiveRuntime(loader, wasmUrl = RIVE_WASM_URL) {
  if (!loader) return false;
  if (configured) return false;
  configured = true;
  if (typeof loader.setWasmUrl === 'function') loader.setWasmUrl(wasmUrl);
  if (typeof loader.setWasmFallbackUrl === 'function') loader.setWasmFallbackUrl(null);
  if (typeof loader.setWasmThreadsUrl === 'function') loader.setWasmThreadsUrl(null);
  return true;
}

/** يُعيد الحالة الابتدائية للاختبارات فقط. */
export function resetRiveRuntimeConfig() {
  configured = false;
}
