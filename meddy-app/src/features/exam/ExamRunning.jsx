import React from 'react';
import Button from '../../components/ui/Button';
import { Page, Panel } from '../../components/ui/Page';
import { formatClock } from '../../lib/formatClock';
import {
  AlertCircle, CheckCircle2, Flag,
  Pause, ChevronRight, ChevronLeft,
} from 'lucide-react';

/** مرحلة الحل: المؤقت، بطاقة السؤال والخيارات، التنقل، وحالة دفعات التوليد. */
export default function ExamRunning({ exam }) {
  const {
    questions,
    answers,
    flagged,
    currentQ,
    timeLeft,
    totalTime,
    targetCount,
    batches,
    handlePause,
    handleAnswer,
    toggleFlag,
    prev,
    next,
    handleSubmit,
  } = exam;

  const q = questions[currentQ];
  const answered = answers.filter(a => a !== -1).length;
  const timePercent = (timeLeft / totalTime) * 100;
  const timeColorClass = timePercent < 20 ? 'text-danger bg-danger/10 border-danger/20'
    : timePercent < 50 ? 'text-warn bg-warn/10 border-warn/20'
    : 'text-success bg-success/10 border-success/20';

  const allReady = batches.every(b => b.status === 'ready' || b.status === 'error');
  const isLastQuestion = currentQ === questions.length - 1;
  const waitingForMore = isLastQuestion && !allReady;
  const questionProgress = questions.length
    ? Math.round(((currentQ + 1) / questions.length) * 100)
    : 0;
  const handleNext = () => {
    if (isLastQuestion) handleSubmit();
    else next();
  };

  return (
    <Page width="wide">
      {/* عنوان الصفحة لقارئ الشاشة: أثناء الامتحان يبقى السؤال h2 تحته */}
      <h1 className="sr-only">محاكاة الامتحان</h1>
      {/* Timer & Controls Header */}
      <Panel className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`font-mono text-2xl font-bold px-5 py-2 rounded-2xl tabular-nums ${timeColorClass}`}>
            {formatClock(timeLeft)}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handlePause}
            className="text-brand hover:bg-brand/50"
          >
            <Pause size={16} />{' إيقاف مؤقت'}
          </Button>
        </div>

        <div className="flex items-center gap-4 text-xs text-content-muted">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-green-500" />
            <span className="font-medium text-content">{answered}</span>
            <span className="text-content-subtle">من</span>
            <span className="font-medium text-content">{questions.length}</span>
            <span className="text-content-subtle">سؤال</span>
          </div>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-2">
            <span className="text-content-subtle">الهدف:</span>
            <span className="font-medium text-brand tabular-nums">{targetCount}</span>
          </div>
        </div>
      </Panel>

      {/* Question Card */}
      <Panel className="p-4 sm:p-6 min-h-[340px] sm:min-h-[420px] flex flex-col">
        {/* Progress Bar */}
        <div
          className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden mb-4"
          role="progressbar"
          aria-label="التقدم في الأسئلة"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={questionProgress}
        >
          <div
            className="h-full bg-brand rounded-full transition-all duration-300"
            style={{ width: `${questionProgress}%` }}
          />
        </div>

        <div className="text-xs font-semibold text-content-muted mb-2 flex items-center justify-between">
          <span>السؤال {currentQ + 1} من {questions.length}</span>
          <span className={`
            px-2 py-0.5 rounded text-xs font-medium
            ${flagged[currentQ] ? 'bg-warn/10 text-warn border border-warn/20' : 'bg-surface-soft text-content-subtle border border-border/30'}
          `}>
            {flagged[currentQ] ? (<span><Flag size={12} className="mr-1" /> مُعلم</span>) : <Flag size={12} className="mr-1 opacity-0" />}
          </span>
        </div>

        <h2 className="text-xl font-bold text-content mb-4 leading-relaxed">
          {q?.q || 'جارٍ تحميل السؤال...'}
        </h2>

        {/* Options */}
        <div className="space-y-3 flex-1">
          {q?.options?.map((option, index) => {
            const isSelected = answers[currentQ] === index;
            return (
              <Button
                key={index}
                variant={isSelected ? 'primary' : 'ghost'}
                size="md"
                fullWidth
                onClick={() => handleAnswer(index)}
                aria-pressed={isSelected}
                className="text-right justify-between py-4"
              >
                <span className="text-left">{option}</span>
                {isSelected && (
                  <div className="w-5 h-5 rounded-full bg-brand text-white flex items-center justify-center">
                    <span className="text-[10px]">{index + 1}</span>
                  </div>
                )}
              </Button>
            );
          })}
        </div>

        {/* Flag Button */}
        <div className="mt-6 flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleFlag}
            aria-pressed={Boolean(flagged[currentQ])}
            className="text-xs px-3"
          >
            {flagged[currentQ] ? 'إزالة التحديد' : (<span><Flag size={14} className="mr-1" /> تحديد للمراجعة</span>)}
          </Button>
        </div>

        {/* Navigation */}
        <div className="mt-8 flex justify-between">
          <Button
            variant="outline"
            onClick={prev}
            disabled={currentQ === 0}
            className="px-6"
          >
            <ChevronLeft size={18} />{' السابق'}
          </Button>
          <Button
            variant="primary"
            onClick={handleNext}
            disabled={answers[currentQ] === -1 || waitingForMore}
            className="px-8"
          >
            {currentQ < questions.length - 1 ? 'التالي' : 'إنهاء الامتحان'}
            <ChevronRight size={18} />
          </Button>
        </div>

        {waitingForMore && (
          <div className="mt-4 p-3 rounded-xl bg-warn/10 border border-warn/20 text-center">
            <p role="status" className="text-xs text-warn font-medium">جارٍ تحميل المزيد من الأسئلة...</p>
          </div>
        )}
      </Panel>

      {/* Batch Status — تظهر فقط أثناء توليد الدفعات */}
      {!allReady && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {batches.map((batch, idx) => (
          <div
            key={idx}
            className={`px-3 py-2 rounded-lg text-xs font-medium text-center transition-all duration-300 ${
              batch.status === 'ready'
                ? 'bg-surface-card text-success border border-success/25'
                : batch.status === 'loading'
                  ? 'bg-brand/10 text-brand border border-brand/20 animate-pulse'
                  : batch.status === 'error'
                    ? 'bg-danger/10 text-danger border border-danger/100'
                    : 'bg-surface-soft text-content-subtle border border-border/30'
            }`}
          >
            دفعة {idx + 1}
            {batch.status === 'ready' && <CheckCircle2 size={12} className="ml-1" />}
            {batch.status === 'error' && <AlertCircle size={12} className="ml-1" />}
          </div>
          ))}
        </div>
      )}

      {batches.some((batch) => batch.status === 'error') && (
        <p role="alert" className="text-xs text-danger text-center">
          تعذّر تحميل بعض الأسئلة؛ سيستمر الامتحان بعدد أقل. أعد المحاولة لاحقاً للحصول على العدد كاملاً.
        </p>
      )}
    </Page>
  );
}
