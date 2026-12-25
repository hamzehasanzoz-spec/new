import React, { useState } from 'react';
import { BellRing, Check, X } from 'lucide-react';
import Button from './ui/Button';
import { toast } from '../lib/toast';
import { track } from '../lib/analytics';
import { formatReminderHour, getReminderHour } from '../lib/setupPrefs';
import {
  enableDailyPush, hasAskedPush, isIOSNotInstalled, isPushConfigured,
  isPushDeliveryEnabled, isPushSupported, markPushAsked,
} from '../lib/push';

/**
 * ReminderPrompt — طلب لطيف لتذكير مسائي بعد أول إنجاز، لا في وجه الطالب
 * قبل أن يجرّب التطبيق. يظهر مرة واحدة فقط، وفقط حين تعمل الإشعارات فعلاً.
 */
export default function ReminderPrompt({ userId, className = '' }) {
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (!userId || hidden || done) return null;
  if (
    !isPushDeliveryEnabled()
    || !isPushSupported()
    || !isPushConfigured()
    || isIOSNotInstalled()
  ) return null;
  if (typeof Notification === 'undefined' || Notification.permission !== 'default') return null;
  if (hasAskedPush()) return null;

  const hour = getReminderHour();

  const enable = async () => {
    if (busy) return;
    setBusy(true);
    markPushAsked();
    try {
      const outcome = await enableDailyPush(userId, { hour });
      if (outcome === 'enabled') {
        track('push_enable', { hour, where: 'first_win' });
        toast.success(`سنذكّرك عند ${formatReminderHour(hour)}`);
        setDone(true);
      } else if (outcome === 'denied') {
        toast.warning('الإشعارات محظورة — اسمح بها من إعدادات المتصفح');
        setHidden(true);
      } else {
        toast.info('يمكنك تفعيل التذكير من حسابي ← الإعدادات');
        setHidden(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const dismiss = () => {
    markPushAsked();
    track('push_prompt_dismiss', {});
    setHidden(true);
  };

  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border border-brand/20 bg-brand/[0.06] p-4 text-right sm:flex-row sm:items-center ${className}`}
      dir="rtl"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
        {done ? <Check size={19} /> : <BellRing size={19} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-content">تذكير مسائي لطيف؟</p>
        <p className="mt-0.5 text-xs leading-relaxed text-content-muted">
          إشعار واحد عند {formatReminderHour(hour)} إن لم تدرس — بلا إزعاج.
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="primary" size="sm" onClick={enable} loading={busy} disabled={busy}>
          فعّل التذكير
        </Button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="ليس الآن"
          className="rounded-lg p-1.5 text-content-subtle transition-colors hover:bg-surface-card hover:text-content"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
