import React from 'react';
import ProgressRing from '../../components/ui/ProgressRing';
import { Panel, Badge } from '../../components/ui/Page';

/** بطاقة جاهزية الامتحان في أعلى شاشة الإعداد. */
export default function ExamReadiness({ readiness }) {
  return (
    <Panel className="p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ProgressRing value={readiness.score} size={64} stroke={7} label={`جاهزية الامتحان ${readiness.score}%`}>
            <span className="nums text-sm font-bold text-content">{readiness.score}%</span>
          </ProgressRing>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-content">جاهزيتك للامتحان</h2>
              <Badge tone={readiness.tone}>{readiness.label}</Badge>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-content-muted">
              {readiness.hasData
                ? readiness.reasons.join(' · ')
                : 'أكمل جلسة تدريب أو محاكاة واحدة لتُحسب جاهزيتك.'}
            </p>
          </div>
        </div>
        {readiness.hasData && (
          <div className="grid shrink-0 grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-border bg-surface-soft/60 px-2.5 py-2">
              <div className="nums text-sm font-bold text-content">
                {readiness.accuracy !== null ? `${readiness.accuracy}%` : '—'}
              </div>
              <div className="mt-0.5 text-[10px] leading-tight text-content-subtle">دقة 30 يوماً</div>
            </div>
            <div className="rounded-lg border border-border bg-surface-soft/60 px-2.5 py-2">
              <div className="nums text-sm font-bold text-content">
                {readiness.examScore !== null ? `${readiness.examScore}%` : '—'}
              </div>
              <div className="mt-0.5 text-[10px] leading-tight text-content-subtle">متوسط المحاكاة</div>
            </div>
            <div className="rounded-lg border border-border bg-surface-soft/60 px-2.5 py-2">
              <div className="nums text-sm font-bold text-content">
                {readiness.reviewHealth !== null ? `${readiness.reviewHealth}%` : '—'}
              </div>
              <div className="mt-0.5 text-[10px] leading-tight text-content-subtle">صحة المراجعة</div>
            </div>
          </div>
        )}
      </div>
    </Panel>
  );
}
