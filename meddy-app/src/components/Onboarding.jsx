import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Trophy, Sparkles, ArrowLeft, ArrowRight, Target } from 'lucide-react';
import Button from './ui/Button';
import { t } from '../lib/i18n';
import { setDailyGoal } from '../features/learn/progress';
import { requestStartFirstIntent } from '../features/learn/srs';
import { track } from '../lib/analytics';

const KEY = 'meddy_onboarded_v1';

const SLIDES = [
  { icon: BookOpen, color: '#7C3AED', n: 1 },
  { icon: Trophy, color: '#0F766E', n: 2 },
  { icon: Sparkles, color: '#F5B301', n: 3 },
  { icon: Target, color: '#7C3AED', n: 4 },
];

const GOALS = [20, 30, 50, 100];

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
  const [goal, setGoal] = useState(30);
  const slide = SLIDES[i];
  const Icon = slide.icon;
  const last = i === SLIDES.length - 1;
  const isGoalSlide = slide.n === 4;
  const title = isGoalSlide ? 'هدفك اليومي' : t(`onboard.${slide.n}.title`);
  const text = isGoalSlide
    ? 'اختر ما يناسب وقتك — يمكنك تغييره لاحقاً.'
    : t(`onboard.${slide.n}.text`);

  const next = () => {
    if (last) {
      setDailyGoal(goal);
      track('goal_set', { xp: goal, where: 'onboarding' });
      requestStartFirstIntent();
      markOnboarded();
      onDone?.({ start: true });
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
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.05 }}
              className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border border-brand/20 bg-brand/10 text-brand"
            >
              <Icon size={36} />
            </motion.div>
            <h2 className="text-xl font-bold tracking-tight text-content sm:text-2xl">{title}</h2>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-content-muted">{text}</p>

            {isGoalSlide && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {GOALS.map((xp) => (
                  <button
                    key={xp}
                    type="button"
                    aria-pressed={goal === xp}
                    onClick={() => setGoal(xp)}
                    className={`nums rounded-lg border px-3.5 py-2 text-sm font-bold transition-colors ${
                      goal === xp
                        ? 'border-brand/30 bg-brand/10 text-brand'
                        : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                    }`}
                  >
                    {xp} XP
                  </button>
                ))}
              </div>
            )}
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
            <ArrowRight size={16} /> {t('common.prev')}
          </Button>
          <Button variant="primary" onClick={next}>
            {last ? 'ابدأ أول جلسة' : t('common.next')} {!last && <ArrowLeft size={16} />}
          </Button>
        </div>
      </div>
    </div>
  );
}