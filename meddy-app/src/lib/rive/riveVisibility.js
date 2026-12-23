// riveVisibility.js — قرار تحميل Rive حسب الجهاز والشبكة وتفضيل الحركة.
//
// الدوال نقية وقابلة للاختبار. التطبيق يقرأ القيم من المتصفح ويمرّرها هنا،
// فلا يصل runtime Rive ولا WASM إلى جهاز لا ينبغي أن يحمّلهما.
export function isSlowConnection(connection) {
  if (!connection) return false;
  if (connection.saveData) return true;
  const type = String(connection.effectiveType || '').toLowerCase();
  return type === 'slow-2g' || type === '2g';
}

export function shouldLoadRive({
  enabled = true,
  reducedMotion = false,
  connection = null,
  online = true,
} = {}) {
  if (!enabled || reducedMotion || online === false) return false;
  return !isSlowConnection(connection);
}

export function getNavigatorConnection(nav = globalThis.navigator) {
  return nav?.connection || nav?.mozConnection || nav?.webkitConnection || null;
}

/** هل يدعم المتصفح IntersectionObserver؟ نمرّره لخيار useRive. */
export function shouldUseIntersectionObserver(scope = globalThis) {
  return typeof scope?.IntersectionObserver === 'function';
}

/** هل التبويب مخفي حالياً؟ نوقف الرسم عند إخفائه ونستأنف عند ظهوره. */
export function isDocumentHidden(doc = globalThis.document) {
  if (!doc) return false;
  return doc.hidden === true || doc.visibilityState === 'hidden';
}
