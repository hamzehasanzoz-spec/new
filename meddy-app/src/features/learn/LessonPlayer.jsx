import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, CheckCircle2, XCircle, RotateCcw, Sparkles, Heart } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Confetti from '../../components/ui/Confetti';
import { completeLesson, loseHeart, getProgress } from './progress';
import { syncLesson } from './sync';
import { coachMascotAPI } from '../../components/FloatingCoachPro';

export default function LessonPlayer({ lesson, userId, onBack }) {
  const [done, setDone] = useState(false);
  const [picked, setPicked] = useState(null);
  const [flipped, setFlipped] = useState({});
  const [hearts, setHearts] = useState(getProgress().hearts);

  if (!lesson) return null;
  const { type, title, xp, payload } = lesson;

  const finish = (score = 100) => {
    completeLesson(lesson.id, { score, xp });
    syncLesson(userId, lesson.id, { score, xp });
    coachMascotAPI.celebrate();
    setDone(true);
  };

  const choose = (i) => {
    if (picked !== null) return;
    setPicked(i);
    const correct = i === payload.answer;
    if (!correct) setHearts(loseHeart());
    setTimeout(() => {
      if (correct) finish(100);
      else setPicked(null);
    }, correct ? 800 : 1200);
  };

  const header = (
    <div className="flex items-center justify-between mb-4">
      <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
      <div className="flex items-center gap-1 text-danger font-bold text-sm nums">
        <Heart size={16} className="fill-danger" /> {hearts}
      </div>
    </div>
  );

  if (done) {
    return (
      <div className="max-w-2xl mx-auto" dir="rtl">
        {header}
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }} className="relative">
          <Confetti />
          <Card variant="elevated" className="p-8 text-center space-y-4 relative overflow-hidden">
            <motion.div initial={{ rotate: -20, scale: 0 }} animate={{ rotate: 0, scale: 1 }} transition={{ delay: 0.1, type: 'spring', stiffness: 300 }} className="text-6xl">🎉</motion.div>
            <motion.h2 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="text-2xl font-extrabold text-gradient">أحسنت!</motion.h2>
            <p className="text-content-muted"> أكملت الدرس · <span className="text-brand font-bold nums">+{xp} XP</span></p>
            <div className="flex gap-3 justify-center pt-2">
              <Button variant="outline" onClick={() => { setDone(false); setPicked(null); setFlipped({}); }}><RotateCcw size={16} /> إعادة</Button>
              <Button variant="primary" onClick={onBack}>العودة للمسار</Button>
            </div>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4" dir="rtl">
      {header}
      <div className="flex items-center gap-2 text-brand mb-1">
        <Sparkles size={18} />
        <h3 className="font-bold">{title}</h3>
        <span className="text-[10px] text-content-subtle mr-auto nums">+{xp} XP</span>
      </div>

      <AnimatePresence mode="wait">
        {type === 'mcq' || type === 'vignette' ? (
          <motion.div key="q" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <Card variant="elevated" className="p-6 space-y-4">
              <p className="text-base font-semibold text-content leading-relaxed">{payload.prompt}</p>
              <div className="space-y-2">
                {payload.options.map((opt, i) => {
                  const isCorrect = picked !== null && i === payload.answer;
                  const isWrong = picked === i && i !== payload.answer;
                  return (
                    <motion.button
                      key={i}
                      type="button"
                      disabled={picked !== null}
                      onClick={() => choose(i)}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full text-start px-4 py-3 rounded-xl border text-sm transition-colors flex items-center justify-between gap-2 ${
                        isCorrect ? 'bg-accent/10 border-accent text-accent' : isWrong ? 'bg-danger/10 border-danger text-danger' : 'border-border text-content hover:bg-surface'
                      }`}
                    >
                      <span>{opt}</span>
                      {isCorrect && <CheckCircle2 size={18} />}
                      {isWrong && <XCircle size={18} />}
                    </motion.button>
                  );
                })}
              </div>
              {picked !== null && (
                <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-content-muted leading-relaxed border-t border-border pt-3">
                  {payload.explanation}
                </motion.p>
              )}
            </Card>
          </motion.div>
        ) : (
          <motion.div key="terms" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
            <Card variant="elevated" className="p-6 space-y-3">
              <p className="text-sm text-content-muted mb-2">اضغط على البطاقة لكشف التعريف، ثم «أكملت».</p>
              {payload.cards.map((c, i) => (
                <motion.button
                  key={i}
                  type="button"
                  onClick={() => setFlipped((f) => ({ ...f, [i]: !f[i] }))}
                  whileTap={{ scale: 0.98 }}
                  className="w-full text-start px-4 py-3 rounded-xl border border-border bg-surface-soft hover:border-brand/40 transition-colors"
                >
                  <div className="font-bold text-content">{c.term}</div>
                  <AnimatePresence>
                    {flipped[i] && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="text-sm text-content-muted mt-1">
                        {c.def}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.button>
              ))}
              <Button variant="primary" fullWidth onClick={() => finish(100)}>أكملت</Button>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}