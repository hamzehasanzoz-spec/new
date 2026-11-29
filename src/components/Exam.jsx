import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useIsMobile } from '../hooks/useMediaQuery';
import { saveManyWrongAnswers } from '../lib/wrongAnswers';
import { logActivity } from '../lib/streak';
import { exportExamPDF } from '../lib/pdfExport';
import Card from './ui/Card';
import Button from './ui/Button';
import Input from './ui/Input';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import Skeleton from './ui/Skeleton';
import { 
  Clock, AlertCircle, CheckCircle2, X, Flag, RefreshCcw, 
  Mail, Play, Pause, TrendingUp, ChevronRight, ChevronLeft 
} from 'lucide-react';
import { coachMascotAPI } from './FloatingCoachPro';

const EXAM_PRESETS = [
  { label: 'قصير', sub: '30 سؤال - 45 د', numQuestions: 30, minutes: 45 },
  { label: 'متوسط', sub: '50 سؤال - 75 د', numQuestions: 50, minutes: 75 },
  { label: 'كامل', sub: '100 سؤال - 150 د', numQuestions: 100, minutes: 150 },
];

const BATCH_SIZE = 10;

export default function Exam({ profile, session, setActiveWork }) {
  const isMobile = useIsMobile();
  const [stage, setStage] = useState('setup');
  const [error, setError] = useState(null);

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
  const [loading, setLoading] = useState(false);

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
        const { data: subData } = await supabase
          .from('subjects')
          .select('*')
          .eq('faculty_slug', profile.faculty_slug)
          .order('name');
        if (subData && subData.length > 0) {
          setSubjectsList(subData);
          setSubject(subData[0].name);
        }

        const { data: profData } = await supabase
          .from('professors')
          .select('*, professor_styles(*)')
          .eq('faculty_slug', profile.faculty_slug);
        if (profData) {
          setProfessors(profData.filter(p => p.professor_styles && p.professor_styles.length > 0));
        }
      } catch (err) {
        setError('فشل تحميل المواد والأساتذة');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [profile?.faculty_slug]);

  const generateBatch = async (count, exclude) => {
    const { data: { session: freshSession } } = await supabase.auth.getSession();
    if (!freshSession?.access_token) throw new Error('انتهت الجلسة');

    const activeSubject = isCustomSubject ? customSubject : subject;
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
      if (setActiveWork) setActiveWork({ type: 'محاكاة امتحان' });
      coachMascotAPI.thinking();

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
      setError(err.message);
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
        coachMascotAPI.happy();
      } else {
        coachMascotAPI.sad();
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
      if (!confirm('بعض الأسئلة لا تزال قيد التوليد. هل تريد التسليم بالإجابات الحالية؟')) return;
    }

    const unanswered = answers.filter(a => a === -1).length;
    if (unanswered > 0) {
      if (!confirm(`لديك ${unanswered} سؤال غير مُجاب. تسليم الامتحان؟`)) return;
    }
    await finishExam();
  };

  const handleAutoSubmit = async () => {
    alert('⏰ انتهى الوقت! سيتم تسليم الامتحان تلقائيًا.');
    await finishExam();
  };

  const finishExam = async () => {
    clearInterval(timerRef.current);

    const score = questions.reduce((acc, q, i) =>
      acc + (answers[i] === q.correct ? 1 : 0), 0
    );
    const total = questions.length;
    const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
    const timeUsed = totalTime - timeLeft;

    if (percentage >= 80) {
      coachMascotAPI.celebrate();
    } else if (percentage >= 60) {
      coachMascotAPI.happy();
    } else {
      coachMascotAPI.sad();
    }

    try {
      const wrongOnes = questions
        .map((q, i) => ({ q, i, userAns: answers[i] }))
        .filter(({ q, i }) => answers[i] !== q.correct)
        .map(({ q, i, userAns }) => ({
          question: q.q,
          options: q.options,
          correctIndex: q.correct,
          userAnswerIndex: userAns,
          explanation: q.explanation,
        }));

      if (wrongOnes.length > 0) {
        const { data: { session: freshSession } } = await supabase.auth.getSession();
        if (freshSession?.user?.id) {
          await saveManyWrongAnswers(freshSession.user.id, wrongOnes, subject, 'محاكاة امتحان');
        }
      }
    } catch (err) {
      console.error('فشل حفظ الأخطاء:', err);
    }

    setResult({ score, total, percentage, timeUsed });
    setStage('results');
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

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto pb-10" dir="rtl">
        <Card variant="elevated" className="p-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center animate-spin">
              <Clock size={20} className="text-brand" />
            </div>
            <h2 className="text-xl font-bold text-content">تحضير الامتحان...</h2>
          </div>
          <Skeleton variant="text" count={3} className="mx-auto max-w-md" />
        </Card>
      </div>
    );
  }

  if (stage === 'setup') {
    return (
      <div className="max-w-4xl mx-auto pb-12 space-y-6" dir="rtl">
        {/* Header */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <h1 className="text-2xl font-bold text-content mb-1">محاكاة الامتحان الحقيقي</h1>
            <p className="text-sm text-content-muted">امتحان كامل بمؤقت — الأسئلة تُولّد على دفعات لتوفير وقت الانتظار.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setActiveWork(null)}>
            <RefreshCcw size={16} />{' إعادة تعيين'}
          </Button>
        </div>

        <Card variant="elevated" className="p-6">
          <div className="space-y-6">
            <div>
              <Input
                label="المادة الدراسية"
                value={isCustomSubject ? customSubject : subject}
                onChange={e => {
                  if (e.target.value === 'custom') {
                    setIsCustomSubject(true);
                  } else {
                    setIsCustomSubject(false);
                    setSubject(e.target.value);
                  }
                }}
                placeholder="اختر أو اكتب اسم المادة..."
                error={error}
              />
              {isCustomSubject && (
                <Input
                  label="اسم المادة المخصص"
                  value={customSubject}
                  onChange={e => setCustomSubject(e.target.value)}
                  placeholder="مثال: الطب النووي"
                />
              )}
            </div>

            <div>
              <label className="text-xs font-semibold text-content-muted mb-2 block">حجم الامتحان</label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {EXAM_PRESETS.map((p, i) => {
                  const active = presetIndex === i;
                  return (
                    <Button
                      key={i}
                      variant={active ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => setPresetIndex(i)}
                      className="text-right justify-between py-4"
                    >
                      <div>
                        <div className="font-semibold text-sm">{p.label}</div>
                        <div className="text-xs text-content-muted mt-0.5">{p.sub}</div>
                      </div>
                      <div className={`text-xs ${active ? 'text-brand' : 'text-content-subtle'}`}>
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

            <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-soft border border-border cursor-pointer hover:border-brand/50 transition-all duration-300 group">
              <input
                type="checkbox"
                checked={useFiles}
                onChange={e => setUseFiles(e.target.checked)}
                className="w-4 h-4 accent-brand cursor-pointer"
              />
              <span className="text-sm text-content group-hover:text-brand transition-colors">
                استخدم ملفاتي المرفوعة كمصدر أساسي
              </span>
            </div>

            <div className="bg-brand/5 border border-brand/20 rounded-xl p-4">
              <div className="flex items-start gap-2 mb-2">
                <TrendingUp size={16} className="text-brand mt-0.5" />
                <span className="font-semibold text-xs text-content uppercase">نصيحة:</span>
              </div>
              <ul className="text-xs text-content-muted space-y-1 list-disc pr-4">
                <li>الدفعة الأولى (10 أسئلة) جاهزة خلال ~15 ثانية</li>
                <li>ابدأ الإجابة فورًا بينما تُولّد البقية في الخلفية</li>
                <li>الأسئلة الجديدة تُضاف تلقائيًا أثناء تقدمك</li>
              </ul>
            </div>

            {error && (
              <ErrorState 
                error={error} 
                title="فشل بدء الامتحان"
                onRetry={() => setError(null)}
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
        </Card>
      </div>
    );
  }

  if (stage === 'paused') {
    return (
      <div className="max-w-md mx-auto pb-20 text-center" dir="rtl">
        <Card variant="elevated" className="p-8">
          <div className="text-6xl mb-6">⏸️</div>
          <h2 className="text-2xl font-bold text-content mb-2">الامتحان متوقف</h2>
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
        </Card>
      </div>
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
      <div className="max-w-5xl mx-auto pb-12 space-y-6" dir="rtl">
        {/* Timer & Controls Header */}
        <Card variant="outlined" className="p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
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
        </Card>

        {/* Question Card */}
        <Card variant="elevated" className="p-6 min-h-[500px] flex flex-col">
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
            {q?.q || 'جاري تحميل السؤال...'}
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
              <p className="text-xs text-warn font-medium">جاري تحميل المزيد من الأسئلة...</p>
            </div>
          )}
        </Card>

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
      </div>
    );
  }

  if (stage === 'results') {
    const percentage = result.percentage;
    const performance = percentage >= 80 ? 'ممتاز' : percentage >= 60 ? 'جيد' : 'يحتاج مراجعة';
    const performanceColor = percentage >= 80 ? 'text-emerald-600 bg-emerald-50/50' : percentage >= 60 ? 'text-amber-600 bg-amber-50/50' : 'text-red-600 bg-red-50/50';

    return (
      <div className="max-w-2xl mx-auto pb-12 text-center" dir="rtl">
        <Card variant="elevated" className="p-8">
          <div className="flex flex-col items-center justify-center">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 ${performanceColor}`}>
              <TrendingUp size={32} />
            </div>
            
            <h2 className="text-2xl font-bold text-content mb-2">انتهى الامتحان!</h2>
            <div className="text-6xl font-black text-brand mb-2 tabular-nums">{percentage}%</div>
            <p className="text-lg text-content-muted mb-8">
              {percentage >= 80 ? 'أداء متميز! لقد أتقنت هذه المادة' : 
              percentage >= 60 ? 'أداء جيد، يمكنك تحسينه أكثر' : 'يحتاج إلى مراجعة إضافية للمادة'}
            </p>

            <div className="grid grid-cols-2 gap-4 mb-8 text-left">
              <div className="p-4 rounded-xl bg-surface-soft border border-border">
                <div className="text-xs text-content-muted uppercase">الصحيح</div>
                <div className="text-2xl font-bold text-emerald-600">{result.score}</div>
              </div>
              <div className="p-4 rounded-xl bg-surface-soft border border-border">
                <div className="text-xs text-content-muted uppercase">الخطأ</div>
                <div className="text-2xl font-bold text-red-600">{result.total - result.score}</div>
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

            <div className="flex gap-3 justify-center">
              <Button variant="outline" onClick={handleReset} className="px-8">
                امتحان جديد
              </Button>
              <Button variant="primary" onClick={() => setActiveWork(null)} className="px-8">
                العودة للوحة
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return null;
}