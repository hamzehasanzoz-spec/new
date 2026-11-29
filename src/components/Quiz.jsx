import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { saveManyWrongAnswers } from '../lib/wrongAnswers';
import { logActivity } from '../lib/streak';
import { exportQuizPDF } from '../lib/pdfExport';
import Card from './ui/Card';
import Button from './ui/Button';
import Input from './ui/Input';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import Skeleton from './ui/Skeleton';
import { 
  Target, BookOpen, Clock, AlertCircle, CheckCircle2, X, 
  RefreshCcw, TrendingUp, Mail, FileText 
} from 'lucide-react';
import { coachMascotAPI } from './FloatingCoachPro';

const DIFFICULTIES = ['سهل', 'متوسط', 'صعب'];
const NUM_OPTIONS = [5, 10, 15, 20];

export default function Quiz({ profile, setActiveWork }) {
  const [stage, setStage] = useState('setup');
  const [error, setError] = useState(null);

  const [subject, setSubject] = useState('');
  const [subjectsList, setSubjectsList] = useState([]);
  const [isCustomSubject, setIsCustomSubject] = useState(false);
  const [customSubject, setCustomSubject] = useState('');

  const [topic, setTopic] = useState('');
  const [numQuestions, setNumQuestions] = useState(10);
  const [difficulty, setDifficulty] = useState('متوسط');
  const [useFiles, setUseFiles] = useState(true);
  const [professors, setProfessors] = useState([]);
  const [selectedProf, setSelectedProf] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [sourcesUsed, setSourcesUsed] = useState('');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [score, setScore] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [loading, setLoading] = useState(false);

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

  const handleGenerate = async () => {
    setError(null);
    setStage('loading');

    const activeSubject = isCustomSubject ? customSubject : subject;
    if (!activeSubject) {
      setError('الرجاء اختيار أو كتابة اسم المادة');
      setStage('setup');
      return;
    }

    try {
      const { data: { session: freshSession } } = await supabase.auth.getSession();
      if (!freshSession?.access_token) throw new Error('انتهت الجلسة');

      const res = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freshSession.access_token}`,
        },
        body: JSON.stringify({
          subject: activeSubject,
          topic: topic.trim(),
          numQuestions,
          difficulty,
          useFiles,
          professorId: selectedProf?.id || null,
        }),
      });

      if (!res.ok) throw new Error('فشل توليد الاختبار');
      const data = await res.json();

      if (data.success) {
        setQuestions(data.questions || []);
        setSourcesUsed(data.sourcesUsed || '');
        setAnswers(new Array(data.questions?.length || 0).fill(null));
        setCurrentQuestionIndex(0);
        setQuizCompleted(false);
        setScore(0);
        setShowAnswer(false);
        setStage('quiz');
        setActiveWork({ type: 'اختبار ذكي' });
        coachMascotAPI.thinking();
      } else {
        throw new Error(data.error || 'حدث خطأ');
      }
    } catch (err) {
      setError(err.message || 'فشل توليد الاختبار. يرجى إعادة المحاولة.');
      setStage('setup');
    } finally {
      setLoading(false);
    }
  };

  const selectAnswer = (optionIndex) => {
    if (quizCompleted || answers[currentQuestionIndex] !== null) return;
    
    const newAnswers = [...answers];
    newAnswers[currentQuestionIndex] = optionIndex;
    setAnswers(newAnswers);
    setShowAnswer(true);
    
    const currentQuestion = questions[currentQuestionIndex];
    if (currentQuestion && currentQuestion.correctAnswerIndex !== undefined) {
      if (optionIndex === currentQuestion.correctAnswerIndex) {
        coachMascotAPI.happy();
      } else {
        coachMascotAPI.sad();
      }
    }
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setShowAnswer(false);
    } else {
      finishQuiz();
    }
  };

  const finishQuiz = () => {
    let correctCount = 0;
    questions.forEach((q, i) => {
      if (answers[i] === q.correctAnswerIndex) correctCount++;
    });

    const finalScore = Math.round((correctCount / questions.length) * 100);
    setScore(finalScore);
    setQuizCompleted(true);
    setStage('result');

    if (finalScore >= 80) {
      coachMascotAPI.celebrate();
    } else if (finalScore >= 60) {
      coachMascotAPI.happy();
    } else {
      coachMascotAPI.sad();
    }

    // Save wrong answers
    const wrongAnswers = questions
      .map((q, i) => ({ 
        subject: isCustomSubject ? customSubject : subject,
        question: q.question,
        correctAnswer: q.options[q.correctAnswerIndex],
        userAnswer: answers[i] !== null ? q.options[answers[i]] : null,
        isCorrect: answers[i] === q.correctAnswerIndex
      }))
      .filter(w => !w.isCorrect);

    if (wrongAnswers.length > 0) {
      saveManyWrongAnswers(wrongAnswers).catch(() => {});
    }

    logActivity(session?.user?.id, 'quiz').catch(() => {});
  };

  const restartQuiz = () => {
    setStage('setup');
    setQuizCompleted(false);
    setScore(0);
    setCurrentQuestionIndex(0);
    setShowAnswer(false);
    setAnswers([]);
    setQuestions([]);
    setError(null);
    setActiveWork(null);
  };

  const currentQuestion = questions[currentQuestionIndex];
  const isAnswered = answers[currentQuestionIndex] !== null;
  const isCorrect = isAnswered && answers[currentQuestionIndex] === currentQuestion?.correctAnswerIndex;

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto pb-10" dir="rtl">
        <Card variant="elevated" className="p-8 text-center">
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-brand/10 flex items-center justify-center animate-spin">
              <Target size={20} className="text-brand" />
            </div>
            <h2 className="text-xl font-bold text-content">توليد الاختبار...</h2>
          </div>
          <Skeleton variant="text" count={3} className="mx-auto max-w-md" />
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-10 space-y-6" dir="rtl">
      {stage === 'setup' && (
        <>
          {/* Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl font-bold text-content mb-1">اختبارات ذكية</h1>
              <p className="text-sm text-content-muted">ولّد أسئلة من موادك الدراسية واختبر معلوماتك</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveWork(null)}>
              <RefreshCcw size={16} /> إعادة تعيين
            </Button>
          </div>

          <Card variant="elevated" className="p-6">
            <h2 className="text-lg font-bold text-content mb-6">إعداد الاختبار</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Input
                label="المادة الدراسية"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="أدخل اسم المادة..."
                error={error}
              />
              
              <Input
                label="الموضوع (اختياري)"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="مثال: أمراض القلب"
              />
              
              <div className="flex flex-col">
                <label className="text-xs font-semibold text-content-muted mb-2">عدد الأسئلة</label>
                <div className="flex gap-2">
                  {NUM_OPTIONS.map(num => (
                    <Button
                      key={num}
                      variant={numQuestions === num ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => setNumQuestions(num)}
                    >
                      {num}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex flex-col">
                <label className="text-xs font-semibold text-content-muted mb-2">مستوى الصعوبة</label>
                <div className="flex gap-2">
                  {DIFFICULTIES.map(diff => (
                    <Button
                      key={diff}
                      variant={difficulty === diff ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => setDifficulty(diff)}
                    >
                      {diff}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex items-end">
                <Button 
                  variant="primary" 
                  size="lg" 
                  fullWidth 
                  onClick={handleGenerate}
                  disabled={loading}
                  loading={loading}
                >
                  <Target size={18} /> توليد الاختبار
                </Button>
              </div>
            </div>

            {useFiles && professors.length > 0 && (
              <div className="mt-6 p-4 rounded-xl bg-surface-soft border border-border">
                <h3 className="text-sm font-bold text-content mb-3">اختيار أسلوب الأستاذ</h3>
                <div className="flex flex-wrap gap-3">
                  {professors.map(prof => (
                    <Button
                      key={prof.id}
                      variant={selectedProf?.id === prof.id ? 'primary' : 'ghost'}
                      size="sm"
                      onClick={() => setSelectedProf(prof)}
                      className="text-xs"
                    >
                      {prof.professor_name}
                    </Button>
                  ))}
                  <Button
                    variant={selectedProf === null ? 'primary' : 'ghost'}
                    size="sm"
                    onClick={() => setSelectedProf(null)}
                    className="text-xs"
                  >
                    عام
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </>
      )}

      {stage === 'quiz' && (
        <>
          {/* Progress Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-content-muted">
                السؤال {currentQuestionIndex + 1} من {questions.length}
              </span>
            </div>
            <div className="w-full h-2 bg-surface-soft rounded-full overflow-hidden">
              <div 
                className="h-full bg-brand rounded-full transition-all duration-300"
                style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
              />
            </div>
          </div>

          <Card variant="elevated" className="p-6 min-h-[500px]">
            <div className="text-sm text-content-muted mb-4">
              {sourcesUsed && (
                <div className="flex items-center gap-2 mb-2 text-xs">
                  <FileText size={14} className="text-brand" />
                  <span>مصادر: {sourcesUsed}</span>
                </div>
              )}
              {currentQuestion?.topic && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-brand/10 text-brand text-xs font-medium border border-brand/20">
                  {currentQuestion.topic}
                </span>
              )}
            </div>

            <h2 className="text-xl font-bold text-content mb-6 leading-relaxed">
              {currentQuestion?.question || 'جاري تحميل السؤال...'}
            </h2>

            <div className="space-y-3">
              {currentQuestion?.options?.map((option, index) => (
                <Button
                  key={index}
                  variant={getOptionVariant(index)}
                  size="md"
                  fullWidth
                  onClick={() => selectAnswer(index)}
                  disabled={isAnswered || quizCompleted}
                  className="text-right justify-between"
                >
                  <span>{option}</span>
                  {isAnswered && index === currentQuestion.correctAnswerIndex && (
                    <CheckCircle2 size={16} className="text-green-500" />
                  )}
                  {isAnswered && index === answers[currentQuestionIndex] && index !== currentQuestion.correctAnswerIndex && (
                    <X size={16} className="text-red-500" />
                  )}
                </Button>
              ))}
            </div>

            {isAnswered && currentQuestion.explanation && (
              <div className="mt-6 p-4 rounded-xl bg-blue-50/50 border border-blue-100/50">
                <div className="flex items-start gap-2">
                  <Mail size={16} className="text-blue-500 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-blue-600 uppercase mb-1">التفسير</p>
                    <p className="text-sm text-blue-700 leading-relaxed">{currentQuestion.explanation}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 flex justify-end">
              <Button 
                variant="primary" 
                onClick={nextQuestion}
                disabled={!isAnswered || quizCompleted}
                className="px-8"
              >
                {currentQuestionIndex < questions.length - 1 ? 'التالي' : 'إنهاء الاختبار'}
                <ChevronRight size={18} />
              </Button>
            </div>
          </Card>
        </>
      )}

      {stage === 'result' && (
        <Card variant="elevated" className="p-8 text-center">
          <div className="flex flex-col items-center justify-center">
            <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 ${
              score >= 80 ? 'bg-green-100 text-green-600' : 
              score >= 60 ? 'bg-amber-100 text-amber-600' : 'bg-red-100 text-red-600'
            }`}>
              <TrendingUp size={32} />
            </div>
            
            <h2 className="text-3xl font-bold text-content mb-2">انتهى الاختبار!</h2>
            <div className="text-6xl font-black text-brand mb-4 tabular-nums">{score}%</div>
            <p className="text-lg text-content-muted mb-8">
              {score >= 80 ? 'ممتاز! لقد أتقنت هذه المادة' : 
              score >= 60 ? 'جيد، لكن يمكنك تحسين أدائك' : 'يحتاج إلى مراجعة إضافية'}
            </p>

            <div className="flex gap-4 justify-center">
              <Button variant="outline" onClick={restartQuiz} className="px-8">
                اختبار جديد
              </Button>
              <Button variant="primary" onClick={() => setActiveWork(null)} className="px-8">
               返回 إلى اللوحة
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );

  function getOptionVariant(index) {
    if (!isAnswered) return 'ghost';
    if (index === currentQuestion.correctAnswerIndex) return 'success';
    if (index === answers[currentQuestionIndex]) return 'danger';
    return 'ghost';
  }

  function ChevronRight({ size = 18 }) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="9 18 15 12 9 6" />
      </svg>
    );
  }
}