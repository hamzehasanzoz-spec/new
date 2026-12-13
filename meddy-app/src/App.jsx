import React, { useState, useEffect, useRef, Suspense } from 'react';
import { loadSupabase, hasStoredSession, hasRecoveryLink } from './lib/supabaseLazy';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { bindLeaveGuard } from './lib/leaveGuard';
import Logo from './components/Logo';
import { useIsMobile } from './hooks/useMediaQuery';
import ThemeToggle from './components/ui/ThemeToggle';
import { applyLang } from './lib/i18n';
import { authErrorMessage } from './lib/authErrors';
import Landing from './components/Landing';
import Navigation from './components/ui/Navigation';
import ErrorBoundary from './components/ErrorBoundary';
import GlobalToastHost from './components/ui/GlobalToastHost';
import OfflineBanner from './components/ui/OfflineBanner';
import Onboarding, { shouldShowOnboarding } from './components/Onboarding';
import { toast, confirmDialog } from './lib/toast';
import { track } from './lib/analytics';
import { looksLikeEmail } from './lib/passwords';
import { shouldPrefetch, runWhenIdle, warmModules } from './lib/prefetch';
import { Button, Input, Card, ToastContainer } from './components/ui';
import { ReactLenis } from 'lenis/react';
import { m, AnimatePresence, MotionConfig } from 'framer-motion';
import { LogIn, UserPlus, Check, AlertCircle, Pause, Eye, EyeOff, ArrowRight } from 'lucide-react';

// التحميل الكسول للصفحات الثقيلة لتقليل حجم الحزمة الأولية
const importDashboard = () => import('./components/Dashboard');
const importProfile = () => import('./components/Profile');
const importLearn = () => import('./features/learn/LearnPath');
const importPractice = () => import('./features/challenge/ChallengeHub');
const importChat = () => import('./components/ChatCoach');

const Dashboard = lazyWithRetry(importDashboard);
const Profile = lazyWithRetry(importProfile);
const QuizBank = lazyWithRetry(() => import('./components/QuizBank'));
const WeeklyCheckin = lazyWithRetry(() => import('./components/WeeklyCheckin'));
const Exam = lazyWithRetry(() => import('./components/Exam'));
const Challenge = lazyWithRetry(importPractice);
const Learn = lazyWithRetry(importLearn);
const ChatCoach = lazyWithRetry(importChat);
const MyConversations = lazyWithRetry(() => import('./components/MyConversations'));
const AdminDashboard = lazyWithRetry(() => import('./components/AdminDashboard'));
const FilesLibrary = lazyWithRetry(() => import('./features/admin/FilesLibrary'));
const Questionnaire = lazyWithRetry(() => import('./components/Questionnaire'));
const Waitlist = lazyWithRetry(() => import('./components/Waitlist'));
const PasswordRecovery = lazyWithRetry(() => import('./components/PasswordRecovery'));
const FloatingCoachPro = lazyWithRetry(() => import('./components/FloatingCoachPro'));

const TAB_ALIASES = { games: 'practice', challenge: 'practice' };

