import React, { useRef } from 'react';

/**
 * SegmentedTabs — مبدّل شرائح بمؤشر خلفي هادئ.
 *
 * لوحة تبويبات حقيقية: التبويب النشط فقط داخل ترتيب Tab (roving tabIndex)،
 * والأسهم تتنقل بين التبويبات (معكوسة في RTL) وHome/End يقفزان للطرفين.
 *
 * الاستخدام:
 *   <SegmentedTabs
 *     items={[{ id:'years', label:'السنوات' }, ...]}
 *     value={trackId}
 *     onChange={setTrackId}
 *   />
 */
export default function SegmentedTabs({
  items,
  value,
  onChange,
  size = 'md',
  className = '',
  idBase = 'seg',
  ariaLabel,
}) {
  const pad = size === 'sm' ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs';
  const tabRefs = useRef([]);
  const count = items.length;

  const selectAt = (index) => {
    if (!count) return;
    const next = ((index % count) + count) % count;
    onChange(items[next].id);
    const el = tabRefs.current[next];
    if (el) el.focus();
  };

  const onKeyDown = (event) => {
    const current = Math.max(0, items.findIndex((it) => it.id === value));
    const host = event.currentTarget.closest('[dir]');
    const dir = (host && host.getAttribute('dir')) || (typeof document !== 'undefined' && document.documentElement.dir) || 'rtl';
    const rtl = dir === 'rtl';

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectAt(current + (rtl ? -1 : 1));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectAt(current + (rtl ? 1 : -1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectAt(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectAt(count - 1);
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={onKeyDown}
      className={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface-card p-1 ${className}`}
    >
      {items.map((it, i) => {
        const active = value === it.id;
        return (
          <button
            key={it.id}
            ref={(el) => { tabRefs.current[i] = el; }}
            id={`${idBase}-tab-${it.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={it.panelId || undefined}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(it.id)}
            className={`relative shrink-0 rounded-lg font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${pad} ${
              active ? 'text-brand' : 'text-content-muted hover:text-content'
            }`}
          >
            {active && (
              <span aria-hidden="true" className="absolute inset-0 rounded-lg bg-brand/10" />
            )}
            <span className="relative z-10 whitespace-nowrap">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
