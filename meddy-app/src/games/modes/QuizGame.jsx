import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Clock, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { getQuestions } from '../data/questionBank';
import { facultyToTrack } from '../lib/track';
import { saveGameResult } from '../lib/store';
import { toast } from '../../lib/toast';
import { coachMascotAPI } from '../../components/FloatingCoachPro';

/** لعبة أسئلة (rapid = مؤقّت 15ث، cases = بلا مؤقّت) */
export default function QuizGame({ modeId, session, profile, onBack }) {
  const userId = session?.user?.id;
  const track = facultyToTrack(profile);
  const isRapid = modeId === 'rapid';
  const questions = useMemo(() => getQuestions(track, modeId) || [], [track, modeId]);
  const PER_Q = 15;

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(PER_Q);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (isRapid && !finished && selected === null) {
      if (timeLeft <= 0) { commit(null); return; }
      const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
      return () => clearTimeout(id);
    }
  }, [timeLeft, selected, finished, isRapid]);

  const commit = (choice) => {
    const q = questions[index];
    const correct = choice === q.answer;
    const next = [...answers, { id: q.id, choice, correct }];
    setAnswers(next);
    setSelected(choice);
    setTimeout(() => {
      if (index + 1 >= questions.length) {
        finish(next);
      } else {
        setIndex(index + 1);
        setSelected(null);
        setTimeLeft(PER_Q);
      }
    }, correct || choice === null ? 700 : 1400);
  };

  const finish = async (finalAnswers) => {
    setFinished(true);
    const score = finalAnswers.filter((a) => a.correct).length;
    const xp = score * 10;
    await saveGameResult(userId, { mode: modeId, score, maxScore: questions.length, xp });
    coachMascotAPI.celebrate();
    toast.success('تم حفظ النتيجة');
  };

  const restart = () => {
    setIndex(0); setSelected(null); setAnswers([]); setTimeLeft(PER_Q); setFinished(false);
  };

  if (questions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto" dir="rtl">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <Card variant="elevated" className="p-8 text-center mt-4 text-content-muted">لا توجد أسئلة لهذا المسار بعد.</Card>
      </div>
    );
  }

  if (finished) {
    const score = answers.filter((a) => a.correct).length;
    const pct = Math.round((score / questions.length) * 100);
    return (
      <div className="max-w-2xl mx-auto space-y-5" dir="rtl">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <Card variant="elevated" className="p-6 text-center">
          <div className="text-5xl font-extrabold text-brand mb-2">{pct}%</div>
          <p className="text-content-muted">{score} من {questions.length} صحيحة · +{score * 10} XP</p>
        </Card>
        <div className="flex gap-3">
          <Button variant="outline" onClick={restart}><RotateCcw size={16} /> إعادة</Button>
          <Button variant="primary" onClick={onBack}>العودة للألعاب</Button>
        </div>
      </div>
    );
  }

  const q = questions[index];
  return (
    <div className="max-w-2xl mx-auto space-y-4" dir="rtl">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <div className="flex items-center gap-2 text-sm text-content-muted">
          {isRapid && <span className={`inline-flex items-center gap-1 ${timeLeft <= 5 ? 'text-danger font-bold' : ''}`}><Clock size={14} /> {timeLeft}ث</span>}
          <span>{index + 1} / {questions.length}</span>
        </div>
      </div>
      <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden">
        <div className="h-full bg-brand transition-all" style={{ width: `${((index) / questions.length) * 100}%` }} />
      </div>

      <Card variant="elevated" className="p-6 space-y-4">
        <p className="text-base font-semibold text-content leading-relaxed">{q.prompt}</p>
        <div className="space-y-2">
          {q.options.map((opt, i) => {
            const isCorrect = selected !== null && i === q.answer;
            const isWrong = selected === i && i !== q.answer;
            return (
              <button key={i} type="button" disabled={selected !== null} onClick={() => commit(i)}
                className={`w-full text-start px-4 py-3 rounded-xl border text-sm transition-all flex items-center justify-between gap-2 ${
                  isCorrect ? 'bg-accent/10 border-accent text-accent' : isWrong ? 'bg-danger/10 border-danger text-danger' : 'border-border text-content hover:bg-surface'
                }`}>
                <span>{opt}</span>
                {isCorrect && <CheckCircle2 size={16} />}
                {isWrong && <XCircle size={16} />}
              </button>
            );
          })}
        </div>
        {selected !== null && <p className="text-xs text-content-muted leading-relaxed border-t border-border pt-3">{q.explanation}</p>}
      </Card>
    </div>
  );
}