const KEY = 'meddy_onboarded_v1';

/** هل ما زال الطالب بحاجة إلى شاشة التهيئة الأولى؟ */
export function shouldShowOnboarding() {
  try {
    return !localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

/** يُعلَّم الطالب كمن أتم التهيئة (أو تخطّاها). */
export function markOnboarded() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {}
}
