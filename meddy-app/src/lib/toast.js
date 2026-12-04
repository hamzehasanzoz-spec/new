/**
 * toast - نظام إشعارات عام يمكن استدعاؤه من أي مكان بدون prop drilling
 * يستخدم CustomEvents + GlobalToastHost mounted في App
 */
function emit(type, message, duration = 4000) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('app-toast', { detail: { type, message, duration } }));
}

export const toast = {
  success: (msg, duration) => emit('success', msg, duration),
  error: (msg, duration) => emit('error', msg, duration),
  warning: (msg, duration) => emit('warning', msg, duration),
  info: (msg, duration) => emit('info', msg, duration),
};

/**
 * confirmDialog - نافذة تأكيد بديلة عن confirm() المتزامن
 * تُرجع Promise<boolean>
 */
export function confirmDialog(message) {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    const handler = (e) => {
      window.removeEventListener('app-confirm-result', handler);
      resolve(e.detail);
    };
    window.addEventListener('app-confirm-result', handler);
    window.dispatchEvent(new CustomEvent('app-confirm', { detail: { message } }));
  });
}