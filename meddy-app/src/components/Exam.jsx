import React, { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { saveManyWrongAnswers } from '../lib/wrongAnswers';
import { logActivity } from '../lib/streak';
import Button from './ui/Button';
import SubjectSelect from './ui/SubjectSelect';
import {
  Page, PageHeader, Panel, Badge,
} from './ui/Page';
import ProgressRing from './ui/ProgressRing';
import Disclosure from './ui/Disclosure';
import { toast, confirmDialog } from '../lib/toast';
import { coachMascotAPI } from './FloatingCoachPro';
import ErrorState from './ui/ErrorState';
import Skeleton from './ui/Skeleton';
import { friendlyError } from '../lib/friendlyError';
import { track } from '../lib/analytics';
import { getProgress } from '../features/learn/progress';
import { getReviewCards } from '../features/learn/srs';
import { examReadiness } from '../features/learn/insights';
import { getExamHistory, getExamSummary, saveExamResult } from '../features/learn/examHistory';
import {
  Clock, AlertCircle, CheckCircle2, X, Flag, RefreshCcw,
  Mail, Play, Pause, TrendingUp, ChevronRight, ChevronLeft,
  ArrowRight, History, RotateCcw, Share2,
} from 'lucide-react';
import ShareCard from './ui/ShareCard';

const EXAM_PRESETS = [
  { label: 'قصير', sub: '30 سؤال - 45 د', numQuestions: 30, minutes: 45 },
  { label: 'متوسط', sub: '50 سؤال - 75 د', numQuestions: 50, minutes: 75 },
  { label: 'كامل', sub: '100 سؤال - 150 د', numQuestions: 100, minutes: 150 },
];

const BATCH_SIZE = 10;

export default function Exam({ profile, session, setActiveWork, switchTab }) {
  const [stage, setStage] = useState('setup');
  const [error, setError] = useState(null);
  // خطأ تحميل القوائم منفصل عن خطأ توليد الامتحان: لكلٍّ سببه وإجراؤه.
  const [setupError, setSetupError] = useState(null);
  const [subjectError, setSubjectError] = useState('');

  const [subject, setSubject] = useState('');
  const [subjectsList, setSubjectsList] = useState([]);
  const [isCustomSubject, setIsCustomSubject] = useState(false);
  const [customSubject, setCustomSubject] = useState('');

  const [presetIndex, setPresetIndex] = useState(0);
  const [useFiles, setUseFiles] = useState(true);
  const [professors, setProfessors] = useState([]);
  const [selectedProf, setSelectedProf] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [flagged, setFlagged] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [targetCount, setTargetCount] = useState(0);
  const [batches, setBatches] = useState([]);
  const timerRef = useRef(null);
  const [result, setResult] = useState(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  // سجل المحاكاة والجاهزية يُعاد حسابها عند كل محاكاة جديدة (examTick).
  const [examTick, setExamTick] = useState(0);
  const history = useMemo(() => getExamHistory(), [examTick]);
  const summary = useMemo(() => getExamSummary(), [examTick]);
  const readiness = useMemo(() => examReadiness({
    attempts: getProgress().attempts,
    cards: getReviewCards(),
    exams: history,
    now: Date.now(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [examTick, history]);

  useEffect(() => {
    if (stage === 'running' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [stage, timeLeft > 0]);

  useEffect(() => {
    const fetchData = async () => {
      if (!profile?.faculty_slug) return;

      setLoading(true);
      try {
        const { data: subData, error: subError } = await supabase
          .from('subjects')
          .select('*')
          .eq('faculty_slug', profile.faculty_slug)
          .order('name');
        if (subError) throw subError;
        if (subData && subData.length > 0) {
          setSubjectsList(subData);
          setSubject(subData[0].name);
        }

        const { data: profData, error: profError } = await supabase
          .from('professors')
          .select('*, professor_styles(*)')
          .eq('faculty_slug', profile.faculty_slug);
        if (profError) throw profError;
        if (profData) {
          setProfessors(profData.filter(p => p.professor_styles && p.professor_styles.length > 0));
        }
      } catch (err) {
        // خطأ تحميل القائمة لا يُصلحه «بدء الامتحان»، فلا نعرض زر إعادة محاولة مضلّلاً.
        setSetupError({ ...friendlyError(err), retryable: false });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [profile?.faculty_slug]);

  const generateBatch = async (count, exclude) => {
    const { data: { session: freshSession } } = await supabase.auth.getSession();
    if (!freshSession?.access_token) throw new Error('انتهت الجلسة');

    const activeSubject = subject;
    if (!activeSubject) throw new Error('الرجاء اختيار أو كتابة اسم المادة');

    const res = await fetch('/api/generate-quiz', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${freshSession.access_token}`,
      },
      body: JSON.stringify({
        subject: activeSubject,
        topic: '',
        numQuestions: count,
        difficulty: 'متوسط',
        useFiles,
        excludeQuestions: exclude,
        professor: selectedProf ? { name: selectedProf.name, ...selectedProf.professor_styles[0] } : null,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error((data.error || `HTTP ${res.status}`) + (data.details ? ` - ${data.details}` : ''));
    if (!data.questions?.length) throw new Error('لم يتم توليد أسئلة');
    return data.questions;
  };

  const handleStart = async () => {
    setError(null);
    setSubjectError('');
    setSetupError(null);
    if (!subject || !subject.trim()) {
      setSubjectError('اختر مادة أو اكتب اسمها أولاً.');
      return;
    }
    setStage('loading');
    const preset = EXAM_PRESETS[presetIndex];
    const total = preset.numQuestions;

    const plan = [];
    let remaining = total;
    while (remaining > 0) {
      plan.push(Math.min(BATCH_SIZE, remaining));
      remaining -= BATCH_SIZE;
    }

    setTargetCount(total);
    setBatches(plan.map((size, i) => ({
      size,
      status: i === 0 ? 'loading' : 'pending',
    })));

    try {
      const first = await generateBatch(plan[0], []);

      setQuestions(first);
      setAnswers(new Array(first.length).fill(-1));
      setFlagged(new Array(first.length).fill(false));
      setCurrentQ(0);
      setTimeLeft(preset.minutes * 60);
      setTotalTime(preset.minutes * 60);
      setBatches(prev => prev.map((b, i) => i === 0 ? { ...b, status: 'ready' } : b));
      setStage('running');
      track('exam_start', { total, minutes: preset.minutes });
      if (setActiveWork) setActiveWork({ type: 'محاكاة امتحان' });

      let allQuestions = [...first];

      for (let i = 1; i < plan.length; i++) {
        setBatches(prev => prev.map((b, idx) => idx === i ? { ...b, status: 'loading' } : b));

        try {
          const exclude = allQuestions.map(q => q.q);
          const batch = await generateBatch(plan[i], exclude);

          allQuestions = [...allQuestions, ...batch];

          setQuestions(allQuestions);
          setAnswers(prev => [...prev, ...new Array(batch.length).fill(-1)]);
          setFlagged(prev => [...prev, ...new Array(batch.length).fill(false)]);
          setBatches(prev => prev.map((b, idx) => idx === i ? { ...b, status: 'ready' } : b));
        } catch (err) {
          console.error(`فشل الدفعة ${i + 1}:`, err);
          setBatches(prev => prev.map((b, idx) => idx === i ? { ...b, status: 'error' } : b));
        }
      }
    } catch (err) {
      setError(friendlyError(err));
      setStage('setup');
    }
  };

  const handleAnswer = (optIdx) => {
    setAnswers(prev => {
      const copy = [...prev];
      copy[currentQ] = optIdx;
      return copy;
    });
    
    const currentQuestion = questions[currentQ];
    if (currentQuestion && currentQuestion.correct !== undefined) {
      if (optIdx === currentQuestion.correct) {
      } else {
      }
    }
  };

  const toggleFlag = () => {
    setFlagged(prev => {
      const copy = [...prev];
      copy[currentQ] = !copy[currentQ];
      return copy;
    });
  };

  const goTo = (i) => setCurrentQ(i);
  const next = () => setCurrentQ(prev => Math.min(prev + 1, questions.length - 1));
  const prev = () => setCurrentQ(prev => Math.max(prev - 1, 0));

  const handlePause = () => {
    clearInterval(timerRef.current);
    setStage('paused');
  };
  const handleResume = () => setStage('running');

  const handleSubmit = async () => {
    if (batches.some(b => b.status === 'loading' || b.status === 'pending')) {
      if (!(await confirmDialog('بعض الأسئلة لا تزال قيد التوليد. هل تريد التسليم بالإجابات الحالية؟'))) return;
    }

    const unanswered = answers.filter(a => a === -1).length;
    if (unanswered > 0) {
      if (!(await confirmDialog(`لديك ${unanswered} سؤال غير مُجاب. تسليم الامتحان؟`))) return;
    }
    await finishExam();
  };

  const handleAutoSubmit = async () => {
    toast.warning('انتهى الوقت! سيتم تسليم الامتحان تلقائيًا.');
    await finishExam();
  };

  const finishExam = async () => {
    clearInterval(timerRef.current);

    const score = questions.reduce((acc, q, i) =>
      acc + (answers[i] === q.correct ? 1 : 0), 0
    );
    const total = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const timeUsed = Math.max(0, totalTime - timeLeft);
    const answeredCount = answers.filter((a) => a !== -1).length;
    const flaggedCount = flagged.filter(Boolean).length;

    track('exam_complete', {
      score,
      total,
      percentage,
      passed: percentage >= 60,
      minutes: Math.round(timeUsed / 60),
      answered: answeredCount,
    });

    const wrongList = questions
      .map((q, i) => ({ q, i, userAns: answers[i] }))
      .filter(({ q, i }) => answers[i] !== q.correct)
      .map(({ q, i, userAns }) => ({
        question: q.q,
        options: q.options || [],
        correctIndex: q.correct,
        userAnswerIndex: userAns,
        explanation: q.explanation || '',
      }));

    // سجل محلي لجاهزية الامتحان وتقرير المواد/الزمن — لا يعتمد على السحابة.
    if (total > 0) {
      saveExamResult({
        subject: subject || '',
        score,
        total,
        percentage,
        timeUsed,
        answered: answeredCount,
        flagged: flaggedCount,
      });
      setExamTick((v) => v + 1);
    }

    try {
      if (wrongList.length > 0) {
        const { data: { session: freshSession } } = await supabase.auth.getSession();
        if (freshSession?.user?.id) {
          await saveManyWrongAnswers(freshSession.user.id, wrongList, subject, 'محاكاة امتحان');
        }
      }
    } catch (err) {
      console.error('فشل حفظ الأخطاء:', err);
    }

    setResult({ score, total, percentage, timeUsed, answered: answeredCount, wrong: wrongList });
    setStage('results');
    coachMascotAPI.success();
    if (setActiveWork) setActiveWork(null);

    try {
      const { data: { session: s } } = await supabase.auth.getSession();
      if (s?.user?.id) await logActivity(s.user.id, 'exam');
    } catch (err) {
      console.error(err);
    }
  };

  const handleReset = () => {
    clearInterval(timerRef.current);
    if (setActiveWork) setActiveWork(null);
    setStage('setup');
    setQuestions([]);
    setAnswers([]);
    setFlagged([]);
    setCurrentQ(0);
    setResult(null);
    setError(null);
    setBatches([]);
    setTargetCount(0);
  };

  /** إعادة المحاولة على أسئلة الامتحان التي أُخطئ فيها فقط، بمؤقت جديد. */
  const startRetryWrong = () => {
    const wrong = result?.wrong || [];
    if (!wrong.length) return;
    const retryQuestions = wrong.map((w) => ({
      q: w.question,
      options: w.options || [],
      correct: w.correctIndex,
      explanation: w.explanation || '',
    }));
    const count = retryQuestions.length;
    const seconds = Math.max(5, count) * 60;
    clearInterval(timerRef.current);
    setQuestions(retryQuestions);
    setAnswers(new Array(count).fill(-1));
    setFlagged(new Array(count).fill(false));
    setCurrentQ(0);
    setTotalTime(seconds);
    setTimeLeft(seconds);
    setTargetCount(count);
    setBatches([{ size: count, status: 'ready' }]);
    setResult(null);
    setError(null);
    setStage('running');
    track('exam_retry_start', { count });
    if (setActiveWork) setActiveWork({ type: 'مراجعة أخطاء الامتحان' });
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatDate = (iso) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return `${d.getDate()}/${d.getMonth() + 1}`;
  };

  /** تقرير المواد والزمن من سجل المحاكاة: متوسط النتيجة والوقت لكل مادة. */
  const subjectReport = (() => {
    const map = new Map();
    for (const exam of history) {
      const name = exam.subject || 'عام';
      const cur = map.get(name) || { subject: name, count: 0, pctSum: 0, timeSum: 0 };
      cur.count += 1;
      cur.pctSum += exam.percentage;
      cur.timeSum += exam.timeUsed;
      map.set(name, cur);
    }
    return [...map.values()]
      .map((row) => ({
        subject: row.subject,
        count: row.count,
        average: Math.round(row.pctSum / row.count),
        minutes: Math.max(1, Math.round(row.timeSum / row.count / 60)),
      }))
      .sort((a, b) => b.count - a.count || a.average - b.average)
      .slice(0, 4);
  })();

  if (loading) {
    return (
      <Page width="narrow">
        <Panel className="p-8 text-center">
          <div className="mb-6 flex items-center justify-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand/10">
              <Clock size={20} className="animate-spin text-brand" />
            </div>
            <h1 className="text-xl font-bold text-content">تحضير الامتحان...</h1>
          </div>
          <Skeleton variant="text" count={3} className="mx-auto max-w-md" />
        </Panel>
      </Page>
    );
  }

  if (stage === 'setup') {
    return (
      <Page>
        <PageHeader
          title="محاكاة الامتحان الحقيقي"
          description="امتحان كامل بمؤقت — تبدأ الأسئلة خلال ~15 ثانية."
          actions={switchTab ? (
            <Button variant="outline" size="sm" onClick={() => switchTab('dashboard')}>
              <ArrowRight size={16} /> الرئيسية
            </Button>
          ) : undefined}
        />

        {/* ── مركز الامتحان: الجاهزية قبل البدء ─────────────────────────────── */}
        <Panel className="p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ProgressRing value={readiness.score} size={64} stroke={7} label={`جاهزية الامتحان ${readiness.score}%`}>
                <span className="nums text-sm font-bold text-content">{readiness.score}%</span>
              </ProgressRing>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-content">جاهزيتك للامتحان</h2>
                  <Badge tone={readiness.tone}>{readiness.label}</Badge>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-content-muted">
                  {readiness.hasData
                    ? readiness.reasons.join(' · ')
                    : 'أكمل جلسة تدريب أو محاكاة واحدة لتُحسب جاهزيتك.'}
                </p>
              </div>
            </div>
            {readiness.hasData && (
              <div className="grid shrink-0 grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border border-border bg-surface-soft/60 px-2.5 py-2">
                  <div className="nums text-sm font-bold text-content">
                    {readiness.accuracy !== null ? `${readiness.accuracy}%` : '—'}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-tight text-content-subtle">دقة 30 يوماً</div>
                </div>
                <div className="rounded-lg border border-border bg-surface-soft/60 px-2.5 py-2">
                  <div className="nums text-sm font-bold text-content">
                    {readiness.examScore !== null ? `${readiness.examScore}%` : '—'}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-tight text-content-subtle">متوسط المحاكاة</div>
                </div>
                <div className="rounded-lg border border-border bg-surface-soft/60 px-2.5 py-2">
                  <div className="nums text-sm font-bold text-content">
                    {readiness.reviewHealth !== null ? `${readiness.reviewHealth}%` : '—'}
                  </div>
                  <div className="mt-0.5 text-[10px] leading-tight text-content-subtle">صحة المراجعة</div>
                </div>
              </div>
            )}
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <div className="space-y-6">
            <div>
              <SubjectSelect
                subjectsList={subjectsList}
                value={subject}
                onChange={(val) => { setSubject(val); if (val.trim()) setSubjectError(''); }}
                error={subjectError}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-content-muted mb-2 block">حجم الامتحان</label>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {EXAM_PRESETS.map((p, i) => {
                  const active = presetIndex === i;
                  return (
                    <Button
                      key={i}
                      variant={active ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => setPresetIndex(i)}
                      className="justify-center px-2 py-3 sm:justify-between sm:px-4 sm:py-4"
                    >
                      <div className="text-center sm:text-right">
                        <div className="font-semibold text-sm">{p.label}</div>
                        <div className={`mt-0.5 text-[11px] sm:text-xs ${active ? 'text-white/90' : 'text-content-muted'}`}>{p.sub}</div>
                      </div>
                      <div className={`hidden text-xs sm:block ${active ? 'text-white/90' : 'text-content-subtle'}`}>
                        {Math.ceil(p.numQuestions / BATCH_SIZE)} دفعات
                      </div>
                    </Button>
                  );
                })}
              </div>
            </div>

            {professors.length > 0 && (
              <div>
                <label className="text-xs font-semibold text-content-muted mb-2 block">شخصية الدكتور (اختياري)</label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={selectedProf === null ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setSelectedProf(null)}
                  >
                    عام
                  </Button>
                  {professors.map(prof => (
                    <Button
                      key={prof.id}
                      variant={selectedProf?.id === prof.id ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => setSelectedProf(prof)}
                    >
                      د. {prof.name}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <label className="flex items-center gap-3 p-3 rounded-xl bg-surface-soft border border-border cursor-pointer hover:border-brand/50 transition-all duration-300 group">
              <input
                type="checkbox"
                checked={useFiles}
                onChange={e => setUseFiles(e.target.checked)}
                className="w-4 h-4 accent-brand cursor-pointer"
              />
              <span className="text-sm text-content group-hover:text-brand transition-colors">
                استخدم ملفاتي المرفوعة كمصدر أساسي
              </span>
            </label>

            {setupError && (
              <ErrorState
                error={setupError.message}
                title={setupError.title}
                className="max-w-none"
                variant="compact"
              />
            )}

            {error && (
              <ErrorState 
                error={error.message} 
                title={error.title}
                onRetry={error.retryable ? handleStart : undefined}
                className="mt-4 max-w-none"
                variant="compact"
              />
            )}

            <Button 
              variant="primary" 
              size="lg" 
              fullWidth 
              onClick={handleStart}
              disabled={loading}
              loading={loading}
              className="px-8"
            >
              <Play size={18} />{' بدء الامتحان'}
            </Button>
          </div>
        </Panel>

        {/* ── سجل المحاكاة وتقرير المواد/الزمن ────────────────────────────── */}
        <Disclosure
          icon={History}
          title="سجل المحاكاة"
          description={summary.count
            ? `${summary.count} محاكاة · متوسط ${summary.average}% · أفضل ${summary.best?.percentage}%`
            : 'لم تخض محاكاة بعد — نتيجتك الأولى ستظهر هنا'}
        >
          {history.length === 0 ? (
            <p className="text-sm text-content-muted">
              ابدأ محاكاة قصيرة أعلاه، وسنحفظ نتيجتك ووقتك هنا لمتابعة تحسّنك.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
                  <div className="nums text-lg font-bold text-content">{summary.count}</div>
                  <div className="text-[10px] text-content-subtle">محاكاة</div>
                </div>
                <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
                  <div className="nums text-lg font-bold text-brand-ink">{summary.average}%</div>
                  <div className="text-[10px] text-content-subtle">متوسط النتيجة</div>
                </div>
                <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
                  <div className="nums text-lg font-bold text-success-ink">{summary.best?.percentage}%</div>
                  <div className="text-[10px] text-content-subtle">أفضل نتيجة</div>
                </div>
                <div className="rounded-lg border border-border bg-surface-soft/60 px-3 py-2">
                  <div className="nums text-lg font-bold text-content">{formatTime(summary.last?.timeUsed || 0)}</div>
                  <div className="text-[10px] text-content-subtle">زمن آخر محاكاة</div>
                </div>
              </div>

              <ol className="divide-y divide-border/60" aria-label="آخر المحاكاة">
                {history.slice(-4).reverse().map((ex, idx) => (
                  <li key={`${ex.at}-${idx}`} className="flex items-center justify-between gap-3 py-2 text-xs">
                    <span className="min-w-0 truncate text-content">
                      {ex.subject || 'عام'}
                      <span className="text-content-subtle"> · {formatDate(ex.at)}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="nums text-content-subtle">{formatTime(ex.timeUsed)}</span>
                      <span className={`nums w-11 text-left font-bold ${
                        ex.percentage >= 80 ? 'text-success-ink' : ex.percentage >= 60 ? 'text-warn-ink' : 'text-danger-ink'
                      }`}>
                        {ex.percentage}%
                      </span>
                    </span>
                  </li>
                ))}
              </ol>

              {subjectReport.length > 0 && (
                <div>
                  <h2 className="mb-2 text-xs font-bold text-content">تقرير المواد والزمن</h2>
                  <ul className="space-y-1.5">
                    {subjectReport.map((row) => (
                      <li
                        key={row.subject}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border/70 bg-surface-soft/50 px-3 py-2 text-xs"
                      >
                        <span className="min-w-0 truncate text-content">{row.subject}</span>
                        <span className="nums shrink-0 text-content-muted">
                          {row.count} محاولة · {row.minutes} د ·{' '}
                          <span className="font-bold text-content">{row.average}%</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Disclosure>
      </Page>
    );
  }

  if (stage === 'paused') {
    return (
      <Page width="narrow">
        <Panel className="p-8 text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface-soft text-brand">
            <Pause size={30} />
          </div>
          <h1 className="text-2xl font-bold text-content mb-2">الامتحان متوقف</h1>
          <p className="text-content-muted text-sm mb-8">
            الوقت المتبقي: <span className="font-mono font-bold text-brand">{formatTime(timeLeft)}</span>
          </p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={handleReset} className="px-6">
              إلغاء
            </Button>
            <Button variant="primary" onClick={handleResume} className="px-8">
              <Play size={18} />{' استئناف'}
            </Button>
          </div>
        </Panel>
      </Page>
    );
  }

  if (stage === 'running') {
    const q = questions[currentQ];
    const answered = answers.filter(a => a !== -1).length;
    const timePercent = (timeLeft / totalTime) * 100;
    const timeColorClass = timePercent < 20 ? 'text-danger bg-danger/10 border-danger/20'
      : timePercent < 50 ? 'text-warn bg-warn/10 border-warn/20'
      : 'text-success bg-success/10 border-success/20';

    const allReady = batches.every(b => b.status === 'ready' || b.status === 'error');
    const loadingBatch = batches.find(b => b.status === 'loading');
    const isLastQuestion = currentQ === questions.length - 1;
    const waitingForMore = isLastQuestion && !allReady;

    return (
      <Page width="wide">
        {/* عنوان الصفحة لقارئ الشاشة: أثناء الامتحان يبقى السؤال h2 تحته */}
        <h1 className="sr-only">محاكاة الامتحان</h1>
        {/* Timer & Controls Header */}
        <Panel className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`font-mono text-2xl font-bold px-5 py-2 rounded-2xl tabular-nums ${timeColorClass}`}>
              {formatTime(timeLeft)}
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
        <Panel className="p-5 sm:p-6 min-h-[500px] flex flex-col">
          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden mb-6">
            <div 
              className="h-full bg-brand rounded-full transition-all duration-300"
              style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }}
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

          <h2 className="text-xl font-bold text-content mb-6 leading-relaxed">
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
              onClick={next} 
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

        {/* Batch Status */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {batches.map((batch, idx) => (
            <div 
              key={idx}
              className={`px-3 py-2 rounded-lg text-xs font-medium text-center transition-all duration-300 ${
                batch.status === 'ready' 
                  ? 'bg-emerald-50/50 text-emerald-600 border border-emerald-100' 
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

        {batches.some((batch) => batch.status === 'error') && (
          <p className="text-xs text-danger text-center">
            تعذّر تحميل بعض الأسئلة؛ سيستمر الامتحان بعدد أقل. أعد المحاولة لاحقاً للحصول على العدد كاملاً.
          </p>
        )}
      </Page>
    );
  }

  if (stage === 'results') {
    const percentage = result.percentage;
    const performance = percentage >= 80 ? 'ممتاز' : percentage >= 60 ? 'جيد' : 'يحتاج مراجعة';
    const performanceColor = percentage >= 80 ? 'text-accent bg-accent/10' : percentage >= 60 ? 'text-warn bg-warn/10' : 'text-danger bg-danger/10';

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
              {percentage >= 80 ? 'أداء متميز! لقد أتقنت هذه المادة' : 
              percentage >= 60 ? 'أداء جيد، يمكنك تحسينه أكثر' : 'يحتاج إلى مراجعة إضافية للمادة'}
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
                <div className="text-2xl font-bold text-content">{formatTime(result.timeUsed)}</div>
              </div>
              <div className="p-4 rounded-xl bg-surface-soft border border-border">
                <div className="text-xs text-content-muted uppercase">الأداء</div>
                <div className="text-2xl font-bold">{performance}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 justify-center">
              {result.wrong?.length > 0 && (
                <Button variant="primary" onClick={startRetryWrong} className="px-8">
                  <RotateCcw size={16} /> أعد المحاولة على الأخطاء ({result.wrong.length})
                </Button>
              )}
              <Button
                variant={result.wrong?.length > 0 ? 'outline' : 'primary'}
                onClick={handleReset}
                className="px-8"
              >
                امتحان جديد
              </Button>
              <Button
                variant="outline"
                onClick={() => (switchTab ? switchTab('dashboard') : setActiveWork(null))}
                className="px-8"
              >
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
            { label: 'الوقت', value: formatTime(result.timeUsed) },
            { label: 'الأداء', value: performance },
          ]}
        />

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

  return null;
}