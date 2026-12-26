// nativeRuntime.js — تكامل Capacitor الأصلي (تطبيق أندرويد).
// يُستورد ديناميكياً من main.jsx داخل التطبيق فقط، فلا تدخل حزم Capacitor
// في الحزمة الأولية للويب ولا تُحمّل في المتصفح إطلاقاً.
import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { Keyboard } from '@capacitor/keyboard';
import { SplashScreen } from '@capacitor/splash-screen';
import { resolveTheme, subscribeTheme } from './theme.js';

const BAR_STYLE_BY_THEME = {
  light: SystemBarsStyle.Light, // نص/أيقونات داكنة على خلفية فاتحة
  dark: SystemBarsStyle.Dark, // نص/أيقونات فاتحة على خلفية داكنة
};

function syncSystemBars(theme) {
  const style = BAR_STYLE_BY_THEME[theme] || BAR_STYLE_BY_THEME.light;
  return SystemBars.setStyle({ style }).catch(() => {});
}

/**
 * يرسل Escape إلى أعلى حوار مفتوح (useDialogA11y يستمع على document فيCapture)
 * ويعيد true إن أُغلق/طُلب إغلاق حوار. تُستخدم مع زر الرجوع في أندرويد.
 */
export function closeTopDialog(scope = globalThis) {
  const doc = scope?.document;
  if (!doc) return false;
  const dialog = doc.querySelector('[role="dialog"][aria-modal="true"]');
  if (!dialog) return false;
  const active = doc.activeElement;
  const target = active && typeof dialog.contains === 'function' && dialog.contains(active)
    ? active
    : dialog;
  const EventCtor = scope.KeyboardEvent || globalThis.KeyboardEvent;
  if (typeof EventCtor !== 'function') return false;
  try {
    target.dispatchEvent(new EventCtor('keydown', {
      key: 'Escape', code: 'Escape', bubbles: true, cancelable: true,
    }));
    return true;
  } catch {
    return false;
  }
}

function scrollActiveFieldIntoView(scope = globalThis) {
  const doc = scope?.document;
  const el = doc?.activeElement;
  if (!el || typeof el.scrollIntoView !== 'function') return;
  const reduced = doc.documentElement?.hasAttribute?.('data-reduce-motion');
  try {
    el.scrollIntoView({
      block: 'center',
      inline: 'nearest',
      behavior: reduced ? 'auto' : 'smooth',
    });
  } catch {}
}

/** إعداد واجهات النظام الأصلية. يعمل مرة واحدة داخل التطبيق فقط. */
export async function initNativeRuntime(scope = globalThis) {
  const win = scope?.window || scope;
  if (win?.__meddyNativeRuntime) return win.__meddyNativeRuntime;
  const state = { dispose: () => {} };
  if (win && typeof win === 'object') win.__meddyNativeRuntime = state;

  // 1) شريط الحالة/التنقل يتبع سمة التطبيق (لا سمة النظام فقط).
  syncSystemBars(resolveTheme());
  const unsubscribeTheme = subscribeTheme(syncSystemBars);

  // 2) شاشة البداية: نخفيها بعد أول رسم فعلي (autoHide يبقى شبكة أمان).
  const hideSplash = () => SplashScreen.hide({ fadeOutDuration: 150 }).catch(() => {});
  if (typeof win?.requestAnimationFrame === 'function') {
    win.requestAnimationFrame(() => win.requestAnimationFrame(hideSplash));
  } else {
    hideSplash();
  }

  // 3) لوحة المفاتيح: إبقاء الحقل النشط ظاهراً فوقها بعد اكتمال حركتها.
  const keyboardListener = await Keyboard.addListener('keyboardDidShow', () => {
    scrollActiveFieldIntoView(scope);
  }).catch(() => null);

  // 4) زر الرجوع: يغلق الحوار المفتوح أولاً، ثم يعود في سجل WebView إن أمكن
  //    (canGoBack من الإضافة، وليس history.length لأن السجل قد يحتفظ بمدخل أمامي
  //    بعد الرجوع)، وإلا يُصغّر التطبيق بدل إغلاقه القسري (سلوك أندرويد المتوقع).
  const backListener = await App.addListener('backButton', (event) => {
    if (closeTopDialog(scope)) return;
    if (event?.canGoBack) {
      try {
        win.history.back();
        return;
      } catch {}
    }
    App.minimizeApp().catch(() => {});
  }).catch(() => null);

  state.dispose = () => {
    try { unsubscribeTheme?.(); } catch {}
    try { keyboardListener?.remove?.(); } catch {}
    try { backListener?.remove?.(); } catch {}
    try { delete win.__meddyNativeRuntime; } catch {}
  };
  return state;
}
