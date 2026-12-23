import React, { useState, useEffect, useRef, Suspense } from 'react';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { bindLeaveGuard } from './lib/leaveGuard';
import { scrollBehavior } from './lib/motionPref';
import { applyLang, t } from './lib/i18n';
import { toast, confirmDialog } from './lib/toast';
import { track } from './lib/analytics';
import { coachMascotAPI } from './lib/mascotApi';
import { shouldPrefetch, runWhenIdle, warmModules } from './lib/prefetch';
import Landing from './components/Landing';
import OfflineBanner from './components/ui/OfflineBanner';
import LoadingState from './components/ui/LoadingState';
import { shouldShowOnboarding } from './lib/onboardingState';
import { Button } from './components/ui';
import useAppAuth from './features/app/useAppAuth';
import ScreenFallback from './features/app/ScreenFallback';

// التحميل الكسول للصفحات الثقيلة لتقليل حجم الحزمة الأولية
const importAppLayout = () => import('./features/app/AppLayout');
const importAuthScreen = () => import('./features/app/AuthScreen');
const importDashboard = () => import('./components/Dashboard');
const importProfile = () => import('./components/Profile');
const importLearn = () => import('./features/learn/LearnPath');
const importPractice = () => import('./features/challenge/ChallengeHub');
const importChat = () => import('./components/ChatCoach');

const AppLayout = lazyWithRetry(importAppLayout);
const AuthScreen = lazyWithRetry(importAuthScreen);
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
const Insights = lazyWithRetry(() => import('./features/insights/Insights'));

const TAB_ALIASES = { games: 'practice', challenge: 'practice' };

// تبويبات التطبيق وقائمة "مفاتيح" أسمائها. الأسماء نفسها تعيش في i18n وحده،
// فلا يتفرّع عنوان المستند عن اسم التبويب في الشريط.
const TAB_KEYS = new Set([
  'learn', 'dashboard', 'chat', 'my-chats', 'files',
  'practice', 'exam', 'bank', 'weekly', 'insights', 'profile', 'admin',
]);

export default function App() {
  const [activeTab, setActiveTab] = useState(() => {
    const raw = (typeof window !== 'undefined' ? window.location.hash.replace(/^#\/?/, '') : '') || 'dashboard';
    const h = TAB_ALIASES[raw] || raw;
    return TAB_KEYS.has(h) ? h : 'dashboard';
  });
  const [activeWork, setActiveWork] = useState(null);
  const [waitlistStatus, setWaitlistStatus] = useState('none');
  const [showLanding, setShowLanding] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const auth = useAppAuth({ onSignedOut: () => setShowLanding(true) });
  const { session, profile, loading, recovery, fetchProfile } = auth;

  // إظهار التعريف المتحرك مرة واحدة بعد الدخول
  useEffect(() => {
    if (session && profile && shouldShowOnboarding()) setShowOnboarding(true);
  }, [session, profile]);

  // ابدأ تنزيل هيكل التطبيق فور معرفة الجلسة بالتوازي مع جلب الملف الشخصي
  useEffect(() => {
    if (session) importAppLayout().catch(() => {});
  }, [session]);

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
      coachMascotAPI.idle();
      setActiveTab(TAB_KEYS.has(h) ? h : '__notfound__');
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // عنوان الصفحة + نقل التركيز إلى المحتوى عند تغيير التبويب (لقارئ الشاشة)
  const firstTabRender = useRef(true);
  useEffect(() => {
    const label = TAB_KEYS.has(activeTab) ? t('nav.' + activeTab) : '';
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

  // قمع النمو: زيارة الصفحة التعريفية تُقاس مرة واحدة لكل تحميل، بلا معرّفات.
  const landingTracked = useRef(false);
  useEffect(() => {
    if (session || !showLanding || waitlistStatus !== 'none' || landingTracked.current) return;
    landingTracked.current = true;
    track('landing_view', {});
  }, [session, showLanding, waitlistStatus]);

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

    coachMascotAPI.idle();
    setActiveTab(target);
    if (typeof window !== 'undefined') window.location.hash = '/' + target;
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  };

  // الإشعارات المنبثقة تمر عبر الناقل الموحّد (GlobalToastHost)
  const addToast = (type, message, duration) => {
    const emit = type === 'error' ? toast.error : type === 'success' ? toast.success : toast.info;
    emit(message, duration);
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
            coachMascotAPI.idle();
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
      {activeTab === 'exam' && <Exam profile={profile} session={session} setActiveWork={setActiveWork} switchTab={switchTab} />}
      {activeTab === 'insights' && <Insights profile={profile} switchTab={switchTab} />}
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
    return <LoadingState full />;
  }

  // شاشة تعيين كلمة مرور جديدة (رابط الاستعادة من البريد)
  if (recovery && session) {
    return (
      <Suspense fallback={<LoadingState full label="جارٍ فتح شاشة الاستعادة..." />}>
        <PasswordRecovery
          onDone={auth.finishRecovery}
          onCancel={auth.finishRecovery}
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
            onSuccess={() => {}}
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
      <Suspense fallback={<LoadingState full label="جارٍ فتح شاشة الدخول..." />}>
        <AuthScreen
          auth={auth}
          onBackToLanding={() => {
            setShowLanding(true);
            auth.setIsSignUp(false);
            auth.setAuthError('');
          }}
          onWaitlist={() => {
            setWaitlistStatus('in_progress');
            setShowLanding(false);
          }}
        />
      </Suspense>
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
    <Suspense fallback={<LoadingState full label="جارٍ تجهيز مساحتك..." />}>
      <AppLayout
        session={session}
        profile={profile}
        activeTab={activeTab}
        switchTab={switchTab}
        onSignOut={auth.handleSignOut}
        activeWork={activeWork}
        showOnboarding={showOnboarding}
        onOnboardingDone={(opts) => {
          setShowOnboarding(false);
          if (opts?.start) switchTab('learn');
        }}
      >
        {renderContent()}
      </AppLayout>
    </Suspense>
  );
}
