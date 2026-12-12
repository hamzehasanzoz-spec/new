import React from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import { Panel } from './ui/Page';

/**
 * DailyPlan — ثلاث مهام فقط لليوم: تابع، راجع، ثبّت.
 *
 * الهدف: تحويل «هدف XP» إلى أفعال واضحة، مع علامات إنجاز تلقائية
 * تُحسب من التقدّم الفعلي (لا يعلّمها الطالب بنفسه).
 */
function Task({ icon: Icon, label, hint, done, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled && !done}
      className={`flex w-full items-center gap-3 border-b border-border px-4 py-3 text-right transition-colors last:border-0 ${
        done ? 'opacity-70' : 'hover:bg-surface-soft/60'
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
          done ? 'bg-accent text-white' : 'border border-border bg-surface-soft text-brand'
        }`}
        aria-hidden="true"
      >
        {done ? <Check size={16} /> : <Icon size={16} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-semibold ${done ? 'text-content-muted line-through' : 'text-content'}`}>
          {label}
        </span>
        <span className="block text-[11px] text-content-subtle">{hint}</span>
      </span>
      {!done && (
        <ChevronLeft size={16} className="shrink-0 text-content-subtle" aria-hidden="true" />
      )}
    </button>
  );
}

export default function DailyPlan({ tasks }) {
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-sm font-bold text-content">خطة اليوم</h2>
        <span className="nums text-[11px] text-content-subtle">
          {tasks.filter((t) => t.done).length}/{tasks.length} مكتملة
        </span>
      </div>
      <div>
        {tasks.map((task) => (
          <Task key={task.id} {...task} />
        ))}
      </div>
    </Panel>
  );
}
