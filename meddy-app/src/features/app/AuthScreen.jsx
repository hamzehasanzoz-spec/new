import React, { useState } from 'react';
import Logo from '../../components/Logo';
import OfflineBanner from '../../components/ui/OfflineBanner';
import { Button, Input } from '../../components/ui';
import { LogIn, UserPlus, Check, AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { MIN_PASSWORD } from '../../lib/passwords';

/** شاشة الدخول/إنشاء الحساب — واجهة فقط، والمصادقة في useAppAuth. */
export default function AuthScreen({ auth, onBackToLanding, onWaitlist }) {
  const [showPassword, setShowPassword] = useState(false);
  const {
    email, setEmail, password, setPassword,
    resetLoading, isSignUp, setIsSignUp, authLoading, authError, setAuthError,
    handleAuth, handleForgotPassword,
  } = auth;

  return (
    <div className="min-h-screen bg-surface" dir="rtl">
      <OfflineBanner />
      <main className="mx-auto grid min-h-screen w-full max-w-6xl lg:grid-cols-2">
        {/* اللوحة التعريفية */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-gradient-deep p-10 text-white lg:flex">
          <div className="flex items-center gap-3">
            <Logo size={44} showText={false} />
            <span className="text-lg font-bold tracking-tight">MEDDY BUDDY</span>
          </div>

          <div className="relative z-10 max-w-sm">
            <h2 className="text-3xl font-bold leading-snug">
              دراستك الطبية،
              <br />
              منظمة في مسار واحد.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-white">
              مسار تعلّم مبني على منهاج كليتك، مع أسئلة وتحديات ومكتبة ملفات في مكان واحد.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-white">
              {[
                'مسار تعلّم حسب الكلية والسنة الدراسية',
                'جلسات قصيرة وأسئلة بنمط الامتحان',
                'مكتبة ملفات ومراجعة أخطاء',
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/20 text-[11px] font-bold"><Check size={12} strokeWidth={3} /></span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-white/60">منصة الدراسة الذكية لطلاب الجامعات السورية</p>
        </div>

        {/* نموذج الدخول */}
        <div className="flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-sm">
            <div className="mb-4 flex items-center">
              <button
                type="button"
                onClick={onBackToLanding}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-content-subtle transition-colors hover:text-brand"
              >
                <ArrowRight size={15} aria-hidden="true" />
                الرئيسية
              </button>
            </div>

            <div className="mb-8 flex flex-col items-center text-center lg:hidden">
              <Logo size={56} showText={false} />
              <p className="mt-4 text-sm font-semibold tracking-wide text-content">MEDDY BUDDY</p>
              <h1 className="mt-2 text-xl font-bold text-content">
                {isSignUp ? 'إنشاء حساب' : 'تسجيل الدخول'}
              </h1>
              <p className="mt-1 text-xs text-content-muted">منصة الدراسة الذكية لطلاب الجامعات السورية</p>
            </div>

            <div className="mb-6 hidden lg:block">
              <h1 className="text-2xl font-bold tracking-tight text-content">
                {isSignUp ? 'إنشاء حساب' : 'تسجيل الدخول'}
              </h1>
              <p className="mt-1 text-sm text-content-muted">
                {isSignUp ? 'ابدأ رحلتك الدراسية مع MEDDY BUDDY.' : 'أهلاً بعودتك، تابع من حيث توقفت.'}
              </p>
            </div>

            <form onSubmit={handleAuth} className="flex flex-col gap-4">
              <Input
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                label="البريد الإلكتروني"
              />
              <Input
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={isSignUp ? MIN_PASSWORD : undefined}
                label="كلمة المرور"
                hint={isSignUp ? `${MIN_PASSWORD} أحرف على الأقل` : undefined}
                trailing={(
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    aria-pressed={showPassword}
                    className="rounded-md p-1.5 text-content-subtle transition-colors hover:text-content"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                )}
              />

              {!isSignUp && (
                <div className="-mt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={resetLoading}
                    className="text-xs font-semibold text-brand hover:underline disabled:opacity-60"
                  >
                    {resetLoading ? 'جارٍ الإرسال...' : 'نسيت كلمة المرور؟'}
                  </button>
                </div>
              )}

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger"
                >
                  <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={authLoading}
                disabled={authLoading}
                className="mt-1 w-full"
              >
                {isSignUp ? <UserPlus size={18} /> : <LogIn size={18} />}
                {isSignUp ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}
              </Button>
            </form>

            <div className="mt-6 border-t border-border pt-5 text-center">
              <p className="text-sm text-content-muted">
                {isSignUp ? 'لديك حساب بالفعل؟' : 'ليس لديك حساب؟'}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setAuthError('');
                  }}
                  className="font-semibold text-brand hover:underline"
                >
                  {isSignUp ? 'تسجيل الدخول' : 'أنشئ حساباً'}
                </button>
              </p>
              <button
                type="button"
                onClick={onWaitlist}
                className="mt-3 text-xs font-semibold text-content-subtle hover:text-brand hover:underline"
              >
                احجز مقعدك في النسخة التجريبية ←
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
