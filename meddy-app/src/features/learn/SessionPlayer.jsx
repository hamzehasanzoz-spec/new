import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Heart, CheckCircle2, XCircle, RotateCcw, Sparkles, BookmarkPlus, Info, PartyPopper,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Celebration from '../../components/ui/Celebration';
import {
  completeSession, completeChallenge, completeDailyChallenge,
  loseHeart, getProgress, addMistakes, getMaxHearts, getLevel,
} from './progress';
import { syncLesson } from './sync';
import { recordReview } from './srs';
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

export default function SessionPlayer({ subject, session, userId, mode = 'normal', onBack, onActivity }) {
  const isFree = mode === 'free';
  const isChallenge = mode === 'challenge';
  const isDaily = mode === 'daily';
  const isReview = mode === 'review';
  const noHearts = isFree || isChallenge || isDaily || isReview;
  const questions = session?.questions || [];

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [picked, setPicked] = useState(null);
  const [feedback, setFeedback] = useState(null); // 'correct' | 'wrong'
  const [hearts, setHearts] = useState(() => getProgress().hearts);
  const [phase, setPhase] = useState('quiz'); // quiz | result
  const [result, setResult] = useState(null);
  const [selectedBank, setSelectedBank] = useState({});
  const [savedBank, setSavedBank] = useState(false);

  const answersRef = useRef([]);
  const timerRef = useRef(null);
  const heartLostRef = useRef(false);

  const maxHearts = getMaxHearts(getLevel(getProgress().xp));
  const question = questions[index];
  const wrongQuestions = useMemo(() => {
    const wrongIds = new Set(answers.filter((a) => !a.correct).map((a) => a.qid));
    return questions.filter((q) => wrongIds.has(q.id));
  }, [answers, questions]);

  useEffect(() => {
    const onProgress = () => setHearts(getProgress().hearts);
    window.addEventListener('meddy-progress-change', onProgress);
    return () => {
      window.removeEventListener('meddy-progress-change', onProgress);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    track('session_start', { kind: mode, size: questions.length, subject: subject?.id || '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase !== 'quiz') return;
    coachMascotAPI.thinking();
    heartLostRef.current = false;
  }, [index, phase]);

  if (!session || !question) return null;

  const finish = (timedOut) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const answered = answersRef.current;
    const correct = answered.filter((a) => a.correct).length;
    const total = questions.length;
    const score = answered.length ? Math.round((correct / answered.length) * 100) : 0;
    const passed = !timedOut && score >= (session.passScore || 60) && answered.length === total;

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
    } else if (passed && !isFree) {
      const xp = 20 + Math.round(score / 5);
      const res = completeSession(session.id, { score, xp, passed: true });
      firstPass = res.firstPass;
      awardedXp = res.awardedXp;
      syncLesson(userId, session.id, { score, xp: awardedXp });
    }

    const wrong = questions.filter((q) => answered.some((a) => a.qid === q.id && !a.correct));
    const preselect = {};
    wrong.forEach((q) => { preselect[q.id] = true; });

    setResult({
      total, answered: answered.length, correct, score, passed, timedOut,
      awardedXp, firstPass, already, wrong,
    });
    setSelectedBank(preselect);
    setSavedBank(false);
    setPhase('result');
    track('session_complete', {
      kind: mode, score, passed, timedOut, firstPass, xp: awardedXp, answered: answered.length, total,
    });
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
    if (index + 1 >= questions.length) finish(false);
    else setIndex((i) => i + 1);
  };

  const submit = (correct, value) => {
    if (feedback) return;
    answersRef.current = [...answersRef.current, { qid: question.id, correct, picked: value }];
    setAnswers(answersRef.current);
    setPicked(value);
    setFeedback(correct ? 'correct' : 'wrong');
    track('answer', { correct });
    // مراجعة متباعدة: الخطأ يُدخل السؤال للبنك، والصحيح يُبعد استحقاقه
    recordReview(question, correct, { subject });

    if (correct) {
      feedback.success();
      coachMascotAPI.success();
    } else {
      feedback.error();
      coachMascotAPI.error();
      if (!noHearts && !heartLostRef.current) {
        heartLostRef.current = true;
        const left = loseHeart();
        setHearts(left);
        if (left <= 0) {
          timerRef.current = setTimeout(() => finish(true), 1500);
          return;
        }
      }
    }

    timerRef.current = setTimeout(advance, correct ? 850 : 1500);
  };

  const handleBack = async () => {
    if (phase === 'quiz' && answersRef.current.length > 0) {
      const ok = await confirmDialog('سيتم فقدان تقدّم هذه الجلسة. هل تريد الخروج؟');
      if (!ok) return;
    }
    onBack?.();
  };

  const retry = () => {
    if (!noHearts && getProgress().hearts <= 0) {
      toast.error('لا توجد قلوب — انتظر التجديد أو اشحن القلوب');
      return;
    }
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
    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
          <span className="text-xs text-content-subtle">{subject?.ar || (isReview ? 'مراجعة اليوم' : '')}</span>
        </div>

        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative">
          {passed && <Celebration />}
          <Card variant="elevated" className="p-6 text-center space-y-3 relative overflow-hidden" hover={false}>
            <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center ${passed ? 'bg-accent/10 text-accent' : 'bg-danger/10 text-danger'}`}>
              {passed ? <CheckCircle2 size={34} /> : <XCircle size={34} />}
            </div>
            <h2 className="text-2xl font-extrabold text-content">
              {passed
                ? (isChallenge ? 'اجتزت تحدي المادة!' : isDaily ? 'أتممت تحدي اليوم!' : isReview ? 'أتممت مراجعة اليوم!' : 'أحسنت!')
                : result.timedOut
                  ? 'نفدت قلوبك'
                  : isChallenge ? 'لم تجتز التحدي' : isDaily ? 'انتهى التحدي اليومي' : isReview ? 'لم تُكمل المراجعة' : 'لم تجتز الجلسة'}
            </h2>
            <p className="text-sm text-content-muted">
              {result.correct} من {result.answered} إجابة صحيحة
              {result.answered < result.total && ` · توقفت عند السؤال ${result.answered} من ${result.total}`}
            </p>

            <div className="flex items-center justify-center gap-6 py-2">
              <div>
                <div className="text-3xl font-black nums" style={{ color: passed ? 'var(--accent)' : 'var(--danger)' }}>{result.score}%</div>
                <div className="text-[10px] text-content-subtle">النتيجة</div>
              </div>
              <div className="w-px h-10 bg-border" />
              <div>
                <div className="text-3xl font-black nums text-brand">{result.awardedXp || 0}</div>
                <div className="text-[10px] text-content-subtle">XP مكتسبة</div>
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

            {isFree && (
              <p className="text-[11px] text-content-subtle">تدريب حر — لا يمنح XP ولا يستهلك قلوباً.</p>
            )}
            {isChallenge && passed && result.awardedXp > 0 && (
              <p className="text-[11px] text-accent font-semibold">مكافأة أول اجتياز: +{result.awardedXp} XP</p>
            )}
            {isChallenge && passed && result.awardedXp === 0 && (
              <p className="text-[11px] text-content-subtle">أعدت التحدي — المكافأة تُمنح مرة واحدة فقط.</p>
            )}
            {isChallenge && !passed && (
              <p className="text-[11px] text-content-subtle">تحتاج 80% لاجتياز تحدي المادة. راجع الأخطاء ثم أعد المحاولة.</p>
            )}
            {isDaily && result.already && (
              <p className="text-[11px] text-content-subtle">لعبت تحدي اليوم مسبقاً — عد غداً لتحدٍ جديد.</p>
            )}
            {isDaily && !result.already && result.awardedXp > 0 && (
              <p className="text-[11px] text-accent font-semibold">مكافأة التحدي اليومي — بلا مضاعفة XP.</p>
            )}
            {isReview && passed && result.awardedXp > 0 && (
              <p className="text-[11px] text-accent font-semibold">مكافأة مراجعة اليوم: +{result.awardedXp} XP</p>
            )}
            {isReview && passed && result.awardedXp === 0 && (
              <p className="text-[11px] text-content-subtle">أعدت مراجعة اليوم — لا XP إضافية.</p>
            )}
            {isReview && !passed && !result.timedOut && (
              <p className="text-[11px] text-content-subtle">أكمل كل الأسئلة لتحصل على مكافأة المراجعة.</p>
            )}
            {!isFree && !isChallenge && !isDaily && !isReview && passed && result.awardedXp === 0 && (
              <p className="text-[11px] text-content-subtle">أعدت الجلسة بنجاح — لا XP إضافية بعد أول اجتياز.</p>
            )}
            {!isFree && !isChallenge && !isDaily && !isReview && !passed && !result.timedOut && (
              <p className="text-[11px] text-content-subtle">تحتاج 60% للنجاح. راجع الأخطاء ثم أعد المحاولة.</p>
            )}

            <div className="flex gap-2 justify-center flex-wrap pt-1">
              <Button variant="outline" size="sm" onClick={retry}><RotateCcw size={15} /> إعادة</Button>
              <Button variant="primary" size="sm" onClick={onBack}>
                {isChallenge || isDaily ? 'العودة للتحدي' : isReview ? 'العودة' : 'العودة للمادة'}
              </Button>
              {onActivity && passed && !isDaily && (
                <Button variant="ghost" size="sm" onClick={() => onActivity('rapid')}>
                  <Sparkles size={15} /> نشاط سريع
                </Button>
              )}
            </div>
          </Card>
        </motion.div>

        {result.wrong.length > 0 && (
          <Card variant="elevated" className="p-5 space-y-3" hover={false}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold text-content flex items-center gap-2"><BookmarkPlus size={18} className="text-brand" /> مراجعة الأخطاء</h3>
              <span className="text-[11px] text-content-subtle">{result.wrong.length} سؤال</span>
            </div>
            <p className="text-[11px] text-content-muted">حدّد الأسئلة التي تريد حفظها في بنك الأخطاء لمراجعتها لاحقاً.</p>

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
                <BookmarkPlus size={15} /> {savedBank ? 'تم الحفظ' : 'حفظ المحدد في بنك الأخطاء'}
              </Button>
            </div>
          </Card>
        )}

        {result.wrong.length === 0 && (
          <Card variant="elevated" className="p-4 text-center text-sm text-content-muted" hover={false}>
            <span className="inline-flex items-center justify-center gap-2">
              <PartyPopper size={16} className="text-accent" /> لا أخطاء في هذه الجلسة
            </span>
          </Card>
        )}
      </div>
    );
  }

  /* ── شاشة السؤال ──────────────────────────────────────────────────────── */
  const pct = Math.round((index / questions.length) * 100);
  const isLast = index === questions.length - 1;

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={handleBack}><ArrowLeft size={16} /> خروج</Button>
        <div className="flex items-center gap-2">
          {isFree ? (
            <span className="text-[11px] font-bold text-accent bg-accent/10 border border-accent/20 rounded-full px-2.5 py-1">تدريب حر</span>
          ) : isChallenge ? (
            <span className="text-[11px] font-bold text-warn bg-warn/10 border border-warn/20 rounded-full px-2.5 py-1">تحدي المادة</span>
          ) : isDaily ? (
            <span className="text-[11px] font-bold text-brand bg-brand/10 border border-brand/20 rounded-full px-2.5 py-1">التحدي اليومي</span>
          ) : isReview ? (
            <span className="text-[11px] font-bold text-brand bg-brand/10 border border-brand/20 rounded-full px-2.5 py-1">مراجعة</span>
          ) : (
            <span className="flex items-center gap-1 text-danger font-bold text-sm nums">
              <Heart size={15} className="fill-danger" /> {hearts}/{maxHearts}
            </span>
          )}
          <span dir="ltr" className="text-[11px] text-content-subtle nums">{index + 1} / {questions.length}</span>
        </div>
      </div>

      <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
        <motion.div className="h-full bg-brand-gradient rounded-full" animate={{ width: `${pct}%` }} transition={{ duration: 0.3 }} />
      </div>

      <div className="flex items-center gap-2 text-[11px]">
        <span className="font-bold text-brand bg-brand/10 rounded-full px-2.5 py-1">{TYPE_LABEL[question.type] || 'سؤال'}</span>
        <span className="text-content-subtle">{[subject?.ar, session.title].filter(Boolean).join(' · ')}</span>
        {session.partial && <span className="text-warn">· محتوى مبدئي</span>}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={question.id} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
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
                {(question.type === 'tf' && !question.options ? ['صح', 'خطأ'] : question.options).map((opt, i) => {
                  const correctIdx = question.type === 'tf' && !question.options
                    ? (typeof question.answer === 'boolean' ? (question.answer ? 0 : 1) : question.answer)
                    : question.answer;
                  const isCorrect = !!feedback && i === correctIdx;
                  const isWrong = !!feedback && picked === i && i !== correctIdx;
                  return (
                    <motion.button
                      key={i}
                      type="button"
                      disabled={!!feedback}
                      onClick={() => submit(i === correctIdx, i)}
                      whileTap={{ scale: 0.98 }}
                      aria-pressed={picked === i}
                      className={`w-full text-start px-4 py-3 rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 ${
                        isCorrect ? 'bg-accent/10 border-accent text-accent font-semibold'
                          : isWrong ? 'bg-danger/10 border-danger text-danger'
                            : 'border-border text-content hover:bg-surface-soft hover:border-brand/40'
                      }`}
                    >
                      <span className="leading-relaxed">{opt}</span>
                      {isCorrect && <CheckCircle2 size={18} className="shrink-0" />}
                      {isWrong && <XCircle size={18} className="shrink-0" />}
                    </motion.button>
                  );
                })}
              </div>
            )}

            {feedback === 'wrong' && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[11px] text-danger flex items-start gap-1.5 border-t border-border pt-3">
                <Info size={14} className="shrink-0 mt-0.5" />
                الإجابة الصحيحة ظاهرة بالأخضر — الشرح الكامل في مراجعة نهاية الجلسة.
              </motion.p>
            )}
          </Card>
        </motion.div>
      </AnimatePresence>

      <div className="flex items-center justify-between text-[11px] text-content-subtle">
        <span>
          {isFree ? 'بدون قلوب وبدون XP'
            : isChallenge ? 'النجاح 80% · بلا قلوب · مكافأة أول اجتياز'
              : isDaily ? '10 أسئلة · مرة واحدة يومياً · بلا مضاعفة XP'
                : isReview ? 'مراجعة متباعدة · بلا قلوب'
                  : 'النجاح 60% · قلب لكل خطأ'}
        </span>
        {isLast && <span className="inline-flex items-center gap-1 text-brand font-semibold"><Sparkles size={13} /> آخر سؤال</span>}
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
