import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock, CheckCircle2, XCircle, RotateCcw, Sparkles, Puzzle } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { coachMascotAPI } from '../../components/FloatingCoachPro';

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

export default function ActivityPlayer({ activity, subject, onBack }) {
  if (!activity) return null;
  if (activity.type === 'match') {
    return <MatchActivity activity={activity} subject={subject} onBack={onBack} />;
  }
  return <RapidActivity activity={activity} subject={subject} onBack={onBack} />;
}

/* ── Rapid Fire ───────────────────────────────────────────────────────────── */
function RapidActivity({ activity, subject, onBack }) {
  const questions = activity.questions || [];
  const seconds = activity.secondsPerQuestion || 15;

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [timeLeft, setTimeLeft] = useState(seconds);
  const [finished, setFinished] = useState(false);

  const q = questions[index];

  useEffect(() => {
    if (finished || selected !== null) return undefined;
    if (timeLeft <= 0) {
      commit(null);
      return undefined;
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  });

  const finish = (finalAnswers) => {
    setFinished(true);
    coachMascotAPI.celebrate();
    setAnswers(finalAnswers);
  };

  const commit = (choice) => {
    if (selected !== null || !q) return;
    const correct = choice === q.answer;
    const next = [...answers, { qid: q.id, correct, picked: choice }];
    setAnswers(next);
    setSelected(choice);
    if (!correct) coachMascotAPI.error();
    else coachMascotAPI.success();
    setTimeout(() => {
      if (index + 1 >= questions.length) finish(next);
      else {
        setIndex((i) => i + 1);
        setSelected(null);
        setTimeLeft(seconds);
      }
    }, correct ? 650 : 1200);
  };

  const restart = () => {
    setIndex(0);
    setSelected(null);
    setAnswers([]);
    setTimeLeft(seconds);
    setFinished(false);
  };

  if (!questions.length) return null;

  if (finished) {
    const correct = answers.filter((a) => a.correct).length;
    const pct = Math.round((correct / questions.length) * 100);
    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <Card variant="elevated" className="p-6 text-center space-y-3" hover={false}>
          <div className="w-16 h-16 mx-auto rounded-2xl bg-accent/10 text-accent flex items-center justify-center">
            <Sparkles size={30} />
          </div>
          <h2 className="text-2xl font-extrabold text-content">انتهى النشاط!</h2>
          <p className="text-sm text-content-muted">{correct} من {questions.length} إجابة صحيحة</p>
          <div className="text-4xl font-black text-brand nums">{pct}%</div>
          <p className="text-[11px] text-content-subtle">نشاط سريع — لا يمنح XP ولا يستهلك قلوباً.</p>
          <div className="flex gap-2 justify-center pt-1">
            <Button variant="outline" size="sm" onClick={restart}><RotateCcw size={15} /> إعادة</Button>
            <Button variant="primary" size="sm" onClick={onBack}>العودة</Button>
          </div>
        </Card>
      </div>
    );
  }

  const pct = Math.round((index / questions.length) * 100);
  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> خروج</Button>
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 text-sm font-bold nums ${timeLeft <= 5 ? 'text-danger' : 'text-content-muted'}`}>
            <Clock size={14} /> {timeLeft}ث
          </span>
          <span className="text-[11px] text-content-subtle nums">{index + 1} / {questions.length}</span>
        </div>
      </div>

      <div className="h-2 bg-surface-soft rounded-full overflow-hidden">
        <motion.div className="h-full bg-brand-gradient rounded-full" animate={{ width: `${pct}%` }} transition={{ duration: 0.3 }} />
      </div>

      <div className="flex items-center gap-2 text-[11px]">
        <span className="font-bold text-brand bg-brand/10 rounded-full px-2.5 py-1">Rapid Fire</span>
        <span className="text-content-subtle">{subject?.ar}</span>
      </div>

      <Card variant="elevated" className="p-5 space-y-4" hover={false}>
        <p className="text-base font-semibold text-content leading-relaxed">{q.prompt}</p>
        <div className="space-y-2">
          {(q.options || []).map((opt, i) => {
            const isCorrect = selected !== null && i === q.answer;
            const isWrong = selected === i && i !== q.answer;
            return (
              <button
                key={i}
                type="button"
                disabled={selected !== null}
                onClick={() => commit(i)}
                className={`w-full text-start px-4 py-3 rounded-xl border text-sm transition-colors flex items-center justify-between gap-3 ${
                  isCorrect ? 'bg-accent/10 border-accent text-accent font-semibold'
                    : isWrong ? 'bg-danger/10 border-danger text-danger'
                      : 'border-border text-content hover:bg-surface-soft hover:border-brand/40'
                }`}
              >
                <span className="leading-relaxed">{opt}</span>
                {isCorrect && <CheckCircle2 size={18} className="shrink-0" />}
                {isWrong && <XCircle size={18} className="shrink-0" />}
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/* ── مطابقة المصطلحات ─────────────────────────────────────────────────────── */
function MatchActivity({ activity, subject, onBack }) {
  const pairs = activity.pairs || [];
  const rights = useMemo(() => shuffleById(activity.id, pairs.map((p) => p.right)), [activity.id, pairs]);
  const [left, setLeft] = useState(null);
  const [matched, setMatched] = useState({});
  const [wrong, setWrong] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (pairs.length > 0 && Object.keys(matched).length === pairs.length && !finished) {
      setFinished(true);
      coachMascotAPI.celebrate();
    }
  }, [matched, pairs.length, finished]);

  const pickRight = (rightValue) => {
    if (left === null || finished) return;
    if (pairs[left].right === rightValue) {
      setMatched((m) => ({ ...m, [left]: true }));
      setLeft(null);
    } else {
      setWrong((w) => w + 1);
      coachMascotAPI.error();
    }
  };

  const restart = () => {
    setLeft(null);
    setMatched({});
    setWrong(0);
    setFinished(false);
  };

  if (finished) {
    const score = Math.max(0, Math.round(100 - wrong * 10));
    return (
      <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <Card variant="elevated" className="p-6 text-center space-y-3" hover={false}>
          <div className="w-16 h-16 mx-auto rounded-2xl bg-brand/10 text-brand flex items-center justify-center">
            <Puzzle size={30} />
          </div>
          <h2 className="text-2xl font-extrabold text-content">طابقت كل المصطلحات!</h2>
          <p className="text-sm text-content-muted">{pairs.length} أزواج · {wrong} محاولة خاطئة</p>
          <div className="text-4xl font-black text-brand nums">{score}%</div>
          <p className="text-[11px] text-content-subtle">نشاط سريع — لا يمنح XP ولا يستهلك قلوباً.</p>
          <div className="flex gap-2 justify-center pt-1">
            <Button variant="outline" size="sm" onClick={restart}><RotateCcw size={15} /> إعادة</Button>
            <Button variant="primary" size="sm" onClick={onBack}>العودة</Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8" dir="rtl">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> خروج</Button>
        <span className="text-[11px] text-content-subtle nums">{Object.keys(matched).length} / {pairs.length}</span>
      </div>

      <div className="flex items-center gap-2 text-[11px]">
        <span className="font-bold text-brand bg-brand/10 rounded-full px-2.5 py-1">مطابقة المصطلحات</span>
        <span className="text-content-subtle">{subject?.ar}</span>
      </div>

      <Card variant="elevated" className="p-5 space-y-3" hover={false}>
        <p className="text-sm text-content-muted">اختر مصطلحاً ثم اختر تعريفه الصحيح.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-content-subtle">المصطلحات</p>
            {pairs.map((p, i) => (
              <button
                key={p.left}
                type="button"
                disabled={!!matched[i]}
                onClick={() => setLeft(i)}
                className={`w-full text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${
                  matched[i] ? 'bg-accent/10 border-accent text-accent'
                    : left === i ? 'bg-brand/10 border-brand text-brand font-bold'
                      : 'border-border text-content hover:bg-surface-soft'
                }`}
              >
                {p.left}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-content-subtle">التعريفات</p>
            {rights.map((r) => {
              const used = pairs.some((p, i) => matched[i] && p.right === r);
              return (
                <button
                  key={r}
                  type="button"
                  disabled={used}
                  onClick={() => pickRight(r)}
                  className={`w-full text-start px-3 py-2.5 rounded-xl border text-sm transition-colors ${
                    used ? 'bg-accent/10 border-accent text-accent' : 'border-border text-content hover:bg-surface-soft'
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
