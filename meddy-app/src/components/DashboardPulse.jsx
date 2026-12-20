import React from 'react';
import { Target, Check, Pencil, RotateCcw, Trophy } from 'lucide-react';
import { Panel } from './ui/Page';
import ProgressRing from './ui/ProgressRing';

/* ── نبض اليوم: هدف XP + مراجعة + تحدي —— شريط واحد مضغوط ──────────────────── */
export default function DashboardPulse({
  daily, reviewDue, reviewDoneToday, dailyDone, dailySession, goalOpen,
  onToggleGoal, onChooseGoal, onReview, onOpenChallenge,
}) {
  return (
    <Panel className="space-y-3 p-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <button
          type="button"
          onClick={onToggleGoal}
          aria-expanded={goalOpen}
          className="flex items-center gap-3 rounded-lg border border-border/60 bg-surface-soft/60 p-3 text-right transition-colors hover:border-brand/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          <ProgressRing value={daily.pct} size={48} stroke={6} label={`هدف اليوم ${daily.pct}%`}>
            <span className="nums text-[11px] font-bold text-content">{daily.pct}%</span>
          </ProgressRing>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-[11px] font-semibold text-content-muted">
              <Target size={12} className="text-brand" aria-hidden="true" /> هدف اليوم
              {daily.done && <Check size={12} className="text-accent-ink" aria-hidden="true" />}
            </span>
            <span className="mt-0.5 flex items-baseline gap-1">
              <span className="nums text-base font-bold text-content">{daily.xp}</span>
              <span className="text-[11px] text-content-muted">/ {daily.goal} XP</span>
            </span>
          </span>
          <Pencil size={12} className="shrink-0 text-content-subtle" aria-hidden="true" />
        </button>

        <button
          type="button"
          disabled={reviewDue === 0}
          onClick={onReview}
          className="flex items-center gap-3 rounded-lg border border-border/60 bg-surface-soft/60 p-3 text-right transition-colors hover:border-brand/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 disabled:cursor-default disabled:opacity-75 disabled:hover:border-border/60"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <RotateCcw size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-content-muted">مراجعة اليوم</span>
            <span className="mt-0.5 block text-sm font-bold text-content">
              {reviewDue > 0 ? `${reviewDue} سؤالاً مستحقاً` : (reviewDoneToday ? 'تمت مراجعة اليوم' : 'لا مستحق الآن')}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenChallenge}
          className="flex items-center gap-3 rounded-lg border border-border/60 bg-surface-soft/60 p-3 text-right transition-colors hover:border-brand/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warn/10 text-warn">
            <Trophy size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-content-muted">التحدي اليومي</span>
            <span className="mt-0.5 block text-sm font-bold text-content">
              {dailyDone ? `أُنجز اليوم · ${dailyDone.score}%` : (dailySession ? 'متاح الآن · 10 أسئلة' : 'يُفتح قريباً')}
            </span>
          </span>
        </button>
      </div>

      {goalOpen && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 pb-1">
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
