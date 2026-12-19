import React from 'react';
import { History } from 'lucide-react';
import Disclosure from '../../components/ui/Disclosure';
import { formatClock } from '../../lib/formatClock';
import { formatExamDate } from './examUtils';

/** سجل المحاكاة المحلي وتقرير المواد والزمن تحته. */
export default function ExamHistory({ history, summary, subjectReport }) {
  return (
    <Disclosure
      icon={History}
      title="سجل المحاكاة"
      description={summary.count
        ? `${summary.count} محاكاة · متوسط ${summary.average}% · أفضل ${summary.best?.percentage}%`
        : 'لم تخض محاكاة بعد — نتيجتك الأولى ستظهر هنا'}
    >
      {history.length === 0 ? (
        <p className="text-sm text-content-muted">
          ابدأ محاكاة قصيرة أعلاه، وسنحفظ نتيجتك ووقتك هنا لمتابعة تحسّنك.
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
              <div className="nums text-lg font-bold text-content">{summary.count}</div>
              <div className="text-[10px] text-content-subtle">محاكاة</div>
            </div>
            <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
              <div className="nums text-lg font-bold text-brand-ink">{summary.average}%</div>
              <div className="text-[10px] text-content-subtle">متوسط النتيجة</div>
            </div>
            <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
              <div className="nums text-lg font-bold text-success-ink">{summary.best?.percentage}%</div>
              <div className="text-[10px] text-content-subtle">أفضل نتيجة</div>
            </div>
            <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
              <div className="nums text-lg font-bold text-content">{formatClock(summary.last?.timeUsed || 0)}</div>
              <div className="text-[10px] text-content-subtle">زمن آخر محاكاة</div>
            </div>
          </div>

          <ol className="divide-y divide-border/60" aria-label="آخر المحاكاة">
            {history.slice(-4).reverse().map((ex, idx) => (
              <li key={`${ex.at}-${idx}`} className="flex items-center justify-between gap-3 py-2 text-xs">
                <span className="min-w-0 truncate text-content">
                  {ex.subject || 'عام'}
                  <span className="text-content-subtle"> · {formatExamDate(ex.at)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-3">
                  <span className="nums text-content-subtle">{formatClock(ex.timeUsed)}</span>
                  <span className={`nums w-11 text-left font-bold ${
                    ex.percentage >= 80 ? 'text-success-ink' : ex.percentage >= 60 ? 'text-warn-ink' : 'text-danger-ink'
                  }`}>
                    {ex.percentage}%
                  </span>
                </span>
              </li>
            ))}
          </ol>

          {subjectReport.length > 0 && (
            <div>
              <h2 className="mb-2 text-xs font-bold text-content">تقرير المواد والزمن</h2>
              <ul className="space-y-1.5">
                {subjectReport.map((row) => (
                  <li
                    key={row.subject}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface-soft/50 px-3 py-2 text-xs"
                  >
                    <span className="min-w-0 truncate text-content">{row.subject}</span>
                    <span className="nums shrink-0 text-content-muted">
                      {row.count} محاولة · {row.minutes} د ·{' '}
                      <span className="font-bold text-content">{row.average}%</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Disclosure>
  );
}
