// mascotPrefs.js — حفظ تفضيل إظهار/إخفاء الماسكوت محلياً.
export const MASCOT_VISIBLE_KEY = 'meddy_mascot_visible_v1';

export function readMascotVisible(scope = globalThis) {
  try {
    const raw = scope?.localStorage?.getItem(MASCOT_VISIBLE_KEY);
    if (raw === '0') return false;
    if (raw === '1') return true;
  } catch {
    // التخزين معطّل أو غير متاح: نعيد الافتراضي (ظاهر).
  }
  return true;
}

export function writeMascotVisible(visible, scope = globalThis) {
  try {
    const storage = scope?.localStorage;
    if (!storage) return false;
    storage.setItem(MASCOT_VISIBLE_KEY, visible ? '1' : '0');
    return true;
  } catch {
    return false;
  }
}
