import React, { useState } from 'react';
import {
  Volume2, VolumeX, Vibrate, VibrateOff, Waves, BarChart3, KeyRound,
  Eye, EyeOff, ShieldCheck, CheckCircle2, Smartphone, Download, Share2,
  ChevronDown,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import ToggleRow from '../../components/ui/ToggleRow';
import PushToggle from '../../components/PushToggle';
import { toast } from '../../lib/toast';
import { useFeedback } from '../../hooks/useFeedback';
import useInstallPrompt from '../../hooks/useInstallPrompt';
import { isSoundMuted } from '../../lib/sound';
import { isAnalyticsEnabled, setAnalyticsEnabled, track } from '../../lib/analytics';
import { isMotionReduced, setMotionReduced } from '../../lib/motionPref';
import { authErrorMessage } from '../../lib/authErrors';
import { validateNewPassword, MIN_PASSWORD } from '../../lib/passwords';

/**
 * ProfileSettings — تفضيلات التجربة (الصوت، الحركة، الإحساس، التحليلات)،
 * الإشعارات، كلمة المرور، وتثبيت التطبيق. كل قسم في بطاقة مستقلة قصيرة.
 */
export default function ProfileSettings({ session }) {
  const fb = useFeedback();
  const [muted, setMutedState] = useState(isSoundMuted);
  const [analyticsOn, setAnalyticsOn] = useState(isAnalyticsEnabled);
  const [reduceMotion, setReduceMotionState] = useState(isMotionReduced);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [pw, setPw] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwShow, setPwShow] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState('');
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const isIOS = typeof navigator !== 'undefined'
    && (/iPad|iPhone|iPod/.test(navigator.userAgent)
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

  const handleChangePassword = async (event) => {
    event.preventDefault();
    if (pwBusy) return;
    const issue = validateNewPassword(pw, pwConfirm);
    if (issue) {
      setPwError(issue === 'short'
        ? `كلمة المرور ${MIN_PASSWORD} أحرف على الأقل.`
        : 'الكلمتان غير متطابقتين.');
      return;
    }
    setPwError('');
    setPwBusy(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast.success('تم تحديث كلمة المرور');
      track('password_updated', { from: 'settings' });
      setShowPasswordForm(false);
      setPw('');
      setPwConfirm('');
      setPwShow(false);
    } catch (err) {
      setPwError(authErrorMessage(err));
    } finally {
      setPwBusy(false);
    }
  };

  const closePasswordForm = () => {
    setShowPasswordForm(false);
    setPw('');
    setPwConfirm('');
    setPwError('');
    setPwShow(false);
  };

  return (
    <div className="space-y-4">
      <Panel className="p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-content">
          <Volume2 size={17} className="text-brand" /> الصوت والحركة
        </h2>
        <div className="space-y-3">
          <ToggleRow
            icon={muted ? VolumeX : Volume2}
            on={!muted}
            label="الأصوات"
            hint="نقرة ونجاح وخطأ خفيفة"
            onToggle={() => {
              const next = !muted;
              setMutedState(next);
              fb.setMuted(next);
            }}
          />
          <ToggleRow
            icon={fb.enabled ? Vibrate : VibrateOff}
            on={fb.enabled}
            label="الإحساس"
            hint="استجابة لمسية عند الضغط"
            onToggle={fb.toggle}
          />
          <ToggleRow
            icon={Waves}
            on={reduceMotion}
            label="تقليل الحركة"
            hint="أوقف الأنيميشن والانتقالات"
            onToggle={() => {
              const next = !reduceMotion;
              setReduceMotionState(next);
              setMotionReduced(next);
            }}
          />
        </div>
      </Panel>

      <Panel className="p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-content">
          <ShieldCheck size={17} className="text-brand" /> الخصوصية والإشعارات
        </h2>
        <div className="space-y-3">
          <ToggleRow
            icon={BarChart3}
            on={analyticsOn}
            label="تحليلات مجهولة"
            hint="أداء وأخطاء مجمّعة بلا بيانات شخصية"
            onToggle={() => {
              const next = !analyticsOn;
              setAnalyticsOn(next);
              setAnalyticsEnabled(next);
            }}
          />
          <PushToggle userId={session?.user?.id} />
        </div>
      </Panel>

      <Panel className="p-5">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-content">
          <KeyRound size={17} className="text-brand" /> الأمان
        </h2>
        {!showPasswordForm ? (
          <button
            type="button"
            onClick={() => setShowPasswordForm(true)}
            aria-expanded={showPasswordForm}
            aria-controls="profile-password-form"
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface-soft px-4 py-3 text-right transition-colors hover:border-brand/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-content">تغيير كلمة المرور</span>
              <span className="mt-0.5 block text-xs text-content-subtle">
                {MIN_PASSWORD} أحرف على الأقل
              </span>
            </span>
            <ChevronDown size={17} aria-hidden="true" className="shrink-0 text-content-subtle" />
          </button>
        ) : (
          <form id="profile-password-form" onSubmit={handleChangePassword} className="space-y-3">
            <div className="text-sm font-semibold text-content">كلمة مرور جديدة</div>
            <Input
              label="كلمة المرور"
              type={pwShow ? 'text' : 'password'}
              autoComplete="new-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              required
              minLength={MIN_PASSWORD}
              hint={`${MIN_PASSWORD} أحرف على الأقل`}
              trailing={(
                <button
                  type="button"
                  onClick={() => setPwShow((v) => !v)}
                  aria-label={pwShow ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  aria-pressed={pwShow}
                  className="rounded-md p-1.5 text-content-subtle transition-colors hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
                >
                  {pwShow ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              )}
            />
            <Input
              label="تأكيد كلمة المرور"
              type={pwShow ? 'text' : 'password'}
              autoComplete="new-password"
              value={pwConfirm}
              onChange={(e) => setPwConfirm(e.target.value)}
              required
              minLength={MIN_PASSWORD}
            />
            {pwError && (
              <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {pwError}
              </div>
            )}
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm" loading={pwBusy} disabled={pwBusy}>
                <ShieldCheck size={15} /> حفظ
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={closePasswordForm}>
                إلغاء
              </Button>
            </div>
          </form>
        )}
      </Panel>

      {(canInstall || installed || isIOS) && (
        <Panel className="p-5">
          <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-content">
            <Smartphone size={17} className="text-brand" /> التطبيق
          </h2>
          <div className="flex items-center justify-between gap-3 rounded-xl border border-brand/25 bg-brand/5 px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              {installed ? (
                <CheckCircle2 size={20} className="shrink-0 text-accent-ink" />
              ) : (
                <Smartphone size={20} className="shrink-0 text-brand" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-content">
                  {installed ? 'التطبيق مثبّت' : 'ثبّت التطبيق'}
                </div>
                <div className="text-xs text-content-subtle">
                  {installed
                    ? 'يعمل كتطبيق مستقل على جهازك'
                    : canInstall
                      ? 'افتحه من الشاشة الرئيسية دون متصفح'
                      : 'على iPhone: مشاركة ثم «إضافة إلى الشاشة الرئيسية»'}
                </div>
              </div>
            </div>
            {!installed && canInstall && (
              <Button
                size="sm"
                variant="primary"
                icon={<Download size={15} />}
                onClick={async () => {
                  const outcome = await promptInstall();
                  if (outcome === 'accepted') toast.success('تم تثبيت التطبيق');
                }}
              >
                تثبيت
              </Button>
            )}
            {!installed && !canInstall && isIOS && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-card px-2.5 py-1.5 text-[11px] font-semibold text-content-muted">
                <Share2 size={13} /> مشاركة
              </span>
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}
