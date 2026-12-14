import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { UPDATE_EVENT } from '../lib/swUpdate';

/**
 * UpdateBanner — يظهر فقط حين تجهز نسخة جديدة من التطبيق فوق نسخة عاملة.
 * الطالب يقرر وقت إعادة التحميل، فلا تُقطع جلسة حل أسئلة من خلفه.
 */
export default function UpdateBanner() {
  const [applyUpdate, setApplyUpdate] = useState(null);

  useEffect(() => {
    const onReady = (event) => {
      const apply = event?.detail?.applyUpdate;
      if (typeof apply === 'function') setApplyUpdate(() => apply);
    };
    window.addEventListener(UPDATE_EVENT, onReady);
    return () => window.removeEventListener(UPDATE_EVENT, onReady);
  }, []);

  if (!applyUpdate) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 z-[950] flex justify-center px-4"
      style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 84px)' }}
    >
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-surface-card px-4 py-3 shadow-elevated">
        <RefreshCw size={18} className="text-brand" aria-hidden="true" />
        <p className="text-sm text-content">إصدار جديد جاهز.</p>
        <button
          type="button"
          onClick={applyUpdate}
          className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-brand-hover"
        >
          تحديث
        </button>
        <button
          type="button"
          onClick={() => setApplyUpdate(null)}
          aria-label="تأجيل التحديث"
          className="rounded-lg px-2 py-1 text-lg leading-none text-content-muted hover:text-content"
        >
          ×
        </button>
      </div>
    </div>
  );
}
