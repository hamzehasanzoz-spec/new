import { useState, useEffect, useRef, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { saveManyWrongAnswers } from '../../lib/wrongAnswers';
import { logActivity } from '../../lib/streak';
import { toast, confirmDialog } from '../../lib/toast';
import { coachMascotAPI } from '../../components/FloatingCoachPro';
import { friendlyError } from '../../lib/friendlyError';
import { track } from '../../lib/analytics';
import { getProgress } from '../learn/progress';
import { getReviewCards } from '../learn/srs';
import { examReadiness } from '../learn/insights';
import { getExamHistory, getExamSummary, saveExamResult } from '../learn/examHistory';
import {
  EXAM_PRESETS,
  buildBatchPlan,
  buildSubjectReport,
  scoreExam,
  buildRetryQuestions,
} from './examUtils';

/**
 * منطق شاشة محاكاة الامتحان: إعداد القوائم، توليد الدفعات، المؤقت،
 * الإجابات والتحديد، التسليم والحفظ المحلي، وإعادة المحاولة على الأخطاء.
 */
export function useExam({ profile, setActiveWork }) {
  const [stage, setStage] = useState('setup');
  const [error, setError] = useState(null);
  // خطأ تحميل القوائم منفصل عن خطأ توليد الامتحان: لكلٍّ سببه وإجراؤه.
  const [setupError, setSetupError] = useState(null);
  const [subjectError, setSubjectError] = useState('');

  const [subject, setSubject] = useState('');
  const [subjectsList, setSubjectsList] = useState([]);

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
  const autoSubmittingRef = useRef(false);
  const handleAutoSubmitRef = useRef(null);
  const [result, setResult] = useState(null);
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
  const subjectReport = useMemo(() => buildSubjectReport(history), [history]);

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
    const plan = buildBatchPlan(total);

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
  };

  const toggleFlag = () => {
    setFlagged(prev => {
      const copy = [...prev];
      copy[currentQ] = !copy[currentQ];
      return copy;
    });
  };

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
  // المؤقت يعمل عبر مؤثرات لا داخل مُحدِّث الحالة، ويستدعي أحدث نسخة من التسليم
  // حتى تُحتسب كل الإجابات التي أضافها الطالب بعد بدء العدّ.
  handleAutoSubmitRef.current = handleAutoSubmit;

  const finishExam = async () => {
    clearInterval(timerRef.current);

    const score = scoreExam(questions, answers);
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

  useEffect(() => {
    if (stage !== 'running' || timeLeft <= 0) return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [stage, timeLeft > 0]);

  useEffect(() => {
    if (stage !== 'running') {
      autoSubmittingRef.current = false;
      return;
    }
    if (timeLeft === 0 && !autoSubmittingRef.current) {
      autoSubmittingRef.current = true;
      handleAutoSubmitRef.current?.();
    }
  }, [stage, timeLeft]);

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
    const retryQuestions = buildRetryQuestions(result?.wrong);
    if (!retryQuestions.length) return;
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

  return {
    stage,
    error,
    setupError,
    subjectError,
    setSubjectError,
    subject,
    setSubject,
    subjectsList,
    loading,
    professors,
    selectedProf,
    setSelectedProf,
    presetIndex,
    setPresetIndex,
    useFiles,
    setUseFiles,
    questions,
    answers,
    flagged,
    currentQ,
    timeLeft,
    totalTime,
    targetCount,
    batches,
    result,
    history,
    summary,
    readiness,
    subjectReport,
    handleStart,
    handleAnswer,
    toggleFlag,
    next,
    prev,
    handlePause,
    handleResume,
    handleSubmit,
    handleReset,
    startRetryWrong,
  };
}
