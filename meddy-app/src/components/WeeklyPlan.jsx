import React from 'react';
import { CalendarRange } from 'lucide-react';
import { Panel } from './ui/Page';
import { getWeeklyPlan } from '../features/learn/progress';

/**
 * WeeklyPlan — هدف أسبوعي هادئ: 4 جلسات تكفي.
 *
 * الرقم يُحسب من وقت إكمال الجلسات الفعلي، لا من عدّاد يدوي،
 * فلا يحتاج الطالب إلى تعليم أي شيء.
 */
export default function WeeklyPlan() {
  const plan = getWeeklyPlan();
  const done = plan.done >= plan.target;

  return (
    <Panel className="p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand">
          <CalendarRange size={13} /> هذا الأسبوع
        </div>
        <span className="nums text-[11px] font-semibold text-content-subtle">
          {plan.done} / {plan.target}
        </span>
      </div>

      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-surface-soft"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={plan.target}
        aria-valuenow={Math.min(plan.done, plan.target)}
        aria-label="جلسات هذا الأسبوع"
        data-progress-track
      >
        <div
          className={`h-full rounded-full transition-all duration-500 ${done ? 'bg-accent' : 'bg-brand'}`}
          style={{ width: `${plan.pct}%` }}
          data-progress-fill
        />
      </div>

      <p className="mt-2 text-xs text-content-muted">
        {done
          ? 'أتممت هدف الأسبوع — أحسنت.'
          : plan.left === 1
            ? 'جلسة واحدة تُكمل أسبوعك.'
            : `${plan.left} جلسات تُكمل أسبوعك.`}
      </p>
    </Panel>
  );
}
