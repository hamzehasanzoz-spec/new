import React from 'react';

/**
 * SegmentedTabs — مبدّل شرائح بمؤشر خلفي هادئ.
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
}) {
  const pad = size === 'sm' ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs';

  return (
    <div
      role="tablist"
      className={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-surface-card p-1 ${className}`}
    >
      {items.map((it) => {
        const active = value === it.id;
        return (
          <button
            key={it.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(it.id)}
            className={`relative shrink-0 rounded-lg font-semibold transition-colors duration-200 ${pad} ${
              active ? 'text-brand' : 'text-content-muted hover:text-content'
            }`}
          >
            {active && (
              <span
                className="absolute inset-0 rounded-lg bg-brand/10"
              />
            )}
            <span className="relative z-10 whitespace-nowrap">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}