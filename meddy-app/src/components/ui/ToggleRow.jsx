import React from 'react';

/**
 * ToggleRow — صف مفتاح تشغيل/إيقاف واحد (يُستخدم في الإعدادات).
 * يعمل بالوضعين مع `role="switch"`، ويُعطَّل أثناء العمليات غير المتزامنة.
 */
export default function ToggleRow({
  icon: Icon, on, label, hint, onToggle, busy = false, disabled = false,
}) {
  const inert = busy || disabled;
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        {Icon && <Icon size={20} className={on ? 'shrink-0 text-brand' : 'shrink-0 text-content-muted'} />}
        <div className="min-w-0">
          <div className="text-sm font-semibold text-content">{label}</div>
          <div className="text-xs text-content-subtle">{hint}</div>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        aria-busy={busy || undefined}
        disabled={inert}
        onClick={onToggle}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-brand' : 'bg-border'} ${inert ? 'cursor-progress opacity-60' : ''}`}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'right-0.5' : 'left-0.5'}`} />
      </button>
    </div>
  );
}
