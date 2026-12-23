import React from 'react';
import { Check, Pencil, RotateCcw, Trophy } from 'lucide-react';
import { Panel } from './ui/Page';
import ProgressRing from './ui/ProgressRing';

/* ── نبض اليوم: هدف XP + مراجعة + تحدي —— ثلاث خلايا مضغوطة ─────────────────── */
export default function DashboardPulse({
  daily, reviewDue, reviewDoneToday, dailyDone, dailySession, goalOpen,
  onToggleGoal, onChooseGoal, onReview, onOpenChallenge,
}) {
  return (
    <Panel className="space-y-2.5 p-2.5">
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onToggleGoal}
          aria-expanded={goalOpen}
          className="flex min-w-0 flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-surface-soft/60 p-2.5 text-center transition-colors hover:border-brand/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 sm:flex-row sm:gap-3 sm:p-3 sm:text-right"
        >
          <ProgressRing value={daily.pct} size={40} stroke={5} label={`هدف اليوم ${daily.pct}%`}>
            <span className="nums text-[10px] font-bold text-content">{daily.pct}%</span>
          </ProgressRing>
          <span className="min-w-0 sm:flex-1">
            <span className="flex items-center justify-center gap-1 text-[11px] font-semibold text-content-muted sm:justify-start">
              هدف اليوم
              {daily.done
                ? <Check size={11} className="text-accent-ink" aria-hidden="true" />
                : <Pencil size={10} className="text-content-subtle" aria-hidden="true" />}
            </span>
            <span className="mt-0.5 block nums text-xs font-bold text-content sm:text-sm">
              {daily.xp} / {daily.goal} XP
            </span>
          </span>
        </button>

        <button
          type="button"
          disabled={reviewDue === 0}
          onClick={onReview}
          className="flex min-w-0 flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-surface-soft/60 p-2.5 text-center transition-colors hover:border-brand/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:cursor-default disabled:opacity-75 disabled:hover:border-border/60 sm:flex-row sm:gap-3 sm:p-3 sm:text-right"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <RotateCcw size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0 sm:flex-1">
            <span className="block text-[11px] font-semibold text-content-muted">مراجعة اليوم</span>
            <span className="mt-0.5 block text-xs font-bold text-content sm:text-sm">
              {reviewDue > 0 ? `${reviewDue} مستحقة` : (reviewDoneToday ? 'تمت اليوم' : 'لا مستحق')}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenChallenge}
          className="flex min-w-0 flex-col items-center gap-1.5 rounded-lg border border-border/60 bg-surface-soft/60 p-2.5 text-center transition-colors hover:border-brand/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 sm:flex-row sm:gap-3 sm:p-3 sm:text-right"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warn/10 text-warn">
            <Trophy size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0 sm:flex-1">
            <span className="block text-[11px] font-semibold text-content-muted">التحدي اليومي</span>
            <span className="mt-0.5 block text-xs font-bold text-content sm:text-sm">
              {dailyDone ? `أُنجز · ${dailyDone.score}%` : (dailySession ? '10 أسئلة' : 'قريباً')}
            </span>
          </span>
        </button>
      </div>

      {goalOpen && (
        <div className="flex flex-wrap items-center justify-center gap-1.5 px-1 pb-0.5 sm:justify-start">
          <span className="text-[11px] text-content-subtle">هدف يومي:</span>
          {[20, 30, 50, 100].map((xp) => (
            <button
              key={xp}
              type="button"
              aria-pressed={daily.goal === xp}
              onClick={() => onChooseGoal(xp)}
              className={`nums rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                daily.goal === xp
                  ? 'border-brand/30 bg-brand/10 text-brand-ink'
                  : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
              }`}
            >
              {xp}
            </button>
          ))}
        </div>
      )}
    </Panel>
  );
}
