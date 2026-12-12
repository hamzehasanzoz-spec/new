// useDialogA11y — إتاحة حوارات النظام (تأكيد، درج، نافذة) بلا مكتبات.
//
// عند الفتح: ينقل التركيز إلى أول عنصر داخل الحوار (أو الحوار نفسه).
// يبقى التبويب محصوراً داخله، ويُغلق بـ Escape، ويُعاد التركيز إلى العنصر
// الذي كان نشطاً قبل الفتح — وهو ما يتوقعه مستخدمو لوحة المفاتيح وقارئات الشاشة.
import { useEffect, useRef } from 'react';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function visible(el) {
  return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
}

// حوارات مفتوحة فوق بعضها (مثل تأكيد داخل نافذة): يتصرف الأعلى فقط.
const dialogStack = [];

export default function useDialogA11y(open, onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const node = ref.current;
    if (!node) return undefined;

    const token = {};
    dialogStack.push(token);
    const isTop = () => dialogStack[dialogStack.length - 1] === token;

    const previouslyFocused = document.activeElement;
    const items = () => Array.from(node.querySelectorAll(FOCUSABLE)).filter(visible);

    const first = items()[0];
    if (first) first.focus();
    else {
      node.setAttribute('tabindex', '-1');
      node.focus();
    }

    const onKeyDown = (event) => {
      if (!isTop()) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (event.key !== 'Tab') return;
      const list = items();
      if (!list.length) {
        event.preventDefault();
        return;
      }
      const firstEl = list[0];
      const lastEl = list[list.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === firstEl || !node.contains(active))) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && (active === lastEl || !node.contains(active))) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      const index = dialogStack.indexOf(token);
      if (index >= 0) dialogStack.splice(index, 1);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        try { previouslyFocused.focus(); } catch {}
      }
    };
  }, [open]);

  return ref;
}
