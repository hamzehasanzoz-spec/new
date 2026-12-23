import React from 'react';
import { CalendarDays, Check, Flame, Play } from 'lucide-react';
import { Panel, Badge } from '../../components/ui/Page';
import Button from '../../components/ui/Button';

/** DailyChallengePanel — التحدي اليومي المختلط (مرة يومياً، بلا قلوب). */
export default function DailyChallengePanel({ dailySession, dailyDone, onStartDaily, secondary = false }) {
  return (
    <Panel className="relative overflow-hidden p-5">
      <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-brand/10 blur-3xl" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-gradient-deep text-white">
            <CalendarDays size={21} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-content">التحدي اليومي</h2>
              {dailyDone ? <Badge tone="success"><Check size={12} /> لُعب اليوم</Badge> : <Badge tone="warn"><Flame size={12} /> متاح الآن</Badge>}
            </div>
            <p className="mt-1 text-sm text-content-muted">
              {dailySession
                ? `${dailySession.questions.length} أسئلة مختلطة · مرة واحدة يومياً · بدون قلوب`
                : 'يُفتح قريباً'}
            </p>
            {dailyDone && (
              <p className="mt-1 text-xs text-content-muted">
                نتيجتك اليوم <span className="nums font-semibold text-content">{dailyDone.score}%</span>
                {dailyDone.xp > 0 && <span className="text-accent"> · +{dailyDone.xp} XP</span>}
                <span className="text-content-subtle"> · عد غداً لتحدٍ جديد</span>
              </p>
            )}
          </div>
        </div>
        {!dailyDone && (
          <Button variant={secondary ? 'outline' : 'primary'} size="sm" onClick={onStartDaily} disabled={!dailySession}>
            <Play size={15} /> ابدأ التحدي
          </Button>
        )}
      </div>
    </Panel>
  );
}
