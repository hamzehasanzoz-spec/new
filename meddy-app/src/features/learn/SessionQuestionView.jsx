import React from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Heart, CheckCircle2, XCircle, Sparkles,
  Info, Bot, HelpCircle,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import MatchingBody from './MatchingBody';
import { optionLetter, correctLabel } from './sessionCopy';

const TYPE_LABEL = {
  mcq: 'اختيار من متعدد',
  tf: 'صح أو خطأ',
  term: 'مصطلح',
  matching: 'مطابقة',
};

/* ── شاشة السؤال: سؤال واحد + شرح فوري + تقدّم مقسّم ─────────────────────── */
export default function SessionQuestionView({
  subject, session, mode, questions, index, question, answers, feedback, picked,
  hearts, maxHearts, noHearts, isLast, purpose,
  onBack, onSubmit, onAdvance, onAsk,
}) {
  const isFree = mode === 'free';
  const isChallenge = mode === 'challenge';
  const isDaily = mode === 'daily';
  const isReview = mode === 'review';
  const isRetry = mode === 'retry';
  const options = (question.type === 'tf' && !question.options ? ['صح', 'خطأ'] : question.options) || [];
  const correctIdx = question.type === 'tf' && !question.options
    ? (typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer)
    : question.answer;

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
      <h1 className="sr-only">سؤال — {subject?.ar || session.title || 'جلسة تدريب'}</h1>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> خروج</Button>
        <div className="flex items-center gap-2">
          {isFree ? (
            <span className="text-[11px] font-bold text-accent-ink bg-accent/10 border border-accent/20 rounded-full px-2.5 py-1">تدريب حر</span>
          ) : isChallenge ? (
            <span className="text-[11px] font-bold text-warn-ink bg-warn/10 border border-warn/20 rounded-full px-2.5 py-1">تحدي المادة</span>
          ) : isDaily ? (
            <span className="text-[11px] font-bold text-brand-ink bg-brand/10 border border-brand/20 rounded-full px-2.5 py-1">التحدي اليومي</span>
          ) : isReview ? (
            <span className="text-[11px] font-bold text-brand-ink bg-brand/10 border border-brand/20 rounded-full px-2.5 py-1">مراجعة</span>
          ) : isRetry ? (
            <span className="text-[11px] font-bold text-accent-ink bg-accent/10 border border-accent/20 rounded-full px-2.5 py-1">مراجعة أخطاء</span>
          ) : (
            <span className="flex items-center gap-1 text-danger font-bold text-sm nums">
              <Heart size={15} className="fill-danger" /> {hearts}/{maxHearts}
            </span>
          )}
          <span dir="ltr" className="text-[11px] text-content-subtle nums">{index + 1} / {questions.length}</span>
        </div>
      </div>

      {/* شريط تقدّم مقسّم: مقطع لكل سؤال (مكتمل/خطأ/حالي) */}
      <div
        className="h-2 overflow-hidden rounded-full bg-surface-soft"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={answers.length}
        aria-label="تقدّم الجلسة"
      >
        <div className="flex h-full gap-1">
          {questions.map((q, i) => {
            const a = answers.find((x) => x.qid === q.id);
            const tone = a
              ? (a.correct ? 'bg-accent' : 'bg-danger')
              : i === index ? 'bg-brand' : 'bg-transparent';
            return <div key={q.id || i} className={`h-full flex-1 rounded-full transition-colors ${tone}`} />;
          })}
        </div>
      </div>

      {!noHearts && hearts === 0 && (
        <p className="text-[11px] text-warn">نفدت القلوب — أكمل الجلسة، ثم تتجدد تلقائياً.</p>
      )}

      <div className="space-y-1">
        <div className="flex items-center gap-2 text-[11px]">
          <span className="font-bold text-brand-ink bg-brand/10 rounded-full px-2.5 py-1">{TYPE_LABEL[question.type] || 'سؤال'}</span>
          <span className="text-content-subtle">{[subject?.ar, session.title].filter(Boolean).join(' · ')}</span>
          {session.partial && <span className="text-warn">· محتوى مبدئي</span>}
        </div>
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-content-muted">
          <Info size={13} className="mt-0.5 shrink-0 text-brand" aria-hidden="true" />
          <span>{purpose}</span>
        </p>
      </div>

      {/* إعلان النتيجة لقارئ الشاشة */}
      <p className="sr-only" role="status" aria-live="polite">
        {feedback === 'correct' ? 'إجابة صحيحة' : feedback === 'wrong' ? 'إجابة خاطئة — راجع الشرح' : ''}
      </p>

      <AnimatePresence mode="wait">
        <m.div key={question.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
          <Card variant="elevated" className="p-5 space-y-4" hover={false}>
            <p className="text-base font-semibold text-content leading-relaxed">{question.prompt}</p>

            {question.type === 'matching' ? (
              <MatchingBody
                question={question}
                disabled={!!feedback}
                feedback={feedback}
                onCorrect={() => onSubmit(true, null)}
                onWrong={() => onSubmit(false, null)}
              />
            ) : (
              <div className="space-y-2">
                {options.map((opt, i) => {
                  const isCorrect = !!feedback && i === correctIdx;
                  const isWrong = !!feedback && picked === i && i !== correctIdx;
                  const dimmed = !!feedback && !isCorrect && !isWrong;
                  return (
                    <m.button
                      key={i}
                      type="button"
                      disabled={!!feedback}
                      onClick={() => onSubmit(i === correctIdx, i)}
                      whileTap={{ scale: 0.98 }}
                      aria-pressed={picked === i}
                      aria-keyshortcuts={String(i + 1)}
                      className={`w-full text-start px-4 py-3 rounded-xl border text-sm transition-colors flex items-start justify-between gap-3 ${
                        isCorrect ? 'bg-accent/10 border-accent text-content'
                          : isWrong ? 'bg-danger/10 border-danger text-danger'
                            : dimmed ? 'border-border text-content-muted opacity-60'
                              : 'border-border text-content hover:bg-surface-soft hover:border-brand/40'
                      }`}
                    >
                      <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${
                        isCorrect ? 'border-accent bg-accent text-white'
                          : isWrong ? 'border-danger bg-danger text-white'
                            : 'border-border bg-surface-soft text-content-muted'
                      }`} aria-hidden="true">
                        {optionLetter(i)}
                      </span>
                      <span className={`flex-1 leading-relaxed ${isCorrect ? 'font-semibold' : ''}`}>{opt}</span>
                      {isCorrect && <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-accent" />}
                      {isWrong && <XCircle size={18} className="mt-0.5 shrink-0" />}
                    </m.button>
                  );
                })}

                {!feedback && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => onSubmit(false, null, { skipped: true })}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-content-muted transition-colors hover:bg-surface-soft hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                    >
                      <HelpCircle size={14} aria-hidden="true" /> لا أعرف — اعرض الإجابة
                    </button>
                  </div>
                )}
              </div>
            )}

            {feedback && (
              <m.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-3 ${
                  feedback === 'correct' ? 'border-accent/25 bg-accent/[0.05]' : 'border-brand/20 bg-brand/[0.04]'
                }`}
              >
                <p className={`flex items-center gap-1.5 text-[11px] font-bold ${
                  feedback === 'correct' ? 'text-accent-ink' : 'text-brand-ink'
                }`}>
                  {feedback === 'correct'
                    ? <><CheckCircle2 size={13} aria-hidden="true" /> إجابة صحيحة — لماذا؟</>
                    : <><Info size={13} aria-hidden="true" /> لماذا؟</>}
                </p>
                {feedback === 'wrong' && (
                  <p className="mt-1 text-xs font-semibold text-accent-ink">
                    الإجابة الصحيحة: {correctLabel(question)}
                  </p>
                )}
                <p className="mt-1 text-xs leading-relaxed text-content">
                  {question.explanation || 'راجع المصدر لمزيد من التفصيل.'}
                </p>
                {question.source && (
                  <p className="mt-1 text-[10px] text-content-subtle">المصدر: {question.source}</p>
                )}
                {typeof onAsk === 'function' && (
                  <button
                    type="button"
                    onClick={() => onAsk(question)}
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand transition-colors hover:text-brand/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
                  >
                    <Bot size={13} aria-hidden="true" /> اسأل المدرّب عن هذا السؤال
                  </button>
                )}
              </m.div>
            )}

            {feedback && (
              <Button variant="primary" size="sm" fullWidth onClick={onAdvance}>
                {isLast ? 'إنهاء الجلسة' : 'متابعة'}
                <ArrowLeft size={15} />
              </Button>
            )}
          </Card>
        </m.div>
      </AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-content-subtle">
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <kbd className="nums rounded border border-border bg-surface-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-content-muted">1</kbd>
          <span>–</span>
          <kbd className="nums rounded border border-border bg-surface-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-content-muted">4</kbd>
          <span>للاختيار</span>
          <span className="mx-1 opacity-40">·</span>
          <kbd className="rounded border border-border bg-surface-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-content-muted">Enter</kbd>
          <span>للمتابعة</span>
        </span>
        {isLast && <span className="inline-flex items-center gap-1 text-brand font-semibold"><Sparkles size={13} aria-hidden="true" /> آخر سؤال</span>}
      </div>
    </div>
  );
}
