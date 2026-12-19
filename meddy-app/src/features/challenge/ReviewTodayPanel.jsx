import React from 'react';
import { RotateCcw, AlertCircle, Check, Play, BookOpen } from 'lucide-react';
import { Panel, Badge } from '../../components/ui/Page';
import Button from '../../components/ui/Button';

/**
 * ReviewTodayPanel — مراجعة اليوم: الإجراء الأساسي + شرح طابور SRS
 * (مستحق/متأخر/نضج البطاقات + توقّع 7 أيام).
 */
export default function ReviewTodayPanel({ reviewDue, reviewQueue, onStartReview, switchTab }) {
  return (
    <Panel className="relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${reviewDue > 0 ? 'bg-brand text-white' : 'border border-border bg-surface-soft text-content-subtle'}`}>
            <RotateCcw size={21} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-content">مراجعة اليوم</h2>
              {reviewDue > 0 ? (
                <Badge tone="warn"><AlertCircle size={12} /> {reviewDue} مستحق</Badge>
              ) : (
                <Badge tone="success"><Check size={12} /> لا شيء مستحق</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-content-muted">
              {reviewDue > 0
                ? 'أسئلة أخطأت فيها سابقاً · بلا قلوب · XP مرة يومياً'
                : 'عد غداً — أو راجع بنك أخطائك الآن.'}
            </p>
          </div>
        </div>
        {reviewDue > 0 ? (
          <Button variant="primary" size="sm" onClick={onStartReview}>
            <Play size={15} /> ابدأ المراجعة
          </Button>
        ) : (
          switchTab && (
            <Button variant="outline" size="sm" onClick={() => switchTab('bank')}>
              <BookOpen size={15} /> بنك الأخطاء
            </Button>
          )
        )}
      </div>

      {reviewQueue.total > 0 && (
        <div className="relative mt-4 border-t border-border/70 pt-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-content-muted">
            <span>
              مستحق الآن <span className="nums font-semibold text-content">{reviewQueue.dueNow}</span>
            </span>
            {reviewQueue.overdue > 0 && (
              <span className="text-danger-ink">
                متأخر <span className="nums font-semibold">{reviewQueue.overdue}</span>
              </span>
            )}
            <span>
              جديدة <span className="nums font-semibold text-content">{reviewQueue.maturity.fresh}</span>
            </span>
            <span>
              قيد التعلّم <span className="nums font-semibold text-content">{reviewQueue.maturity.learning}</span>
            </span>
            <span>
              راسخة <span className="nums font-semibold text-content">{reviewQueue.maturity.mature}</span>
            </span>
          </div>

          <p className="mt-2 text-[11px] leading-relaxed text-content-subtle">
            لماذا هذه الأسئلة؟ كل سؤال تخطئ فيه يعود بعد 10 دقائق ثم يوماً فـ 3 و7 و16 و35 و70 يوماً — كلما تذكّرته طال الفاصل.
            {reviewQueue.nextDue !== null && reviewQueue.dueNow === 0 && (
              <>
                {' '}القادمة بعد{' '}
                <span className="nums">
                  {Math.max(1, Math.round((reviewQueue.nextDue - Date.now()) / 3600000))} ساعة
                </span>.
              </>
            )}
          </p>

          <ol className="mt-3 flex items-end gap-1" aria-label="الأسئلة المستحقة خلال الأيام السبعة القادمة">
            {reviewQueue.days.map((day, i) => {
              const maxDue = Math.max(1, ...reviewQueue.days.map((d) => d.due));
              const branch = day.due ? Math.max(6, Math.round((day.due / maxDue) * 28)) : 2;
              const label = i === 0 ? 'اليوم' : i === 1 ? 'غداً' : `بعد ${i} أيام`;
              return (
                <li key={day.key} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                  <span
                    aria-hidden="true"
                    className={`w-full max-w-[18px] rounded-sm ${day.due ? 'bg-brand' : 'bg-surface-soft'}`}
                    style={{ height: `${branch}px` }}
                  />
                  <span className="w-full truncate text-center text-[9px] text-content-subtle" aria-hidden="true">
                    {i === 0 ? 'اليوم' : i === 1 ? 'غداً' : `+${i}`}
                  </span>
                  <span className="sr-only">{label}: {day.due} سؤال</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </Panel>
  );
}
