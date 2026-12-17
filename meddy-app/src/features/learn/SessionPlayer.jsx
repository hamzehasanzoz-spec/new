import React, { useEffect, useMemo, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Heart, CheckCircle2, XCircle, RotateCcw, Sparkles, BookmarkPlus, Info, PartyPopper,
  ChevronDown, Bot, HelpCircle, Share2,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Celebration from '../../components/ui/Celebration';
import ShareCard from '../../components/ui/ShareCard';
import {
  completeSession, completeChallenge, completeDailyChallenge,
  loseHeart, getProgress, addMistakes, getMaxHearts, getLevel, recordAttempt,
} from './progress';
import { buildSessions } from './sessions';
import { syncLesson } from './sync';
import { recordReview, markReviewDone, getReviewCards } from './srs';
import { pushReviewCards } from './srsCloud';
import { saveResume, clearResume } from './sessionResume';
import { optionLetter, sessionPurpose } from './sessionCopy';
import { coachMascotAPI } from '../../components/FloatingCoachPro';
import { toast, confirmDialog } from '../../lib/toast';
import { feedback } from '../../lib/feedback';
import { track } from '../../lib/analytics';

const TYPE_LABEL = {
  mcq: 'اختيار من متعدد',
  tf: 'صح أو خطأ',
  term: 'مصطلح',
  matching: 'مطابقة',
};

function shuffleById(id, arr) {
  let seed = 0;
  for (let i = 0; i < String(id).length; i += 1) seed = (seed * 31 + String(id).charCodeAt(i)) >>> 0;
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function answerLabel(question, picked) {
  if (picked === null || picked === undefined) return '—';
  if (question.type === 'tf') {
    const idx = typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer;
    return picked === idx ? 'صح' : 'خطأ';
  }
  if (question.type === 'mcq' || question.type === 'term') return question.options?.[picked] ?? '—';
  return 'مطابقة';
}

function correctLabel(question) {
  if (question.type === 'tf') {
    const idx = typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer;
    return idx === 0 ? 'صح' : 'خطأ';
  }
  if (question.type === 'mcq' || question.type === 'term') return question.options?.[question.answer] ?? '—';
  if (question.type === 'matching') return question.pairs?.map((p) => `${p.left} → ${p.right}`).join(' · ');
  return '—';
}

export default function SessionPlayer({
  subject, session, userId, mode = 'normal', onBack, onActivity, onNext, onReviewWrong, onAsk,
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
  const [selectedBank, setSelectedBank] = useState({});
  const [savedBank, setSavedBank] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const answersRef = useRef(initialAnswers);
  const heartLostRef = useRef(false);

  const maxHearts = getMaxHearts(getLevel(getProgress().xp));
  const question = questions[index];
  const wrongQuestions = useMemo(() => {
    const wrongIds = new Set(answers.filter((a) => !a.correct).map((a) => a.qid));
    return questions.filter((q) => wrongIds.has(q.id));
  }, [answers, questions]);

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

  if (!session || !question) return null;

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
    const preselect = {};
    wrong.forEach((q) => { preselect[q.id] = true; });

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
    setSelectedBank(preselect);
    setSavedBank(false);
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
      feedback.success();
      coachMascotAPI.success();
    } else {
      feedback.error();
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

  const saveToBank = () => {
    const selected = wrongQuestions.filter((q) => selectedBank[q.id]);
    if (!selected.length) {
      toast.info('لم تحدد أي سؤال');
      return;
    }
    addMistakes(selected.map((q) => ({ ...q, subjectId: subject?.id || q.subjectId })));
    setSavedBank(true);
    toast.success(`تم حفظ ${selected.length} سؤال في بنك الأخطاء`);
  };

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

    const canReviewWrong = result.wrong.length > 0 && typeof onReviewWrong === 'function';
    // تحفيز هادئ: احتفال فقط عند أول اجتياز أو مراجعة اليوم — لا على كل إعادة.
    const celebrate = passed && !isFree && !isRetry && (result.firstPass || isReview);

    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
          <span className="text-xs text-content-subtle">{subject?.ar || (isReview ? 'مراجعة اليوم' : '')}</span>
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
              {!noHearts && (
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
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    track('next_session_click', { kind: mode, score: result.score });
                    onNext(nextSession);
                  }}
                >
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

              <Button variant="outline" size="sm" onClick={retry}><RotateCcw size={15} /> إعادة</Button>

              {passed && (
                <Button variant="ghost" size="sm" onClick={() => setShareOpen(true)}>
                  <Share2 size={15} /> شارك إنجازك
                </Button>
              )}

              {onActivity && passed && !isDaily && !isReview && !isRetry && !isFree && (
                <Button variant="ghost" size="sm" onClick={() => onActivity('rapid')}>
                  <Sparkles size={15} /> نشاط سريع
                </Button>
              )}
            </div>
          </Card>
        </m.div>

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
          subtitle={subject?.ar || (isReview ? 'مراجعة اليوم' : 'جلسة تدريب')}
          stats={[
            { label: 'النتيجة', value: `${result.score}%` },
            { label: 'صحيحة', value: `${result.correct}/${result.answered}` },
            ...(result.awardedXp > 0 ? [{ label: 'XP', value: `+${result.awardedXp}` }] : []),
          ]}
        />
      </div>
    );
  }

  /* ── شاشة السؤال ──────────────────────────────────────────────────────── */
  const isLast = index === questions.length - 1;
  const purpose = sessionPurpose(mode, { passScore: session.passScore || 60, size: questions.length });
  const options = (question.type === 'tf' && !question.options ? ['صح', 'خطأ'] : question.options) || [];
  const correctIdx = question.type === 'tf' && !question.options
    ? (typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer)
    : question.answer;

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
      <h1 className="sr-only">سؤال — {subject?.ar || session.title || 'جلسة تدريب'}</h1>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={handleBack}><ArrowLeft size={16} /> خروج</Button>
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
                onCorrect={() => submit(true, null)}
                onWrong={() => submit(false, null)}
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
                      onClick={() => submit(i === correctIdx, i)}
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
                      onClick={() => submit(false, null, { skipped: true })}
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
              <Button variant="primary" size="sm" fullWidth onClick={advance}>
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

/* ── مطابقة: اختر مصطلحاً ثم تعريفه ──────────────────────────────────────── */
function MatchingBody({ question, disabled, feedback, onCorrect, onWrong }) {
  const pairs = question.pairs || [];
  const rights = useMemo(() => shuffleById(question.id, pairs.map((p) => p.right)), [question.id, pairs]);
  const [left, setLeft] = useState(null);
  const [matched, setMatched] = useState({});

  useEffect(() => {
    if (Object.keys(matched).length === pairs.length && pairs.length > 0 && !feedback) onCorrect();
  }, [matched, pairs.length, feedback, onCorrect]);

  const pickRight = (rightValue) => {
    if (disabled || left === null) return;
    if (pairs[left].right === rightValue) {
      setMatched((m) => ({ ...m, [left]: true }));
      setLeft(null);
    } else {
      onWrong();
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-2">
        <p className="text-[10px] font-bold text-content-subtle">المصطلحات</p>
        {pairs.map((p, i) => (
          <button
            key={p.left}
            type="button"
            disabled={disabled || !!matched[i]}
            onClick={() => setLeft(i)}
            className={`w-full text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${
              matched[i] ? 'bg-accent/10 border-accent text-accent'
                : left === i ? 'bg-brand/10 border-brand text-brand font-bold'
                  : 'border-border hover:bg-surface-soft'
            }`}
          >
            {p.left}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <p className="text-[10px] font-bold text-content-subtle">التعريفات</p>
        {rights.map((r) => {
          const used = Object.keys(matched).length > 0 && pairs.some((p, i) => matched[i] && p.right === r);
          return (
            <button
              key={r}
              type="button"
              disabled={disabled || used}
              onClick={() => pickRight(r)}
              className={`w-full text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${
                used ? 'bg-accent/10 border-accent text-accent' : 'border-border hover:bg-surface-soft'
              }`}
            >
              {r}
            </button>
          );
        })}
      </div>
    </div>
  );
}
