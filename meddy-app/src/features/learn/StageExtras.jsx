import React from 'react';
import { Trophy, Zap, Play } from 'lucide-react';
import Button from '../../components/ui/Button';
import Disclosure from '../../components/ui/Disclosure';
import { Badge } from '../../components/ui/Page';

/** تدريب إضافي: تدريب حر، تحدي المادة، والأنشطة السريعة والمطابقة خلف قسم واحد. */
export default function StageExtras({
  st, chal, best, canChallenge, rapid, match,
  onStartFree, onStartSession, onStartActivity, subject,
}) {
  return (
    <Disclosure
      icon={Zap}
      title="تدرّب أكثر"
      description="تدريب حر، تحدي المادة، وأنشطة سريعة"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
          <div>
            <div className="text-sm font-bold text-content">تدريب حر</div>
            <div className="text-[11px] text-content-muted">بدون قلوب وبدون XP</div>
          </div>
          <Button variant="outline" size="sm" onClick={() => onStartFree(subject)}>
            ابدأ
          </Button>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-bold text-content">
              <Trophy size={14} className="text-warn" /> تحدي المادة
            </div>
            <div className="text-[11px] text-content-muted">
              {chal ? `${chal.questions.length} سؤال · النجاح 80%` : 'يُفتح قريباً'}
              {best && <span className="text-accent"> · {best.score}%</span>}
            </div>
          </div>
          {canChallenge ? (
            <Button variant="primary" size="sm" onClick={() => onStartSession(subject, chal, 'challenge')}>
              <Play size={12} /> ابدأ
            </Button>
          ) : (
            <Badge>{st.allPassed ? 'يكتمل قريباً' : 'أكمل الجلسات أولاً'}</Badge>
          )}
        </div>

        {rapid && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
            <div>
              <div className="text-sm font-bold text-content">{rapid.title}</div>
              <div className="text-[11px] text-content-muted">
                {rapid.questions.length} سؤال · {rapid.secondsPerQuestion} ثانية/سؤال
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => onStartActivity(subject, 'rapid')}>
              ابدأ
            </Button>
          </div>
        )}

        {match && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
            <div>
              <div className="text-sm font-bold text-content">{match.title}</div>
              <div className="text-[11px] text-content-muted">{match.pairs.length} أزواج</div>
            </div>
            <Button variant="outline" size="sm" onClick={() => onStartActivity(subject, 'match')}>
              ابدأ
            </Button>
          </div>
        )}
      </div>
    </Disclosure>
  );
}
