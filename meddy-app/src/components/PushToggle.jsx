import React, { useEffect, useState } from 'react';
import { Bell, BellRing, Smartphone } from 'lucide-react';
import ToggleRow from './ui/ToggleRow';
import { toast } from '../lib/toast';
import {
  getPushState, enableDailyPush, disableDailyPush, isPushSupported, DEFAULT_REMINDER_HOUR,
} from '../lib/push';
import { track } from '../lib/analytics';

function isIOSNotInstalled() {
  if (typeof navigator === 'undefined') return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!ios) return false;
  const standalone = window.navigator.standalone === true
    || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);
  return !standalone;
}

/**
 * PushToggle — مفتاح «تذكير مسائي» في الإعدادات.
 * لا يظهر إطلاقاً إن كانت البيئة لا تدعم الإشعارات أو لم يُضبط مفتاح VAPID.
 */
export default function PushToggle({ userId }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);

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
        const outcome = await enableDailyPush(userId);
        if (outcome === 'enabled') {
          setState((s) => ({ ...s, subscribed: true, permission: 'granted' }));
          toast.success('سنذكّرك كل مساء');
          track('push_enable', { hour: DEFAULT_REMINDER_HOUR });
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

  return (
    <ToggleRow
      icon={on ? BellRing : Bell}
      on={on}
      label="تذكير مسائي"
      hint="إشعار واحد عند الثامنة إن لم تدرس"
      busy={busy}
      onToggle={handleToggle}
    />
  );
}
