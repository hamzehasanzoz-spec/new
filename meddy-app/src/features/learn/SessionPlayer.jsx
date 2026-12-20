import React from 'react';
import SessionResult from './SessionResult';
import SessionQuestionView from './SessionQuestionView';
import { useSessionPlayer } from './useSessionPlayer';
import { sessionPurpose } from './sessionCopy';
import { track } from '../../lib/analytics';

/**
 * SessionPlayer — موزّع جلسة الأسئلة:
 *   المنطق في useSessionPlayer، شاشة السؤال في SessionQuestionView، والنتيجة في SessionResult.
 */
export default function SessionPlayer({
  subject, session, userId, mode = 'normal', onBack, onActivity, onNext, onReviewWrong, onAsk,
  initialIndex = 0, initialAnswers = [],
}) {
  const {
    isFree, isChallenge, isDaily, isReview, isRetry, noHearts,
    questions, index, answers, picked, feedback, hearts, maxHearts,
    phase, result, question, nextSession, missing,
    handleBack, submit, advance, retry, saveToBank,
  } = useSessionPlayer({
    subject, session, userId, mode, onBack, initialIndex, initialAnswers,
  });

  if (missing) return null;

  /* ── شاشة النتيجة ──────────────────────────────────────────────────────── */
  if (phase === 'result' && result) {
    const passed = result.passed;
    const title = passed
      ? (isChallenge ? 'اجتزت التحدي!' : isDaily ? 'أتممت تحدي اليوم!' : isReview ? 'أتممت المراجعة!' : isRetry ? 'أتممت مراجعة أخطائك!' : 'أحسنت!')
      : (isChallenge ? 'لم تجتز التحدي' : isDaily ? 'انتهى التحدي' : isReview || isRetry ? 'لم تكتمل المراجعة' : 'لم تجتز الجلسة');

    let note = '';
    if (isFree) note = 'تدريب حر — بلا XP وبلا قلوب.';
    else if (isRetry) note = 'مراجعة أخطاء — بلا XP.';
    else if (isChallenge) {
      note = passed
        ? (result.awardedXp > 0 ? `مكافأة أول اجتياز: +${result.awardedXp} XP` : 'أعدت التحدي — المكافأة مرة واحدة.')
        : 'تحتاج 80% لاجتياز التحدي.';
    } else if (isDaily) {
      note = result.already ? 'لعبت تحديك اليوم — عد غداً.' : 'تحدي اليوم — بلا مضاعفة XP.';
    } else if (isReview) {
      note = passed
        ? (result.awardedXp > 0 ? `مكافأة المراجعة: +${result.awardedXp} XP` : 'أعدت المراجعة — لا XP إضافية.')
        : 'أكمل كل الأسئلة لتحصل على المكافأة.';
    } else if (passed) {
      note = result.awardedXp > 0 ? 'أول اجتياز — أحسنت!' : 'أعدت الجلسة بنجاح.';
    } else {
      note = 'تحتاج 60% للنجاح.';
    }

    // تحفيز هادئ: احتفال فقط عند أول اجتياز أو مراجعة اليوم — لا على كل إعادة.
    const celebrate = passed && !isFree && !isRetry && (result.firstPass || isReview);
    const subjectLabel = subject?.ar || (isReview ? 'مراجعة اليوم' : '');

    return (
      <SessionResult
        result={result}
        title={title}
        note={note}
        passed={passed}
        celebrate={celebrate}
        subjectLabel={subjectLabel}
        mode={mode}
        hearts={hearts}
        maxHearts={maxHearts}
        showHearts={!noHearts}
        nextSession={nextSession}
        onNext={typeof onNext === 'function' ? (s) => {
          track('next_session_click', { kind: mode, score: result.score });
          onNext(s);
        } : undefined}
        onBack={onBack}
        onReviewWrong={onReviewWrong}
        onRetry={retry}
        onActivity={onActivity}
        answers={answers}
        onSaveToBank={saveToBank}
        userId={userId}
      />
    );
  }

  /* ── شاشة السؤال ──────────────────────────────────────────────────────── */
  const isLast = index === questions.length - 1;
  const purpose = sessionPurpose(mode, { passScore: session.passScore || 60, size: questions.length });

  return (
    <SessionQuestionView
      subject={subject}
      session={session}
      mode={mode}
      questions={questions}
      index={index}
      question={question}
      answers={answers}
      feedback={feedback}
      picked={picked}
      hearts={hearts}
      maxHearts={maxHearts}
      noHearts={noHearts}
      isLast={isLast}
      purpose={purpose}
      onBack={handleBack}
      onSubmit={submit}
      onAdvance={advance}
      onAsk={onAsk}
    />
  );
}
