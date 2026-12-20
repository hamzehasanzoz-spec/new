import { useEffect, useMemo, useRef, useState } from 'react';
import {
  completeSession, completeChallenge, completeDailyChallenge,
  loseHeart, getProgress, addMistakes, getMaxHearts, getLevel, recordAttempt,
} from './progress';
import { buildSessions } from './sessions';
import { syncLesson } from './sync';
import { recordReview, markReviewDone, getReviewCards } from './srs';
import { pushReviewCards } from './srsCloud';
import { saveResume, clearResume } from './sessionResume';
import { coachMascotAPI } from '../../components/FloatingCoachPro';
import { toast, confirmDialog } from '../../lib/toast';
import { feedback as tactileFeedback } from '../../lib/feedback';
import { track } from '../../lib/analytics';

/**
 * محرّك جلسة الأسئلة: الحالة، الاختصارات، التسليم، النتيجة، وإعادة المحاولة.
 * كل المنطق هنا؛ العرض في SessionQuestionView وSessionResult.
 */
export function useSessionPlayer({
  subject, session, userId, mode = 'normal', onBack,
  initialIndex = 0, initialAnswers = [],
}) {
  const isFree = mode === 'free';
  const isChallenge = mode === 'challenge';
  const isDaily = mode === 'daily';
  const isReview = mode === 'review';
  const isRetry = mode === 'retry';
  const noHearts = isFree || isChallenge || isDaily || isReview || isRetry;
  const questions = session?.questions || [];

  const [index, setIndex] = useState(initialIndex);
  const [answers, setAnswers] = useState(initialAnswers);
  const [picked, setPicked] = useState(null);
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong'
  const [hearts, setHearts] = useState(() => getProgress().hearts);
  const [phase, setPhase] = useState('quiz'); // quiz | result
  const [result, setResult] = useState(null);

  const answersRef = useRef(initialAnswers);
  const heartLostRef = useRef(false);

  const maxHearts = getMaxHearts(getLevel(getProgress().xp));
  const question = questions[index];

  /** الجلسة التالية في نفس المادة (للجلسات العادية فقط). */
  const nextSession = useMemo(() => {
    if (!subject || isFree || isChallenge || isDaily || isReview || isRetry) return null;
    const sessions = buildSessions(subject);
    const idx = sessions.findIndex((s) => s.id === session?.id);
    return idx >= 0 ? sessions[idx + 1] || null : null;
  }, [subject, session, isFree, isChallenge, isDaily, isReview, isRetry]);

  useEffect(() => {
    const onProgress = () => setHearts(getProgress().hearts);
    window.addEventListener('meddy-progress-change', onProgress);
    return () => {
      window.removeEventListener('meddy-progress-change', onProgress);
    };
  }, []);

  useEffect(() => {
    track('session_start', { kind: mode, size: questions.length, subject: subject?.id || '' });
    if (isReview) track('review_start', { size: questions.length });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== 'quiz') return;
    coachMascotAPI.thinking();
    heartLostRef.current = false;
  }, [index, phase]);

  /* ── اختصارات لوحة المفاتيح: 1–4 للاختيار، Enter للمتابعة ──────────────── */
  const kb = useRef({});
  useEffect(() => {
    const onKey = (e) => {
      const s = kb.current;
      if (!s || s.phase !== 'quiz') return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      // Enter داخل الاختبار لا يُفعّل أبداً الزر الذي يحمل التركيز (زر الخروج مثلاً).
      if (e.key === 'Enter') {
        e.preventDefault();
        if (s.feedback) s.advance?.();
        return;
      }

      if (s.feedback) return;
      const q = s.question;
      if (!q || q.type === 'matching') return;
      const opts = q.type === 'tf' && !q.options ? [0, 1] : q.options;
      if (!opts) return;
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || n > opts.length) return;

      e.preventDefault();
      const correctIdx = q.type === 'tf' && !q.options
        ? (typeof q.answer === 'boolean' ? (q.answer ? 0 : 1) : q.answer)
        : q.answer;
      s.submit?.(n - 1 === correctIdx, n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const finish = () => {
    const answered = answersRef.current;
    const correct = answered.filter((a) => a.correct).length;
    const total = questions.length;
    const score = answered.length ? Math.round((correct / answered.length) * 100) : 0;
    const passed = score >= (session.passScore || 60) && answered.length === total;

    // سجل المحاولة: يُحتسب في الخطة الأسبوعية وتحليل الضعف حتى لو لم تُجتَز.
    recordAttempt({ sessionId: session.id, score, passed, kind: mode });
    // انتهت الجلسة: لا حاجة للقطة الاستئناف.
    clearResume();

    let awardedXp = 0;
    let firstPass = false;
    let already = false;
    if (isChallenge && passed) {
      const xp = 100 + Math.round(score / 2);
      const res = completeChallenge(session.subjectId || subject?.id, { score, xp, passed: true });
      firstPass = res.firstPass;
      awardedXp = res.awardedXp;
    } else if (isDaily) {
      const xp = answered.length === total ? Math.round(score) : 0;
      const res = completeDailyChallenge({ score, total, xp });
      already = res.already;
      firstPass = !res.already;
      awardedXp = res.awardedXp;
    } else if (isReview && passed) {
      // مكافأة صغيرة مرة واحدة يومياً — المراجعة لا تستهلك قلوباً
      const xp = 10 + Math.round(score / 10);
      const res = completeSession(session.id, { score, xp, passed: true });
      firstPass = res.firstPass;
      awardedXp = res.awardedXp;
    } else if (passed && !isFree && !isRetry) {
      const xp = 20 + Math.round(score / 5);
      const res = completeSession(session.id, { score, xp, passed: true });
      firstPass = res.firstPass;
      awardedXp = res.awardedXp;
      syncLesson(userId, session.id, { score, xp: awardedXp });
    }

    const wrong = questions.filter((q) => answered.some((a) => a.qid === q.id && !a.correct));

    if (isReview && answered.length === total) markReviewDone();

    // رفع بطاقات هذا الجلسة فقط إلى السحابة (أفضل جهد، بلا انتظار)
    if (userId) {
      const touched = new Set(questions.map((q) => q.id));
      pushReviewCards(userId, getReviewCards().filter((c) => touched.has(c.id)));
    }

    setResult({
      total, answered: answered.length, correct, score, passed,
      awardedXp, firstPass, already, wrong,
    });
    setPhase('result');
    track('session_complete', {
      kind: mode, score, passed, firstPass, xp: awardedXp, answered: answered.length, total,
    });
    if (isReview) {
      track('review_complete', {
        cards: answered.length, correct, due: total, finished: answered.length === total,
      });
    }
    const after = getProgress();
    track('streak', { current: after.streak.current, freezes: after.freezes || 0 });
    if (passed) {
      coachMascotAPI.celebrate();
    } else {
      coachMascotAPI.sad();
    }
  };

  const advance = () => {
    setPicked(null);
    setFeedback(null);
    if (index + 1 >= questions.length) finish();
    else setIndex((i) => i + 1);
  };

  const submit = (correct, value, opts = {}) => {
    if (feedback) return;
    const skipped = !!opts.skipped;
    answersRef.current = [...answersRef.current, { qid: question.id, correct, picked: value }];
    setAnswers(answersRef.current);
    setPicked(value);
    setFeedback(correct ? 'correct' : 'wrong');
    track('answer', { correct });

    // استئناف: لقطة بعد كل سؤال (لجلسات المسار فقط — قابلة لإعادة البناء).
    if (mode === 'normal' && index + 1 < questions.length) {
      saveResume({
        subjectId: subject?.id || session.subjectId,
        subjectName: subject?.ar || '',
        sessionId: session.id,
        sessionTitle: session.title || '',
        answers: answersRef.current,
        nextIndex: index + 1,
        total: questions.length,
      });
    }
    // مراجعة متباعدة: الخطأ يُدخل السؤال للبنك، والصحيح يُبعد استحقاقه
    recordReview(question, correct, { subject });

    if (correct) {
      tactileFeedback.success();
      coachMascotAPI.success();
    } else {
      tactileFeedback.error();
      coachMascotAPI.error();
      if (!skipped && !noHearts && !heartLostRef.current) {
        heartLostRef.current = true;
        const left = loseHeart();
        setHearts(left);
        // لا نقطع الجلسة عند نفاد القلوب: يكمل الطالب ثم تتجدد لاحقاً.
        if (left <= 0) toast.info('نفدت القلوب — أكمل الجلسة، ثم تتجدد تلقائياً');
      }
    }
  };

  // أحدث حالة لمعالج لوحة المفاتيح (بلا إعادة تسجيل المستمع)
  kb.current = { phase, feedback, question, index, submit, advance };

  const handleBack = async () => {
    if (phase === 'quiz' && answersRef.current.length > 0) {
      const ok = await confirmDialog('سنحفظ جلستك لتستأنفها من الرئيسية. هل تريد الخروج؟');
      if (!ok) return;
    }
    onBack?.();
  };

  const retry = () => {
    if (!noHearts && getProgress().hearts <= 0) {
      toast.error('لا توجد قلوب — انتظر التجديد أو اشحن القلوب');
      return;
    }
    clearResume();
    answersRef.current = [];
    setAnswers([]);
    setResult(null);
    setPicked(null);
    setFeedback(null);
    setIndex(0);
    setPhase('quiz');
    setHearts(getProgress().hearts);
  };

  const saveToBank = (selected) => {
    if (!selected.length) {
      toast.info('لم تحدد أي سؤال');
      return false;
    }
    addMistakes(selected.map((q) => ({ ...q, subjectId: subject?.id || q.subjectId })));
    toast.success(`تم حفظ ${selected.length} سؤال في بنك الأخطاء`);
    return true;
  };

  return {
    isFree, isChallenge, isDaily, isReview, isRetry, noHearts,
    questions, index, answers, picked, feedback, hearts, maxHearts,
    phase, result, question, nextSession,
    missing: !session || !question,
    handleBack, submit, advance, retry, saveToBank,
  };
}
