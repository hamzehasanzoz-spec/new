// feedback.js — طبقة الإحساس الموحّدة (haptics + sound + micro-delay).
// كل عنصر تفاعلي في التطبيق يمرّ من هنا — تجربة لمس/صوت واحدة.

import { play } from './sound';

const STORAGE_KEY = 'meddy:feedback';
let enabled = true;

try {
  enabled = localStorage.getItem(STORAGE_KEY) !== '0';
} catch {
  /* localStorage غير متاح — الافتراضي مفعّل */
}

export function isFeedbackEnabled() {
  return enabled;
}

export function setFeedbackEnabled(v) {
  enabled = !!v;
  try {
    localStorage.setItem(STORAGE_KEY, v ? '1' : '0');
  } catch {
    /* noop */
  }
}

/** اهتزاز عبر WebAPI (Android/Chrome) — محمي بالكامل (iOS Safari يتجاهله). */
function vibe(pattern = 8) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    /* noop */
  }
}

export const feedback = {
  /** ضغط عادي: نبضة خفيفة + نقرة */
  tap() {
    if (!enabled) return;
    vibe(6);
    play('tap');
  },
  /** اختيار عنصر صغير */
  select() {
    if (!enabled) return;
    vibe(4);
    play('pop');
  },
  /** نجاح */
  success() {
    if (!enabled) return;
    vibe([10, 18, 8]);
    play('success');
  },
  /** خطأ */
  error() {
    if (!enabled) return;
    vibe([30, 50, 30]);
    play('error');
  },
  /** احتفال (إنجاز/اجتياز/اكتمال) */
  celebrate() {
    if (!enabled) return;
    vibe([12, 30, 12, 30, 40]);
    play('celebrate');
  },
};

/**
 * micro-delay — تأخير صغير (90ms) بعد الضغط قبل تنفيذ الفعل،
 * ليُرى أثر الحركة بدل أن تُفوت السريع جداً.
 */
export function microDelay(fn, ms = 90) {
  if (typeof fn !== 'function') return fn;
  return (...args) => {
    setTimeout(() => fn(...args), ms);
  };
}

export default { feedback, isFeedbackEnabled, setFeedbackEnabled, microDelay };