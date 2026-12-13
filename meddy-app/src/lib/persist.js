// persist.js — طلب تخزين دائم من المتصفح لحزم الأوفلاين.
//
// المتصفح قد يحذف Cache Storage عند ضغط المساحة. persist() يطلب استثناءً
// دائماً؛ قد يرفض المتصفح (أو يمنحه تلقائياً)، فلا نُفشل التنزيل بأي حال.
export async function requestPersistentStorage(scope = globalThis) {
  const storage = scope?.navigator?.storage;
  if (!storage || typeof storage.persist !== 'function') return false;
  try {
    return !!(await storage.persist());
  } catch {
    return false;
  }
}
