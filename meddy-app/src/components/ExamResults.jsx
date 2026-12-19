import React, { useState } from 'react';
import { AlertCircle, RotateCcw, TrendingUp, Share2 } from 'lucide-react';
import { Page, Panel } from './ui/Page';
import Button from './ui/Button';
import Disclosure from './ui/Disclosure';
import ShareCard from './ui/ShareCard';
import ReminderPrompt from './ReminderPrompt';
import { formatClock } from '../lib/formatClock';

/**
 * ExamResults — شاشة نتيجة المحاكاة: الدرجة والتقدير، أخطاء قابلة للمراجعة،
 * إعادة المحاولة على الأخطاء فقط، وبطاقة مشاركة هادئة.
 */
export default function ExamResults({ result, subject = '', onRetryWrong, onReset, onDashboard, userId }) {
  const [shareOpen, setShareOpen] = useState(false);

  const percentage = result.percentage;
  const performance = percentage >= 80 ? 'ممتاز' : percentage >= 60 ? 'جيد' : 'يحتاج مراجعة';
  const performanceColor = percentage >= 80
    ? 'text-accent bg-accent/10'
    : percentage >= 60 ? 'text-warn bg-warn/10' : 'text-danger bg-danger/10';

  return (
    <Page width="narrow">
      <Panel className="p-6 sm:p-8 text-center">
        <div className="flex flex-col items-center justify-center">
          <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 ${performanceColor}`}>
            <TrendingUp size={32} />
          </div>

          <h1 className="text-2xl font-bold text-content mb-2">انتهى الامتحان!</h1>
          <div className="text-6xl font-black text-brand mb-2 tabular-nums">{percentage}%</div>
          <p className="text-lg text-content-muted mb-8">
            {percentage >= 80 ? 'أداء متميز! لقد أتقنت هذه المادة'
              : percentage >= 60 ? 'أداء جيد، يمكنك تحسينه أكثر' : 'يحتاج إلى مراجعة إضافية للمادة'}
          </p>

          <div className="grid grid-cols-2 gap-4 mb-8 text-left">
            <div className="p-4 rounded-xl bg-surface-soft border border-border">
              <div className="text-xs text-content-muted uppercase">الصحيح</div>
              <div className="text-2xl font-bold text-accent">{result.score}</div>
            </div>
            <div className="p-4 rounded-xl bg-surface-soft border border-border">
              <div className="text-xs text-content-muted uppercase">الخطأ</div>
              <div className="text-2xl font-bold text-danger">{result.total - result.score}</div>
            </div>
            <div className="p-4 rounded-xl bg-surface-soft border border-border">
              <div className="text-xs text-content-muted uppercase">الوقت المستغرق</div>
              <div className="text-2xl font-bold text-content">{formatClock(result.timeUsed)}</div>
            </div>
            <div className="p-4 rounded-xl bg-surface-soft border border-border">
              <div className="text-xs text-content-muted uppercase">الأداء</div>
              <div className="text-2xl font-bold">{performance}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 justify-center">
            {result.wrong?.length > 0 && (
              <Button variant="primary" onClick={onRetryWrong} className="px-8">
                <RotateCcw size={16} /> أعد المحاولة على الأخطاء ({result.wrong.length})
              </Button>
            )}
            <Button
              variant={result.wrong?.length > 0 ? 'outline' : 'primary'}
              onClick={onReset}
              className="px-8"
            >
              امتحان جديد
            </Button>
            <Button variant="outline" onClick={onDashboard} className="px-8">
              العودة للوحة
            </Button>
            <Button variant="ghost" onClick={() => setShareOpen(true)} className="px-8">
              <Share2 size={16} /> شارك نتيجتك
            </Button>
          </div>
        </div>
      </Panel>

      <ShareCard
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="نتيجة المحاكاة"
        subtitle={subject || 'امتحان شامل'}
        stats={[
          { label: 'النتيجة', value: `${percentage}%` },
          { label: 'صحيحة', value: `${result.score}/${result.total}` },
          { label: 'الوقت', value: formatClock(result.timeUsed) },
          { label: 'الأداء', value: performance },
        ]}
      />

      {percentage >= 60 && <ReminderPrompt userId={userId} />}

      {result.wrong?.length > 0 && (
        <Disclosure
          icon={AlertCircle}
          title={`راجع أخطاءك (${result.wrong.length})`}
          description="الإجابة الصحيحة والشرح لكل سؤال أخطأت فيه"
        >
          <ol className="space-y-4 text-right">
            {result.wrong.map((w, idx) => (
              <li key={idx} className="rounded-xl border border-border bg-surface-soft/50 p-3">
                <p className="text-sm font-semibold leading-relaxed text-content">
                  {idx + 1}. {w.question}
                </p>
                <div className="mt-2 flex flex-col gap-1 text-xs">
                  <p className="text-danger-ink">
                    إجابتك:{' '}
                    {w.userAnswerIndex >= 0
                      ? (w.options?.[w.userAnswerIndex] ?? '—')
                      : 'لم تُجب'}
                  </p>
                  <p className="text-success-ink">
                    الصحيح: {w.options?.[w.correctIndex] ?? '—'}
                  </p>
                </div>
                {w.explanation && (
                  <p className="mt-2 rounded-lg bg-surface-card p-2 text-xs leading-relaxed text-content-muted">
                    {w.explanation}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </Disclosure>
      )}
    </Page>
  );
}
