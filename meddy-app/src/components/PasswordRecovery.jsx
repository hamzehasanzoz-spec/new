import React, { useState } from 'react';
import { KeyRound, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import Input from './ui/Input';
import Button from './ui/Button';
import { toast } from '../lib/toast';
import { authErrorMessage } from '../lib/authErrors';
import { validateNewPassword, MIN_PASSWORD } from '../lib/passwords';
import { track } from '../lib/analytics';

const MESSAGES = {
  short: `كلمة المرور ${MIN_PASSWORD} أحرف على الأقل.`,
  weak: 'كلمة المرور سهلة التخمين؛ اختر عبارة غير متوقعة.',
  mismatch: 'الكلمتان غير متطابقتين.',
};

/**
 * PasswordRecovery — شاشة «تعيين كلمة مرور جديدة» بعد رابط الاستعادة.
 * يصل الطالب هنا من بريده، وتكون جلسته مفتوحة مؤقتاً بفضل الرابط.
 */
export default function PasswordRecovery({ onDone, onCancel }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;
    const issue = validateNewPassword(password, confirm);
    if (issue) {
      setError(MESSAGES[issue]);
      return;
    }
    setError('');
    setBusy(true);
    try {
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) throw err;
      toast.success('تم تحديث كلمة المرور');
      track('password_updated', {});
      onDone?.();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6" style={{ background: 'var(--surface-default)' }}>
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand">
            <KeyRound size={26} />
          </div>
          <h1 className="text-xl font-bold text-content">كلمة مرور جديدة</h1>
          <p className="mt-1 text-sm text-content-muted">اختر كلمة قوية، ثم تابع دراستك.</p>
        </div>

        <form onSubmit={submit} className="flex flex-col gap-4">
          <Input
            label="كلمة المرور الجديدة"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={MIN_PASSWORD}
            hint={`${MIN_PASSWORD} أحرف على الأقل`}
            trailing={(
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                aria-pressed={show}
                className="rounded-md p-1.5 text-content-subtle transition-colors hover:text-content"
              >
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            )}
          />
          <Input
            label="تأكيد كلمة المرور"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
            minLength={MIN_PASSWORD}
          />

          {error && (
            <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
              {error}
            </div>
          )}

          <Button type="submit" variant="primary" size="lg" fullWidth loading={busy} disabled={busy}>
            <ShieldCheck size={18} /> حفظ كلمة المرور
          </Button>
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-semibold text-content-muted hover:text-content"
          >
            لاحقاً
          </button>
        </form>
      </div>
    </div>
  );
}
