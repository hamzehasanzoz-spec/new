import React from 'react';
import { Layers } from 'lucide-react';
import { subjectProgress } from './sessions';

/**
 * UnitSwitcher — شريط وحدات مضغوط أعلى المسار.
 *
 * بدل شاشة اختيار مستقلة (L0)، يظهر المسار فوراً للوحدة الحالية،
 * ويمكن للطالب تبديل الوحدة من هنا بنقرة واحدة.
 */
function unitPct(unit, completed) {
  let total = 0;
  let passed = 0;
  (unit.subjects || []).forEach((s) => {
    const st = subjectProgress(s, completed);
    total += st.total;
    passed += st.passed;
  });
  return total ? Math.round((passed / total) * 100) : 0;
}

export default function UnitSwitcher({ units = [], activeId, completed = {}, onSelect }) {
  if (units.length <= 1) return null;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-content-subtle">
        <Layers size={13} /> الوحدات
      </div>
      <div
        role="group"
        aria-label="اختيار الوحدة"
        className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {units.map((u) => {
          const active = u.id === activeId;
          const hasSubjects = (u.subjects || []).length > 0;
          const pct = unitPct(u, completed);
          return (
            <button
              key={u.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect?.(u)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                active
                  ? 'border-brand/40 bg-brand/10 text-brand-ink'
                  : 'border-border bg-surface-card text-content-muted hover:border-brand/30 hover:text-content'
              }`}
            >
              <span className="block text-xs font-bold">{u.title}</span>
              <span className="nums mt-0.5 block text-[10px] opacity-80">
                {hasSubjects ? `${pct}%` : 'قريباً'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
