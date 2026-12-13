// theme.js — مصدر واحد لحالة السمة يتشاركه كل أزرار التبديل.
//
// كان useTheme يملك state مستقلاً في كل مكوّن، فزرّان معروضان معاً يختلفان
// بعد أول نقرة. هنا نقرأ من localStorage، ونطبّق على <html>، ونُعلم الجميع.
// ولا نكتب السمة عند أول زيارة: ما لم يختر الطالب صراحةً نتبع تفضيل النظام،
// فيتغيّر التطبيق مباشرة إن غيّر نظامه أثناء الاستخدام.
export const THEME_KEY = 'theme';

const listeners = new Set();

function notify(theme) {
  listeners.forEach((listener) => {
    try { listener(theme); } catch {}
  });
}

function storage(scope) {
  try {
    const s = scope?.localStorage;
    if (s) {
      s.getItem(THEME_KEY);
      return s;
    }
  } catch {}
  return null;
}

function hasStoredChoice(scope) {
  try {
    const value = storage(scope)?.getItem(THEME_KEY);
    return value === 'dark' || value === 'light';
  } catch {
    return false;
  }
}

/** السمة الفعّالة: اختيار الطالب إن وُجد، وإلا تفضيل النظام. */
export function resolveTheme(scope = globalThis) {
  try {
    const stored = storage(scope)?.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {}
  try {
    return scope?.window?.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

/** يطبّق السمة على <html> فقط (بلا حفظ)، ويُستخدم عند الإقلاع. */
export function applyTheme(theme, scope = globalThis) {
  try {
    const html = scope?.document?.documentElement;
    if (!html) return false;
    html.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    return true;
  } catch {
    return false;
  }
}

/** يحفظ اختيار الطالب، يطبّقه، ويُعلم كل المستمعين. */
export function setTheme(theme, scope = globalThis) {
  const next = theme === 'dark' ? 'dark' : 'light';
  const s = storage(scope);
  if (!s) return false;
  try {
    s.setItem(THEME_KEY, next);
  } catch {
    return false;
  }
  applyTheme(next, scope);
  notify(next);
  return true;
}

export function toggleTheme(scope = globalThis) {
  return setTheme(resolveTheme(scope) === 'dark' ? 'light' : 'dark', scope);
}

/** يُشترك في تغيّر السمة (يستخدمه useSyncExternalStore). */
export function subscribeTheme(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * يتابع تغيّر تفضيل النظام ما دام الطالب لم يختر يدوياً، ويزامن السمة بين
 * تبويبات المتصفح المفتوحة. يعيد دالة تنظيف.
 */
export function watchTheme(scope = globalThis) {
  const win = scope?.window;
  if (!win?.addEventListener) return () => {};
  let media = null;
  try { media = win.matchMedia?.('(prefers-color-scheme: dark)'); } catch {}

  const onSystem = () => {
    if (hasStoredChoice(scope)) return;
    const theme = resolveTheme(scope);
    applyTheme(theme, scope);
    notify(theme);
  };
  const onStorage = (event) => {
    if (event?.key !== THEME_KEY) return;
    const theme = resolveTheme(scope);
    applyTheme(theme, scope);
    notify(theme);
  };

  try { media?.addEventListener?.('change', onSystem); } catch {}
  win.addEventListener('storage', onStorage);
  return () => {
    try { media?.removeEventListener?.('change', onSystem); } catch {}
    win.removeEventListener('storage', onStorage);
  };
}
