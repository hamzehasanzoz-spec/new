import React, { useEffect } from 'react';
import { Check, LogOut, X } from 'lucide-react';
import { t } from '../../lib/i18n';
import useDialogA11y from '../../hooks/useDialogA11y';

/**
 * MoreSheet — درج «المزيد» على الجوال: كل أدوات الدراسة خارج التبويبات الأربعة،
 * مع تسجيل الخروج. حوار حقيقي بفخ تركيز وإغلاق بـEscape عبر useDialogA11y.
 */
export default function MoreSheet({
  open,
  tabs,
  activeTab,
  onClose,
  onSelect,
  onSignOut,
}) {
  const panelRef = useDialogA11y(open, onClose);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-end justify-center bg-black/50 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        id="more-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="more-sheet-title"
        className="relative max-h-[80vh] w-full overflow-y-auto rounded-t-3xl border-t border-border bg-surface-card p-4 shadow-2xl"
        style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between">
          <h2 id="more-sheet-title" className="text-base font-bold text-content">{t('nav.more')}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-content-muted transition-colors hover:bg-surface-soft hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelect(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                  active
                    ? 'border-brand/20 bg-brand/10 text-brand'
                    : 'border-transparent text-content-muted hover:bg-surface-soft hover:text-content'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                    active ? 'border-brand/20 bg-brand/10 text-brand' : 'border-border/60 bg-surface-soft text-content-muted'
                  }`}
                >
                  <Icon size={18} />
                </span>
                <span className="flex-1 text-sm font-semibold">{t('nav.' + tab.id)}</span>
                {active && <Check size={16} className="shrink-0 text-brand" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="mt-3 flex min-h-[48px] w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2 text-right text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-danger/20 bg-danger/10">
              <LogOut size={18} />
            </span>
            <span className="text-sm font-semibold">تسجيل الخروج</span>
          </button>
        )}
      </div>
    </div>
  );
}
