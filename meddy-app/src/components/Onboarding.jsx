import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Gamepad2, Sparkles, ArrowLeft, ArrowRight } from 'lucide-react';
import Button from './ui/Button';

const KEY = 'meddy_onboarded_v1';

const SLIDES = [
  {
    icon: BookOpen,
    color: '#8B5CF6',
    title: 'تعلّم على طريقة Duolingo',
    text: 'مسار تدرّجي من الوحدات والمراحل والدروس، خطوة بخطوة، مع تصحيح فوري وشرح مبسّط بالعربية والمصطلحات الإنجليزية.',
  },
  {
    icon: Gamepad2,
    color: '#14B8A6',
    title: 'تدرّب باللعب',
    text: 'ألعاب سريرية ممتعة: تحدٍّ يومي، إطلاق سريع، حالات، ميد وردل، وفرز المرضى — كلها تكسبك XP وجواهر.',
  },
  {
    icon: Sparkles,
    color: '#F5B301',
    title: 'حافزك مستمر',
    text: 'سلاسل أيام (Streak)، دوريات، مهام يومية، وقلوب — تجربة مليئة بالحياة والإنجاز.',
  },
];

export function shouldShowOnboarding() {
  try {
    return !localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function markOnboarded() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {}
}

export default function Onboarding({ onDone }) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const slide = SLIDES[i];
  const Icon = slide.icon;
  const last = i === SLIDES.length - 1;

  const next = () => {
    if (last) {
      markOnboarded();
      onDone?.();
      return;
    }
    setDir(1);
    setI(i + 1);
  };
  const prev = () => {
    if (i === 0) return;
    setDir(-1);
    setI(i - 1);
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" dir="rtl" style={{ background: 'var(--surface-default)' }}>
      <div className="w-full max-w-md text-center">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div
            key={i}
            custom={dir}
            initial={{ opacity: 0, x: dir * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -60 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="space-y-6"
          >
            <motion.div
              initial={{ scale: 0.6, rotate: -12 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 220, damping: 14, delay: 0.05 }}
              className="w-28 h-28 mx-auto rounded-3xl flex items-center justify-center text-white shadow-elevated"
              style={{ background: `linear-gradient(135deg, ${slide.color}, #6366F1)` }}
            >
              <Icon size={52} />
            </motion.div>
            <h2 className="text-2xl font-extrabold text-content">{slide.title}</h2>
            <p className="text-content-muted leading-relaxed">{slide.text}</p>
          </motion.div>
        </AnimatePresence>

        {/* نقاط التقدم */}
        <div className="flex items-center justify-center gap-2 my-8">
          {SLIDES.map((_, idx) => (
            <motion.div
              key={idx}
              animate={{ width: idx === i ? 24 : 8, opacity: idx === i ? 1 : 0.4 }}
              className="h-2 rounded-full bg-brand"
            />
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={prev} disabled={i === 0}>
            <ArrowRight size={16} /> السابق
          </Button>
          <Button variant="primary" onClick={next}>
            {last ? 'ابدأ الآن' : 'التالي'} {!last && <ArrowLeft size={16} />}
          </Button>
        </div>
      </div>
    </div>
  );
}