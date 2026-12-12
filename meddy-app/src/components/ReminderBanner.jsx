import React, { useState } from 'react';
import { Flame, X, ArrowLeft } from 'lucide-react';
import { getProgress } from '../features/learn/progress';
import { dayKey, isDayKeyToday } from '../lib/dateKey';

const DISMISS_KEY = 'meddy_reminder_dismissed';

function todayKey() {
  return dayKey();
}

function dismissedToday() {
  try { return localStorage.getItem(DISMISS_KEY) === todayKey(); } catch { return false; }
}

/**
 * ReminderBanner — تذكير لطيف داخل التطبيق (بدون إشعارات نظام بعد).
 *
 * يظهر مرة واحدة يومياً إذا لم يُنجز الطالب نشاطاً اليوم، ويختفي فور
 * الضغط على «تابع الآن» أو الإغلاق. لا أكثر من تذكير واحد يومياً.
 */
export default function ReminderBanner({ onContinue }) {
  const [hidden, setHidden] = useState(() => dismissedToday());
  const p = getProgress();
  const today = todayKey();
  const last = p.streak?.lastActive;
  const current = p.streak?.current || 0;

  if (hidden || !last || isDayKeyToday(last) || current <= 0) return null;

  const days = Math.max(0, Math.round(
    (new Date(`${today}T00:00:00Z`) - new Date(`${last}T00:00:00Z`)) / 86400000,
  ));

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, today); } catch {}
    setHidden(true);
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/[0.06] px-4 py-3" dir="rtl">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warn/15 text-warn">
        <Flame size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-content">
          {days === 1 ? `سلستك ${current} يوم — جلسة واحدة تحفظها` : 'عد إلى مسارك'}
        </p>
        <p className="text-[11px] text-content-muted">جلسة قصيرة اليوم تكفي.</p>
      </div>
      <button
        type="button"
        onClick={() => { dismiss(); onContinue?.(); }}
        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-warn px-2.5 py-1.5 text-[11px] font-bold text-white"
      >
        تابع الآن <ArrowLeft size={13} />
      </button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="إغلاق التذكير"
        className="shrink-0 rounded-lg p-1 text-content-subtle transition-colors hover:text-content"
      >
        <X size={15} />
      </button>
    </div>
  );
}
