// motionPref.js — تفضيل داخلي لتقليل الحركة.
//
// النظام (prefers-reduced-motion) يبقى المصدر الأول، لكن بعض الطلاب يريدون
// تهدئة الحركة داخل التطبيق فقط. نحفظ اختيارهم محلياً ونطبّقه على:
//   1) MotionConfig في framer-motion (عبر حدث).
//   2) سمة على <html> تُعطّل انتقالات CSS.
export const MOTION_KEY = 'meddy_reduce_motion_v1';
export const MOTION_EVENT = 'meddy-motion-change';

function store(scope) {
  try {
    const s = scope?.localStorage;
    if (s) {
      s.getItem(MOTION_KEY);
      return s;
    }
  } catch {}
  return null;
}

/** هل اختار الطالب تقليل الحركة؟ */
export function isMotionReduced(scope = globalThis) {
  try {
    return store(scope)?.getItem(MOTION_KEY) === '1';
  } catch {
    return false;
  }
}

/** يضع/يزيل سمة data-reduce-motion على <html>. */
export function applyMotionPreference(reduced, scope = globalThis) {
  try {
    const html = scope?.document?.documentElement;
    if (!html) return false;
    if (reduced) html.setAttribute('data-reduce-motion', '');
    else html.removeAttribute('data-reduce-motion');
    return true;
  } catch {
    return false;
  }
}

/** يحفظ الاختيار، يطبّقه فوراً، ويُعلم المستمعين. */
export function setMotionReduced(value, scope = globalThis) {
  const reduced = !!value;
  const s = store(scope);
  if (!s) return false;
  try {
    s.setItem(MOTION_KEY, reduced ? '1' : '0');
  } catch {
    return false;
  }
  applyMotionPreference(reduced, scope);
  try {
    const win = scope?.window;
    const Event = win?.CustomEvent || scope?.CustomEvent;
    if (win?.dispatchEvent && Event) {
      win.dispatchEvent(new Event(MOTION_EVENT, { detail: { reduced } }));
    }
  } catch {}
  return true;
}
