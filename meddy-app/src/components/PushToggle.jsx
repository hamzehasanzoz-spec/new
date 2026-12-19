import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Smartphone } from 'lucide-react';
import ToggleRow from './ui/ToggleRow';
import { toast } from '../lib/toast';
import {
  getPushState, enableDailyPush, disableDailyPush, isPushSupported, isIOSNotInstalled,
} from '../lib/push';
import {
  REMINDER_HOUR_OPTIONS, formatReminderHour, getReminderHour, setReminderHour,
} from '../lib/setupPrefs';
import { track } from '../lib/analytics';

/**
 * PushToggle — مفتاح «تذكير مسائي» في الإعدادات، مع وقت يختاره الطالب.
 * لا يظهر إطلاقاً إن كانت البيئة لا تدعم الإشعارات أو لم يُضبط مفتاح VAPID.
 */
export default function PushToggle({ userId }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [hour, setHour] = useState(() => getReminderHour());

  useEffect(() => {
    let alive = true;
    getPushState().then((s) => { if (alive) setState(s); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!state) return null;
  if (!state.configured) return null;

  if (!isPushSupported() || isIOSNotInstalled()) {
    if (!isIOSNotInstalled()) return null;
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <Smartphone size={20} className="shrink-0 text-content-muted" />
          <div className="min-w-0">
            <div className="text-sm font-semibold text-content">تذكير مسائي</div>
            <div className="text-xs text-content-subtle">ثبّت التطبيق أولاً لتصلك الإشعارات</div>
          </div>
        </div>
      </div>
    );
  }

  if (state.permission === 'denied') {
    return (
      <ToggleRow
        icon={Bell}
        on={false}
        label="تذكير مسائي"
        hint="محظورة من إعدادات المتصفح"
        disabled
        onToggle={() => {}}
      />
    );
  }

  const on = state.subscribed;

  const handleToggle = async () => {
    if (!userId || busy) return;
    setBusy(true);
    try {
      if (on) {
        await disableDailyPush();
        setState((s) => ({ ...s, subscribed: false }));
        toast.info('أوقفنا التذكير المسائي');
        track('push_disable', {});
      } else {
        const outcome = await enableDailyPush(userId, { hour });
        if (outcome === 'enabled') {
          setState((s) => ({ ...s, subscribed: true, permission: 'granted' }));
          toast.success(`سنذكّرك عند ${formatReminderHour(hour)}`);
          track('push_enable', { hour });
        } else if (outcome === 'denied') {
          setState((s) => ({ ...s, permission: 'denied' }));
          toast.warning('الإشعارات محظورة — اسمح بها من إعدادات المتصفح');
        } else if (outcome === 'unconfigured') {
          toast.error('الإشعارات غير مفعّلة في هذه النسخة');
        } else if (outcome === 'unsupported') {
          toast.warning('متصفحك لا يدعم الإشعارات');
        } else {
          toast.error('تعذّر تفعيل التذكير الآن');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const chooseHour = async (nextHour) => {
    if (busy) return;
    setHour(setReminderHour(nextHour));
    track('reminder_hour_set', { hour: nextHour });
    if (!on) {
      toast.info(`سنذكّرك عند ${formatReminderHour(nextHour)} بعد التفعيل`);
      return;
    }
    setBusy(true);
    try {
      const outcome = await enableDailyPush(userId, { hour: nextHour });
      if (outcome === 'enabled') toast.success(`سنذكّرك عند ${formatReminderHour(nextHour)}`);
      else toast.warning('حفظنا الوقت على الجهاز — تعذّر تحديث الاشتراك الآن');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <ToggleRow
        icon={on ? BellRing : Bell}
        on={on}
        label="تذكير مسائي"
        hint={`إشعار واحد عند ${formatReminderHour(hour)} إن لم تدرس`}
        busy={busy}
        onToggle={handleToggle}
      />
      <div className="flex flex-wrap items-center gap-1.5 px-1">
        <span className="text-[11px] text-content-subtle">وقت التذكير:</span>
        <div role="group" aria-label="وقت التذكير المسائي" className="flex flex-wrap items-center gap-1.5">
          {REMINDER_HOUR_OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={hour === option}
              disabled={busy}
              onClick={() => chooseHour(option)}
              className={`nums rounded-md border px-2 py-1 text-[11px] font-bold transition-colors disabled:cursor-progress ${
                hour === option
                  ? 'border-brand/30 bg-brand/10 text-brand-ink'
                  : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
              }`}
            >
              {formatReminderHour(option)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