/** هيكل تحميل موحّد للشاشات المؤجّلة (lazy) */
function ScreenFallback() {
  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10">
      <div className="mb-6 h-7 w-40 animate-pulse rounded-lg bg-surface-soft" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-surface-card p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 animate-pulse rounded-full bg-surface-soft" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-full animate-pulse rounded bg-surface-soft" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-surface-soft" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const PAGE_TITLES = {
  learn: 'مسار التعلّم',
  dashboard: 'الرئيسية',
  chat: 'الدردشة',
  'my-chats': 'محادثاتي',
  files: 'المكتبة',
  practice: 'تدرّب',
  exam: 'محاكاة امتحان',
  bank: 'بنك الأخطاء',
  weekly: 'التقرير الأسبوعي',
  profile: 'حسابي',
  admin: 'لوحة الإدارة',
};

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  // الزائر بلا جلسة محفوظة يرى الواجهة فوراً بدل شاشة دوران لحظية.
  const [loading, setLoading] = useState(() => hasStoredSession() || hasRecoveryLink());
  const [activeTab, setActiveTab] = useState(() => {
    const raw = (typeof window !== 'undefined' ? window.location.hash.replace(/^#\/?/, '') : '') || 'dashboard';
    const h = TAB_ALIASES[raw] || raw;
    return PAGE_TITLES[h] ? h : 'dashboard';
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [activeWork, setActiveWork] = useState(null);
  const [waitlistStatus, setWaitlistStatus] = useState('none');
  const [waitlistName, setWaitlistName] = useState('');
  const [showLanding, setShowLanding] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const isMobile = useIsMobile();
  const [collapsedDesktop, setCollapsedDesktop] = useState(false);

  // إظهار التعريف المتحرك مرة واحدة بعد الدخول
  useEffect(() => {    if (session && profile && shouldShowOnboarding()) setShowOnboarding(true);
  }, [session, profile]);

  // الواجهة عربية بالكامل حالياً؛ نثبّت الاتجاه حتى يكتمل i18n
  useEffect(() => {
    applyLang('ar');
  }, []);

  // التطبيق يبدأ من أعلى الصفحة دائماً؛ لا نترك المتصفح يستعيد تمريراً قديماً
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
  }, []);

  // مزامنة activeTab مع الـ hash (يدعم back/forward + 404)
  useEffect(() => {
    const onHash = () => {
      const raw = window.location.hash.replace(/^#\/?/, '') || 'dashboard';
      const h = TAB_ALIASES[raw] || raw;
      setActiveTab(PAGE_TITLES[h] ? h : '__notfound__');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // عنوان الصفحة + نقل التركيز إلى المحتوى عند تغيير التبويب (لقارئ الشاشة)
  const firstTabRender = useRef(true);
  useEffect(() => {
    const label = PAGE_TITLES[activeTab];
    if (label) document.title = `${label} · MEDDY BUDDY`;
    if (firstTabRender.current) {
      firstTabRender.current = false;
      return;
    }
    const main = document.getElementById('main-content');
    if (main) main.focus({ preventScroll: true });
    // التبويب الجديد يبدأ من الأعلى دائماً
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    } catch {}
  }, [activeTab]);

  // تسخين حزم التبويبات الأساسية بعد الدخول وفي وقت الخمول فقط
  useEffect(() => {
    if (!session) return undefined;
    const conn = typeof navigator !== 'undefined'
      ? (navigator.connection || navigator.mozConnection || navigator.webkitConnection)
      : null;
    if (!shouldPrefetch(conn)) return undefined;
    return runWhenIdle(() => warmModules([importLearn, importPractice, importProfile, importChat]));
  }, [session]);

  // تحذير المتصفح قبل تحديث/إغلاق التبويب أثناء جلسة أو امتحان جارٍ.
  useEffect(
    () => bindLeaveGuard(
      typeof window !== 'undefined' ? window : null,
      () => !!activeWork,
    ),
    [activeWork],
  );

  // نظام المصادقة — نؤجّل تحميل SDK حتى نحتاجه فعلاً (جلسة محفوظة، رابط
  // استعادة، أو محاولة دخول) كي لا يدفع الزائر ثمن حزمة كاملة في أول زيارة.
  const authClientRef = useRef(null);
  const authSubRef = useRef(null);

  const applySession = (nextSession, event = '') => {
    setSession(nextSession);
    if (nextSession) {
      fetchProfile(nextSession.user.id);
      return;
    }
    setProfile(null);
    setLoading(false);
    // لا نعود لشاشة الترحيب إلا عند خروج صريح، كي لا تومض أثناء الدخول.
    if (event === 'SIGNED_OUT') setShowLanding(true);
  };

  const ensureAuthClient = async () => {
    if (!authClientRef.current) authClientRef.current = await loadSupabase();
    const client = authClientRef.current;
    if (!authSubRef.current) {
      const { data } = client.auth.onAuthStateChange((event, nextSession) => {
        if (event === 'PASSWORD_RECOVERY') setRecovery(true);
        applySession(nextSession, event);
      });
      authSubRef.current = data.subscription;
    }
    return client;
  };

  useEffect(() => {
    let alive = true;
    const recoveryLink = hasRecoveryLink();
    if (recoveryLink) setRecovery(true);

    if (!recoveryLink && !hasStoredSession()) {
      // زائر جديد: لا جلسة محفوظة ولا رابط استعادة → لا ننزّل SDK المصادقة.
      setLoading(false);
      return undefined;
    }

    ensureAuthClient()
      .then(async (client) => {
        const { data } = await client.auth.getSession();
        if (!alive) return;
        applySession(data?.session || null);
      })
      .catch(() => { if (alive) setLoading(false); });

    return () => {
      alive = false;
      authSubRef.current?.unsubscribe();
      authSubRef.current = null;
    };
    // يُشغَّل مرة واحدة عند الإقلاع؛ الدوال أعلاه تقرأ أحدث حالة عبر المراجع.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchProfile = async (userId) => {
    try {
      const client = await loadSupabase();
      const { data } = await client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      setProfile(data || null);
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError('');
    try {
      const client = await ensureAuthClient();
      if (isSignUp) {
        const { data, error } = await client.auth.signUp({ email, password });
        if (error) throw error;
        if (data?.session) {
          toast.success('تم إنشاء الحساب وتسجيل الدخول.');
        } else {
          toast.success('تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده ثم سجّل الدخول.');
          setIsSignUp(false);
        }
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      setAuthError(authErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (resetLoading) return;
    if (!looksLikeEmail(email)) {
      setAuthError('أدخل بريدك الإلكتروني أولاً.');
      return;
    }
    setResetLoading(true);
    setAuthError('');
    try {
      const client = await loadSupabase();
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/`,
      });
      if (error) throw error;
      track('password_reset_request', {});
      toast.success('أرسلنا رابط الاستعادة إلى بريدك.');
    } catch (err) {
      setAuthError(authErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const client = authClientRef.current || await loadSupabase();
      await client.auth.signOut();
    } catch {}
  };

  const finishRecovery = () => {
    setRecovery(false);
    // أزل رمز الاستعادة من العنوان كي لا يعيد التحديث فتح الشاشة.
    try {
      if (/type=recovery/.test(window.location.hash + window.location.search)) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch {}
  };

  const switchTab = async (newTab) => {
    const target = TAB_ALIASES[newTab] || newTab;
    if (target === activeTab) return;

    if (activeWork) {
      const confirmed = await confirmDialog(
        `أنت في وسط ${activeWork.type}.\n\nإذا غادرت الآن، ستفقد كل التقدم.\n\nهل تريد المغادرة؟`
      );
      if (!confirmed) return;
      setActiveWork(null);
    }

    setActiveTab(target);
    if (typeof window !== 'undefined') window.location.hash = '/' + target;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // نظام الإشعارات المنبثقة (Toast)
  const addToast = (type, message, duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, type, message, duration }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  };

  const renderContent = () => (
    <>
      {activeTab === 'dashboard' && <Dashboard profile={profile} session={session} switchTab={switchTab} />}
      {activeTab === 'learn' && <Learn profile={profile} session={session} switchTab={switchTab} />}
      {activeTab === 'chat' && <ChatCoach profile={profile} session={session} addToast={addToast} />}
      {activeTab === 'my-chats' && (
        <MyConversations
          session={session}
          onOpenConversation={(id) => {
            setActiveTab('chat');
            setTimeout(() => {
              window.dispatchEvent(
                new CustomEvent('open-conversation', { detail: { id } })
              );
            }, 100);
          }}
        />
      )}
      {activeTab === 'files' && <FilesLibrary session={session} profile={profile} />}
      {activeTab === 'practice' && <Challenge session={session} profile={profile} switchTab={switchTab} />}
      {activeTab === 'bank' && <QuizBank session={session} />}
      {activeTab === 'weekly' && <WeeklyCheckin session={session} profile={profile} />}
      {activeTab === 'exam' && <Exam profile={profile} session={session} setActiveWork={setActiveWork} />}
      {activeTab === 'admin' && profile?.role === 'admin' && <AdminDashboard />}
      {activeTab === 'profile' && (
        <Profile profile={profile} session={session} onUpdate={() => fetchProfile(session.user.id)} />
      )}
      {activeTab === '__notfound__' && (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
          <div className="text-6xl font-extrabold text-brand">404</div>
          <h2 className="text-xl font-bold text-content">الصفحة غير موجودة</h2>
          <p className="text-sm text-content-muted">الرابط الذي طلبته غير صحيح أو تم نقله.</p>
          <Button variant="primary" onClick={() => switchTab('dashboard')}>العودة للرئيسية</Button>
        </div>
      )}
    </>
  );

  // شاشة التحميل
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-surface gap-4">
        <div className="w-10 h-10 border-4 border-brand/30 border-t-brand rounded-full animate-spin" />
        <p className="text-sm text-content-muted">جارٍ التحميل...</p>
      </div>
    );
  }

  // شاشة تعيين كلمة مرور جديدة (رابط الاستعادة من البريد)
  if (recovery && session) {
    return (
      <Suspense fallback={
        <div className="flex min-h-screen items-center justify-center bg-surface">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand/30 border-t-brand" />
        </div>
      }>
        <PasswordRecovery
          onDone={finishRecovery}
          onCancel={finishRecovery}
        />
      </Suspense>
    );
  }

  // ═══ Landing Page ═══
  if (!session && showLanding && waitlistStatus === 'none') {
    return (
      <main id="main-content">
        <OfflineBanner />
        <Landing
          onEnter={(isSignup) => {
            if (isSignup) {
              setWaitlistStatus('in_progress');
            } else {
              setShowLanding(false);
            }
          }}
        />
      </main>
    );
  }

  // ═══ Waitlist Page ═══
  if (!session && waitlistStatus === 'in_progress') {
    return (
      <main id="main-content">
        <OfflineBanner />
        <Suspense fallback={<ScreenFallback />}>
          <Waitlist
            onSuccess={(name) => {
              setWaitlistName(name);
            }}
            onBack={() => setWaitlistStatus('none')}
            onLoginClick={() => {
              setShowLanding(false);
              setWaitlistStatus('none');
            }}
          />
        </Suspense>
      </main>
    );
  }

  // ═══ Login Page ═══
  if (!session) {
    return (
      <div className="min-h-screen bg-surface" dir="rtl">
        <OfflineBanner />
        <main className="mx-auto grid min-h-screen w-full max-w-6xl lg:grid-cols-2">
          {/* اللوحة التعريفية */}
          <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-gradient p-10 text-white lg:flex">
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
              <p className="mt-3 text-sm leading-relaxed text-white/80">
                مسار تعلّم مبني على منهاج كليتك، مع أسئلة وتحديات ومكتبة ملفات في مكان واحد.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-white/90">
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
                  onClick={() => {
                    setShowLanding(true);
                    setIsSignUp(false);
                    setAuthError('');
                  }}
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
                  minLength={isSignUp ? 6 : undefined}
                  label="كلمة المرور"
                  hint={isSignUp ? '6 أحرف على الأقل' : undefined}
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
                  onClick={() => {
                    setWaitlistStatus('in_progress');
                    setShowLanding(false);
                  }}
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

  // ═══ Questionnaire ═══
  if (!profile || !profile.questionnaire_completed) {
    return (
      <main id="main-content">
        <OfflineBanner />
        <Suspense fallback={<ScreenFallback />}>
          <Questionnaire session={session} onComplete={() => fetchProfile(session.user.id)} />
        </Suspense>
      </main>
    );
  }

  // ═══ Main Application Layout ═══
  return (
    <ReactLenis root>
      {/* رابط التخطي للمحتوى الرئيسي (للمستخدمين الذين يتنقلون بلوحة المفاتيح) */}
      <a href="#main-content" className="skip-link">
        تخطي إلى المحتوى الرئيسي
      </a>

      <div style={{
        minHeight: '100vh',
        background: 'var(--surface-default)',
        direction: 'rtl',
      }}>
        {/* واجهة سطح المكتب - الشريط الجانبي */}
        {!isMobile && (
          <>
            {/* رأس سطح المكتب مع زر الثيم */}
            <header className="fixed inset-x-0 top-0 z-[200] bg-surface/90 backdrop-blur-md border-b border-border p-4">
              <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Logo size={32} />
                </div>
                <div className="flex items-center gap-2">
                  <ThemeToggle variant="icon" />
                </div>
              </div>
            </header>

            <Navigation
              activeTab={activeTab}
              switchTab={switchTab}
              isMobile={false}
              isAdmin={profile?.role === 'admin'}
              onSignOut={() => handleSignOut()}
              collapsed={collapsedDesktop}
              onCollapseChange={setCollapsedDesktop}
            />

            <div style={{
              paddingRight: collapsedDesktop ? '0' : '280px',
              transition: 'padding-right 0.3s ease',
              minHeight: '100vh',
              marginTop: '80px',
            }}>
              {activeWork && (
                <div style={{
                  background: 'rgba(245, 158, 11, 0.1)',
                  borderBottom: '1px solid rgba(245, 158, 11, 0.2)',
                  padding: '8px 16px',
                  fontSize: '0.82em',
                  color: '#D97706',
                  textAlign: 'center',
                  fontWeight: 600,
                }}>
                  <span className="inline-flex items-center gap-1.5"><Pause size={14} /> {activeWork.type} قيد التنفيذ — لا تغادر الصفحة</span>
                </div>
              )}

              <main id="main-content" tabIndex={-1} style={{
                maxWidth: 1200,
                margin: '0 auto',
                padding: '20px 24px',
                position: 'relative',
              }}>
                <Suspense fallback={
                  <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
                    <div className="w-10 h-10 border-4 border-brand/30 border-t-brand rounded-full animate-spin" />
                    <p className="mt-4 text-sm text-content-muted">جارٍ تحميل الصفحة...</p>
                  </div>
                }>
                  <ErrorBoundary>
                    <AnimatePresence mode="wait">
                      <m.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                      >
                        {renderContent()}
                      </m.div>
                    </AnimatePresence>
                  </ErrorBoundary>
                </Suspense>
              </main>

            </div>
          </>
        )}

        {/* واجهة الجوال - شريط سفلي */}
        {isMobile && (
          <>
            <div style={{ minHeight: '100vh', background: 'var(--bg)', direction: 'rtl' }}>
              {/* واجهة الجوال الرئيسية */}
              <nav
                className="sticky top-0 z-50 bg-surface/90 backdrop-blur-md border-b border-border p-4"
                style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top, 0px))' }}
              >
                <div className="max-w-6xl mx-auto px-4">
                  <div className="flex items-center justify-between h-16">
                    <div className="flex items-center gap-2">
                      <Logo size={32} />
                    </div>
                    <div className="flex items-center gap-2">
                      <ThemeToggle variant="icon" />
                    </div>
                  </div>
                </div>
              </nav>

              {activeWork && (
                <div style={{
                  background: 'rgba(245, 158, 11, 0.1)',
                  borderBottom: '1px solid rgba(245, 158, 11, 0.2)',
                  padding: '8px 16px',
                  fontSize: '0.82em',
                  color: '#D97706',
                  textAlign: 'center',
                  fontWeight: 600,
                }}>
                  <span className="inline-flex items-center gap-1.5"><Pause size={14} /> {activeWork.type} قيد التنفيذ — لا تغادر الصفحة</span>
                </div>
              )}

              <main id="main-content" tabIndex={-1} style={{
                padding: '20px 20px calc(110px + env(safe-area-inset-bottom, 0px))',
                position: 'relative',
              }}>
                <Suspense fallback={
                  <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
                    <div className="w-10 h-10 border-4 border-brand/30 border-t-brand rounded-full animate-spin" />
                    <p className="mt-4 text-sm text-content-muted">جارٍ تحميل الصفحة...</p>
                  </div>
                }>
                  <ErrorBoundary>
                    <AnimatePresence mode="wait">
                      <m.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                      >
                        {renderContent()}
                      </m.div>
                    </AnimatePresence>
                  </ErrorBoundary>
                </Suspense>
              </main>

              {/* شريط التنقل السفلي للجوال */}
              <Navigation
                activeTab={activeTab}
                switchTab={switchTab}
                isMobile={true}
                isAdmin={profile?.role === 'admin'}
                onSignOut={() => handleSignOut()}
              />
            </div>
          </>
        )}
      </div>
      <GlobalToastHost />
      <OfflineBanner />
      {/* الماسوك الطافي (MEDDY BUDDY) - يظهر للطالب في كل صفحة */}
      <Suspense fallback={null}>
        <FloatingCoachPro />
      </Suspense>
      {showOnboarding && session && (
        <Onboarding
          onDone={(opts) => {
            setShowOnboarding(false);
            if (opts?.start) switchTab('learn');
          }}
        />
      )}
    </ReactLenis>
  );
}