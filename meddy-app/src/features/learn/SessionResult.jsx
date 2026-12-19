import React, { useState } from 'react';
import { m } from 'framer-motion';
import {
  ArrowLeft, CheckCircle2, XCircle, RotateCcw, Sparkles, BookmarkPlus,
  PartyPopper, ChevronDown, Share2,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Celebration from '../../components/ui/Celebration';
import ShareCard from '../../components/ui/ShareCard';
import ReminderPrompt from '../../components/ReminderPrompt';
import { answerLabel, correctLabel } from './sessionCopy';

/**
 * SessionResult — شاشة نتيجة الجلسة (نجاح/رسوب) مع تفاصيل الأخطاء وبطاقة المشاركة.
 *
 * مفصولة عن SessionPlayer لتقليل حجم الملف وبقاء منطق الأسئلة معزولاً.
 * حالة الاختيار للحفظ في بنك الأخطاء تبدأ بكل الأخطاء محددة، وتُعاد مع كل جلسة.
 */
export default function SessionResult({
  result,
  title,
  note,
  passed,
  celebrate,
  subjectLabel = '',
  mode = 'normal',
  hearts = 0,
  maxHearts = 0,
  showHearts = true,
  nextSession = null,
  onNext,
  onBack,
  onReviewWrong,
  onRetry,
  onActivity,
  answers = [],
  onSaveToBank,
  userId,
}) {
  const [selectedBank, setSelectedBank] = useState(() => {
    const init = {};
    (result.wrong || []).forEach((q) => { init[q.id] = true; });
    return init;
  });
  const [savedBank, setSavedBank] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const canReviewWrong = result.wrong.length > 0 && typeof onReviewWrong === 'function';
  const allowActivity = typeof onActivity === 'function' && passed
    && !['daily', 'review', 'retry', 'free'].includes(mode);

  const saveToBank = () => {
    if (typeof onSaveToBank !== 'function') return;
    const selected = result.wrong.filter((q) => selectedBank[q.id]);
    if (onSaveToBank(selected)) setSavedBank(true);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <span className="text-xs text-content-subtle">{subjectLabel}</span>
      </div>

      <m.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative">
        {celebrate && <Celebration />}
        <Card variant="elevated" className="p-6 text-center space-y-3 relative overflow-hidden" hover={false}>
          <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${passed ? 'bg-accent/10 text-accent' : 'bg-danger/10 text-danger'}`}>
            {passed ? <CheckCircle2 size={34} /> : <XCircle size={34} />}
          </div>
          <h1 className="text-2xl font-extrabold text-content">{title}</h1>
          <p className="text-sm text-content-muted">
            {result.correct} من {result.answered} إجابة صحيحة
          </p>

          <div className="flex items-center justify-center gap-6 py-2">
            <div>
              <div className="text-3xl font-black nums" style={{ color: passed ? 'var(--accent)' : 'var(--danger)' }}>{result.score}%</div>
              <div className="text-[10px] text-content-subtle">النتيجة</div>
            </div>
            <div className="w-px h-10 bg-border" />
            <div>
              <div className="text-3xl font-black nums text-brand">{result.awardedXp || 0}</div>
              <div className="text-[10px] text-content-subtle">XP</div>
            </div>
            {showHearts && (
              <>
                <div className="w-px h-10 bg-border" />
                <div>
                  <div className="text-3xl font-black nums text-danger">{hearts}/{maxHearts}</div>
                  <div className="text-[10px] text-content-subtle">القلوب</div>
                </div>
              </>
            )}
          </div>

          {note && <p className="text-[11px] text-content-subtle">{note}</p>}

          <div className="flex gap-2 justify-center flex-wrap pt-1">
            {passed && nextSession && typeof onNext === 'function' ? (
              <Button variant="primary" size="sm" onClick={() => onNext(nextSession)}>
                <ArrowLeft size={15} /> الجلسة التالية
              </Button>
            ) : !passed && canReviewWrong ? (
              <Button variant="primary" size="sm" onClick={() => onReviewWrong(result.wrong)}>
                <RotateCcw size={15} /> راجع أخطاءك الآن
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={onBack}>رجوع</Button>
            )}

            {passed && canReviewWrong && (
              <Button variant="outline" size="sm" onClick={() => onReviewWrong(result.wrong)}>
                <RotateCcw size={15} /> راجع الأخطاء
              </Button>
            )}

            <Button variant="outline" size="sm" onClick={onRetry}><RotateCcw size={15} /> إعادة</Button>

            {passed && (
              <Button variant="ghost" size="sm" onClick={() => setShareOpen(true)}>
                <Share2 size={15} /> شارك إنجازك
              </Button>
            )}

            {allowActivity && (
              <Button variant="ghost" size="sm" onClick={() => onActivity('rapid')}>
                <Sparkles size={15} /> نشاط سريع
              </Button>
            )}
          </div>
        </Card>
      </m.div>

      {passed && <ReminderPrompt userId={userId} />}

      {result.wrong.length > 0 ? (
        <details className="group rounded-xl border border-border bg-surface-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 text-sm font-bold text-content">
              <BookmarkPlus size={17} className="text-brand" /> تفاصيل الأخطاء
              <span className="nums rounded bg-brand/10 px-1.5 text-[10px] text-brand">{result.wrong.length}</span>
            </span>
            <ChevronDown size={17} className="text-content-subtle transition-transform group-open:rotate-180" />
          </summary>

          <div className="space-y-3 border-t border-border p-4">
            <p className="text-[11px] text-content-muted">احفظ ما تريد مراجعته في بنك الأخطاء.</p>

            <div className="space-y-2 max-h-80 overflow-auto pr-1">
              {result.wrong.map((q) => {
                const ans = answers.find((a) => a.qid === q.id);
                return (
                  <label key={q.id} className="flex gap-2 items-start bg-surface-soft border border-border rounded-xl p-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 accent-[var(--brand)]"
                      checked={!!selectedBank[q.id]}
                      onChange={(e) => setSelectedBank((s) => ({ ...s, [q.id]: e.target.checked }))}
                    />
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-semibold text-content leading-relaxed">{q.prompt}</p>
                      <p className="text-[11px] text-danger">إجابتك: {answerLabel(q, ans?.picked)}</p>
                      <p className="text-[11px] text-accent">الصحيح: {correctLabel(q)}</p>
                      <p className="text-[11px] text-content-muted leading-relaxed">{q.explanation}</p>
                      {q.source && <p className="text-[10px] text-content-subtle">المصدر: {q.source}</p>}
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end">
              <Button variant={savedBank ? 'ghost' : 'primary'} size="sm" onClick={saveToBank} disabled={savedBank}>
                <BookmarkPlus size={15} /> {savedBank ? 'تم الحفظ' : 'حفظ المحدد'}
              </Button>
            </div>
          </div>
        </details>
      ) : (
        <p className="flex items-center justify-center gap-2 text-xs text-content-muted">
          <PartyPopper size={15} className="text-accent" /> لا أخطاء في هذه الجلسة
        </p>
      )}

      <ShareCard
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title={title}
        subtitle={subjectLabel || (mode === 'review' ? 'مراجعة اليوم' : 'جلسة تدريب')}
        stats={[
          { label: 'النتيجة', value: `${result.score}%` },
          { label: 'صحيحة', value: `${result.correct}/${result.answered}` },
          ...(result.awardedXp > 0 ? [{ label: 'XP', value: `+${result.awardedXp}` }] : []),
        ]}
      />
    </div>
  );
}
