import { useState, useMemo } from 'react';
import { supabase } from '../../lib/supabase';
import { saveManyWrongAnswers } from '../../lib/wrongAnswers';
import { logActivity } from '../../lib/streak';
import { toast, confirmDialog } from '../../lib/toast';
import { coachMascotAPI } from '../../lib/mascotApi';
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
  buildRetryQuestions,
} from './examUtils';
import useExamSetup from './useExamSetup';
import useExamTimer from './useExamTimer';
import useExamRun from './useExamRun';
import { buildInitialBatches, buildWrongList, computeExamMetrics } from './examRunHelpers';

/**
 * منطق شاشة محاكاة الامتحان: إعداد القوائم، توليد الدفعات، المؤقت،
 * الإجابات والتحديد، التسليم والحفظ المحلي، وإعادة المحاولة على الأخطاء.
 */
export function useExam({ profile, setActiveWork }) {
  const {
    loading, setupError, setSetupError, subjectError, setSubjectError,
    subject, setSubject, subjectsList, professors, selectedProf, setSelectedProf,
    presetIndex, setPresetIndex, useFiles, setUseFiles, generateBatch,
  } = useExamSetup({ profile });

  const [stage, setStage] = useState('setup');
  const [error, setError] = useState(null);
  // جيل المحاكاة الحالي: يمنع اكتمال توليد قديم من مسح حالة الماسكوت بعد التسليم/الإعادة.
  const { beginRun, isCurrentRun, invalidateRun } = useExamRun();

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [flagged, setFlagged] = useState([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [targetCount, setTargetCount] = useState(0);
  const [batches, setBatches] = useState([]);
  const [result, setResult] = useState(null);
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

  // المؤقت يعمل عبر مؤثرات لا داخل مُحدِّث الحالة، ويستدعي أحدث نسخة من التسليم
  // حتى تُحتسب كل الإجابات التي أضافها الطالب بعد بدء العدّ.
  const timerRef = useExamTimer({
    stage,
    timeLeft,
    setTimeLeft,
    handleAutoSubmit: () => handleAutoSubmit(),
  });

  const handleStart = async () => {
    setError(null);
    setSubjectError('');
    setSetupError(null);
    if (!subject || !subject.trim()) {
      setSubjectError('اختر مادة أو اكتب اسمها أولاً.');
      return;
    }
    const runId = beginRun();
    setStage('loading');
    coachMascotAPI.thinking();
    const preset = EXAM_PRESETS[presetIndex];
    const total = preset.numQuestions;
    const plan = buildBatchPlan(total);

    setTargetCount(total);
    setBatches(buildInitialBatches(plan));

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
      if (isCurrentRun(runId)) coachMascotAPI.idle();
    } catch (err) {
      setError(friendlyError(err));
      setStage('setup');
      if (isCurrentRun(runId)) coachMascotAPI.error();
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

  const finishExam = async () => {
    clearInterval(timerRef.current);
    invalidateRun();

    const {
      score, total, percentage, timeUsed, answered: answeredCount,
      flagged: flaggedCount, minutes, passed,
    } = computeExamMetrics({
      questions, answers, flagged, totalTime, timeLeft,
    });

    track('exam_complete', {
      score,
      total,
      percentage,
      passed,
      minutes,
      answered: answeredCount,
    });

    const wrongList = buildWrongList(questions, answers);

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
    if (percentage >= 80) coachMascotAPI.celebrate();
    else if (percentage >= 60) coachMascotAPI.success();
    else coachMascotAPI.sad();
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
    invalidateRun();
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
    coachMascotAPI.idle();
  };

  /** إعادة المحاولة على أسئلة الامتحان التي أُخطئ فيها فقط، بمؤقت جديد. */
  const startRetryWrong = () => {
    const retryQuestions = buildRetryQuestions(result?.wrong);
    if (!retryQuestions.length) return;
    const count = retryQuestions.length;
    const seconds = Math.max(5, count) * 60;
    clearInterval(timerRef.current);
    invalidateRun();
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
    coachMascotAPI.idle();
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
