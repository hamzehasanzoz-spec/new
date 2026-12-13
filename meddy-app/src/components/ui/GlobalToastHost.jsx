import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Toast from './Toast';
import useDialogA11y from '../../hooks/useDialogA11y';

/**
 * GlobalToastHost - يستمع لأحداث app-toast و app-confirm ويعرضها
 * يُركّب مرة واحدة في App
 */
export default function GlobalToastHost() {
  const [toasts, setToasts] = useState([]);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    const onToast = (e) => {
      const { type, message, duration } = e.detail || {};
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, type, message, duration }]);
    };
    const onConfirm = (e) => {
      setConfirm(e.detail || {});
    };
    window.addEventListener('app-toast', onToast);
    window.addEventListener('app-confirm', onConfirm);
    return () => {
      window.removeEventListener('app-toast', onToast);
      window.removeEventListener('app-confirm', onConfirm);
    };
  }, []);

  const removeToast = (id) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const resolveConfirm = (val) => {
    window.dispatchEvent(new CustomEvent('app-confirm-result', { detail: val }));
    setConfirm(null);
  };

  const confirmRef = useDialogA11y(!!confirm, () => resolveConfirm(false));

  return (
    <>
      <div
        className="fixed top-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col gap-3 pointer-events-none"
        style={{ top: 'calc(1.5rem + env(safe-area-inset-top, 0px))' }}
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="pointer-events-auto"
            >
              <Toast type={t.type} message={t.message} duration={t.duration} onClose={() => removeToast(t.id)} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[1001] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => resolveConfirm(false)}
          >
            <motion.div
              ref={confirmRef}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="meddy-confirm-message"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface-card border border-border rounded-2xl p-6 max-w-sm w-full shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <p id="meddy-confirm-message" className="text-content text-sm leading-relaxed mb-6 whitespace-pre-wrap">{confirm.message}</p>
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => resolveConfirm(false)}
                  className="px-5 py-2.5 rounded-xl border border-border text-content-muted hover:bg-surface text-sm font-semibold transition-all"
                >
                  إلغاء
                </button>
                <button
                  onClick={() => resolveConfirm(true)}
                  className="px-5 py-2.5 rounded-xl bg-danger text-white hover:bg-danger-hover text-sm font-semibold transition-all"
                >
                  تأكيد
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}