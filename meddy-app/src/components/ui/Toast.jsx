import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';

/**
 * Toast - نظام إشعارات منبثقة يظهر في أعلى الشاشة
 * يدعم أنواع: success, error, warning, info
 */

const TOAST_TYPES = {
  success: { bg: 'bg-success/90', border: 'border-success/30', text: 'text-white', Icon: CheckCircle2 },
  error: { bg: 'bg-danger/90', border: 'border-danger/30', text: 'text-white', Icon: XCircle },
  warning: { bg: 'bg-warn/90', border: 'border-warn/30', text: 'text-white', Icon: AlertTriangle },
  info: { bg: 'bg-brand/90', border: 'border-brand/30', text: 'text-white', Icon: Info },
};

export default function Toast({ type = 'info', message, duration = 4000, onClose }) {
  const [visible, setVisible] = useState(true);
  const timerRef = useRef(null);

  const style = TOAST_TYPES[type] || TOAST_TYPES.info;

  useEffect(() => {
    timerRef.current = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onClose?.(), 300);
    }, duration);
    return () => clearTimeout(timerRef.current);
  }, [duration, onClose, type]);

  if (!visible) return null;

  return (
    <motion.div
      initial={{ x: '100%', opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: '100%', opacity: 0 }}
      transition={{ duration: 0.3 }}
      className={`fixed top-6 left-1/2 -translate-x-1/2 z-[1000] w-[calc(100vw-2rem)] max-w-md ${style.bg} ${style.border} ${style.text} px-4 py-3 sm:px-5 sm:py-4 rounded-2xl shadow-xl border transition-all duration-300 flex items-start gap-3`}
      role="alert"
      aria-live="polite"
      aria-atomic="true"
    >
      <span className="text-lg shrink-0 mt-0.5" aria-hidden="true"><style.Icon size={20} /></span>
      <div className="flex-1">
        <p className="text-sm font-medium leading-relaxed">{message}</p>
      </div>
      <button
        onClick={() => {
          setVisible(false);
          setTimeout(() => onClose?.(), 300);
        }}
        className="text-white/70 hover:text-white transition-colors shrink-0 p-2 rounded-md hover:bg-white/10"
        aria-label="إغلاق الإشعار"
      >
        <X size={16} />
      </button>
    </motion.div>
  );
}

/**
 * ToastContainer - حاوية الإشعارات التي تظهر في أعلى الشاشة
 * يتم استخدامها مرة واحدة في App.jsx
 */
export function ToastContainer({ toasts = [], onRemove }) {
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col gap-3 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="pointer-events-auto"
          >
            <Toast
              type={toast.type}
              message={toast.message}
              duration={toast.duration}
              onClose={() => onRemove(toast.id)}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}