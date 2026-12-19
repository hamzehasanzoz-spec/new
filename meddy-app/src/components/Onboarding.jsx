import React, { useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import {
  BookOpen, Trophy, CalendarDays, Clock, BellRing, ArrowLeft, ArrowRight,
} from 'lucide-react';
import Button from './ui/Button';
import { t } from '../lib/i18n';
import { setDailyGoal } from '../features/learn/progress';
import { requestStartFirstIntent } from '../features/learn/srs';
import {
  DAILY_MINUTE_OPTIONS, REMINDER_HOUR_OPTIONS, daysUntilExam, formatReminderHour,
  getDailyMinutes, getExamDate, getReminderHour, setDailyMinutes, setExamDate,
  setReminderHour, todayISO, xpForMinutes,
} from '../lib/setupPrefs';
import { track } from '../lib/analytics';
import useDialogA11y from '../hooks/useDialogA11y';

const KEY = 'meddy_onboarded_v1';

const STEPS = [
  {
    id: 'intro', icon: BookOpen, tone: 'brand',
    title: t('onboard.1.title'), text: t('onboard.1.text'),
  },
  {
    id: 'practice', icon: Trophy, tone: 'accent',
    title: t('onboard.2.title'), text: t('onboard.2.text'),
  },
  {
    id: 'exam', icon: CalendarDays, tone: 'brand',
    title: 'موعد امتحانك',
    text: 'اختياري — نضع لك عدّاداً في الرئيسية.',
  },
  {
    id: 'minutes', icon: Clock, tone: 'warn',
    title: 'وقتك اليومي',
    text: 'اختر ما يناسب يومك، ونضبط هدف XP تلقائياً.',
  },
  {
    id: 'reminder', icon: BellRing, tone: 'brand',
    title: 'وقت التذكير',
    text: 'إشعار واحد لطيف إن لم تدرس. سنطلبه بعد أول جلسة ناجحة.',
  },
];

const TONES = {
  brand: 'border-brand/20 bg-brand/10 text-brand',
  accent: 'border-accent/20 bg-accent/10 text-accent-ink',
  warn: 'border-warn/20 bg-warn/10 text-warn-ink',
};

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
  const [goalMinutes, setGoalMinutes] = useState(() => getDailyMinutes());
  const [examDate, setExamDateValue] = useState(() => getExamDate());
  const [reminderHour, setReminderHourValue] = useState(() => getReminderHour());

  const step = STEPS[i];
  const Icon = step.icon;
  const last = i === STEPS.length - 1;
  const examDays = examDate ? daysUntilExam(examDate) : null;

  const finish = (start) => {
    if (start) {
      const xp = xpForMinutes(goalMinutes);
      setDailyMinutes(goalMinutes);
      setDailyGoal(xp);
      setReminderHour(reminderHour);
      setExamDate(examDate);
      track('goal_set', { xp, where: 'onboarding' });
      track('reminder_hour_set', { hour: reminderHour });
      if (examDate) track('exam_date_set', { days: daysUntilExam(examDate) });
      requestStartFirstIntent();
    }
    markOnboarded();
    onDone?.({ start });
  };

  const next = () => {
    if (last) {
      finish(true);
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
  const skip = () => {
    track('onboarding_skip', { step: i + 1 });
    finish(false);
  };

  // Escape يتخطى، كما يتوقع مستخدمو لوحة المفاتيح من أي نافذة تعريف.
  const dialogRef = useDialogA11y(true, skip);

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      dir="rtl"
      style={{ background: 'var(--surface-default)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      onKeyDown={(event) => {
        if (['INPUT', 'SELECT', 'TEXTAREA'].includes(event.target?.tagName)) return;
        if (event.key === 'ArrowLeft') { event.preventDefault(); next(); }
        else if (event.key === 'ArrowRight') { event.preventDefault(); prev(); }
      }}
    >
      <div className="w-full max-w-md text-center">
        <AnimatePresence mode="wait" custom={dir}>
          <m.div
            key={step.id}
            custom={dir}
            initial={{ opacity: 0, x: dir * 60 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: dir * -60 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="space-y-6"
          >
            <m.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 220, damping: 18, delay: 0.05 }}
              className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border ${TONES[step.tone] || TONES.brand}`}
            >
              <Icon size={36} />
            </m.div>
            <h2 id="onboarding-title" className="text-xl font-bold tracking-tight text-content sm:text-2xl">{step.title}</h2>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-content-muted">{step.text}</p>

            {step.id === 'exam' && (
              <div className="mx-auto max-w-sm space-y-2 text-right">
                <label htmlFor="onboarding-exam-date" className="block text-xs font-semibold text-content-muted">
                  تاريخ الامتحان (اختياري)
                </label>
                <input
                  id="onboarding-exam-date"
                  type="date"
                  min={todayISO()}
                  value={examDate}
                  onChange={(event) => setExamDateValue(event.target.value)}
                  className="w-full rounded-xl border border-border bg-surface-card px-3 py-2.5 text-sm text-content nums"
                />
                {examDays != null && examDays >= 0 ? (
                  <p className="text-xs font-semibold text-brand-ink">
                    {examDays === 0 ? 'امتحانك اليوم — بالتوفيق.' : `باقٍ ${examDays} يوماً على امتحانك.`}
                  </p>
                ) : (
                  <p className="text-[11px] text-content-subtle">يمكنك تركه فارغاً وإضافته لاحقاً من الرئيسية.</p>
                )}
                {examDate && (
                  <button
                    type="button"
                    onClick={() => setExamDateValue('')}
                    className="text-[11px] font-semibold text-content-subtle underline-offset-2 hover:text-content hover:underline"
                  >
                    بدون موعد
                  </button>
                )}
              </div>
            )}

            {step.id === 'minutes' && (
              <div role="group" aria-label="دقائق المذاكرة اليومية" className="mx-auto grid max-w-sm grid-cols-2 gap-2">
                {DAILY_MINUTE_OPTIONS.map((minutes) => (
                  <button
                    key={minutes}
                    type="button"
                    aria-pressed={goalMinutes === minutes}
                    onClick={() => setGoalMinutes(minutes)}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-2.5 transition-colors ${
                      goalMinutes === minutes
                        ? 'border-brand/30 bg-brand/10 text-brand-ink'
                        : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                    }`}
                  >
                    <span className="nums text-lg font-extrabold leading-none">{minutes}</span>
                    <span className="text-[10px] font-semibold">دقيقة · {xpForMinutes(minutes)} XP</span>
                  </button>
                ))}
              </div>
            )}

            {step.id === 'reminder' && (
              <div role="group" aria-label="وقت التذكير" className="mx-auto flex max-w-sm flex-wrap items-center justify-center gap-2">
                {REMINDER_HOUR_OPTIONS.map((hour) => (
                  <button
                    key={hour}
                    type="button"
                    aria-pressed={reminderHour === hour}
                    onClick={() => setReminderHourValue(hour)}
                    className={`nums rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                      reminderHour === hour
                        ? 'border-brand/30 bg-brand/10 text-brand-ink'
                        : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
                    }`}
                  >
                    {formatReminderHour(hour)}
                  </button>
                ))}
              </div>
            )}
          </m.div>
        </AnimatePresence>

        {/* نقاط التقدم */}
        <div className="my-8 flex items-center justify-center gap-2" aria-hidden="true">
          {STEPS.map((_, idx) => (
            <m.div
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

        <p className="sr-only" aria-live="polite">
          {`الخطوة ${i + 1} من ${STEPS.length}: ${step.title}`}
        </p>
      </div>

      <button
        type="button"
        onClick={skip}
        aria-label="تخطي التعريف"
        className="absolute left-4 top-4 rounded-lg px-3 py-1.5 text-xs font-semibold text-content-muted transition-colors hover:bg-surface-card hover:text-content"
      >
        تخطي
      </button>
    </div>
  );
}
