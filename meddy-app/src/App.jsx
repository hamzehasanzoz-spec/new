import React, { useState, useEffect, Suspense, lazy } from 'react';
import { supabase } from './lib/supabase';
import Waitlist from './components/Waitlist';
import Questionnaire from './components/Questionnaire';
import Dashboard from './components/Dashboard';
import ChatCoach from './components/ChatCoach';
import Logo from './components/Logo';
import { useIsMobile } from './hooks/useMediaQuery';
import { useTheme } from './hooks/useTheme';
import ThemeToggle from './components/ui/ThemeToggle';
import LanguageToggle from './components/ui/LanguageToggle';
import { applyLang, getLang } from './lib/i18n';
import MyConversations from './components/MyConversations';
import Landing from './components/Landing';
import AdminDashboard from './components/AdminDashboard';
import FilesLibrary from './features/admin/FilesLibrary';
import Navigation from './components/ui/Navigation';
import ErrorBoundary from './components/ErrorBoundary';
import GlobalToastHost from './components/ui/GlobalToastHost';
import FloatingCoachPro from './components/FloatingCoachPro';
import Onboarding, { shouldShowOnboarding } from './components/Onboarding';
import { toast, confirmDialog } from './lib/toast';
import { Button, Input, Card, ToastContainer } from './components/ui';
import { ReactLenis } from 'lenis/react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, LogIn, UserPlus } from 'lucide-react';

// التحميل الكسول للصفحات الثقيلة لتقليل حجم الحزمة الأولية
const Profile = lazy(() => import('./components/Profile'));
const QuizBank = lazy(() => import('./components/QuizBank'));
const WeeklyCheckin = lazy(() => import('./components/WeeklyCheckin'));
const Exam = lazy(() => import('./components/Exam'));
const Challenge = lazy(() => import('./features/challenge/ChallengeHub'));
const Learn = lazy(() => import('./features/learn/LearnPath'));

const TAB_ALIASES = { games: 'challenge' };

const PAGE_TITLES = {
  learn: 'مسار التعلّم',
  dashboard: 'الرئيسية',
  chat: 'الدردشة',
  'my-chats': 'محادثاتي',
  files: 'المكتبة',
  challenge: 'التحدي',
  exam: 'محاكاة امتحان',
  bank: 'بنك الأخطاء',
  weekly: 'التقرير الأسبوعي',
  profile: 'حسابي',
  admin: 'لوحة الإدارة',
};

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(() => {
    const raw = (typeof window !== 'undefined' ? window.location.hash.replace(/^#\/?/, '') : '') || 'dashboard';
    const h = TAB_ALIASES[raw] || raw;
    return PAGE_TITLES[h] ? h : 'dashboard';
  });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [activeWork, setActiveWork] = useState(null);
  const [waitlistStatus, setWaitlistStatus] = useState('none');
  const [waitlistName, setWaitlistName] = useState('');
  const [showLanding, setShowLanding] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const isMobile = useIsMobile();
  const [collapsedDesktop, setCollapsedDesktop] = useState(false);
  useTheme(); // تهيئة الوضع الفاتح/الليلي بشكل موحد في كل الشاشات

  // إظهار التعريف المتحرك مرة واحدة بعد الدخول
  useEffect(() => {
    if (session && profile && shouldShowOnboarding()) setShowOnboarding(true);
  }, [session, profile]);

  // تطبيق اللغة والاتجاه عند الإقلاع
  useEffect(() => {
    applyLang(getLang());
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

  // نظام المصادقة
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchProfile(session.user.id);
      else setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setSession(session);
      if (session) {
        fetchProfile(session.user.id);
      } else {
        setProfile(null);
        setLoading(false);
        setShowLanding(true);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId) => {
    try {
      const { data } = await supabase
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
    setLoading(true);
    try {
      if (isSignUp) {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        toast.success('تم التسجيل!');
        setIsSignUp(false);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
    } catch (err) {
      toast.error('خطأ في المصادقة: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const switchTab = async (newTab) => {
    const target = TAB_ALIASES[newTab] || newTab;
    if (target === activeTab) return;

    if (activeWork) {
      const confirmed = await confirmDialog(
        `⚠️ أنت في وسط ${activeWork.type}.\n\nإذا غادرت الآن، ستفقد كل التقدم.\n\nهل تريد المغادرة؟`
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
      {activeTab === 'learn' && <Learn profile={profile} session={session} />}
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
      {activeTab === 'challenge' && <Challenge session={session} profile={profile} switchTab={switchTab} />}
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

  // ═══ Landing Page ═══
  if (!session && showLanding && waitlistStatus === 'none') {
    return (
      <Landing
        onEnter={(isSignup) => {
          if (isSignup) {
            setWaitlistStatus('in_progress');
          } else {
            setShowLanding(false);
          }
        }}
      />
    );
  }

  // ═══ Waitlist Page ═══
  if (!session && waitlistStatus === 'in_progress') {
    return (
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
    );
  }

  // ═══ Login Page ═══
  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-surface" dir="rtl">
        <div className="w-full max-w-md">
          <Card variant="elevated" className="p-8 text-center">
            <div className="flex justify-center mb-6">
              <Logo size={64} showText={false} />
            </div>

            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold text-content mb-2">MEDDY BUDDY</h1>
              <p className="text-sm text-content-muted">
                منصة الدراسة الذكية لطلاب الجامعات السورية
              </p>
            </div>

            <form onSubmit={handleAuth} className="flex flex-col gap-4">
              <div className="relative">
                <Mail className="absolute right-3 top-1/2 -translate-y-1/2 text-content-muted" size={18} />
                <Input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="pr-10"
                  label="البريد الإلكتروني"
                />
              </div>
              <div className="relative">
                <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-content-muted" size={18} />
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pr-10"
                  label="كلمة المرور"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={loading}
                className="mt-2 w-full"
              >
                {isSignUp ? <UserPlus size={18} /> : <LogIn size={18} />}
                {isSignUp ? 'إنشاء حساب جديد' : 'تسجيل الدخول'}
              </Button>
            </form>

            <div className="text-center mt-6 pt-6 border-t border-border">
              <p className="text-sm text-content-muted">
                {isSignUp ? 'لديك حساب بالفعل؟' : 'ليس لديك حساب؟'}{' '}
                <button
                  type="button"
                  onClick={() => setIsSignUp(!isSignUp)}
                  className="text-brand font-semibold hover:text-brand-hover"
                >
                  {isSignUp ? 'تسجيل الدخول' : 'أنشئ حساباً'}
                </button>
              </p>
            </div>

            <div className="text-center mt-4">
              <button
                type="button"
                onClick={() => {
                  setWaitlistStatus('in_progress');
                  setShowLanding(false);
                }}
                className="text-xs text-brand font-semibold hover:underline"
              >
                ← ليس لديك حساب؟ احجز مقعدك في النسخة التجريبية
              </button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ═══ Questionnaire ═══
  if (!profile || !profile.questionnaire_completed) {
    return <Questionnaire session={session} onComplete={() => fetchProfile(session.user.id)} />;
  }

  // ═══ Main Application Layout ═══
  return (
    <ReactLenis root>
      {/* رابط التخطي للمحتوى الرئيسي (للمستخدمين الذين يتنقلون بلوحة المفاتيح) */}
      <a href="#main-content" className="skip-link sr-only">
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
                  <LanguageToggle variant="icon" />
                </div>
              </div>
            </header>

            <Navigation
              activeTab={activeTab}
              switchTab={switchTab}
              isMobile={false}
              isAdmin={profile?.role === 'admin'}
              onSignOut={() => supabase.auth.signOut()}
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
                  ⏸️ {activeWork.type} قيد التنفيذ — لا تغادر الصفحة
                </div>
              )}

              <main id="main-content" style={{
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
                      <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                      >
                        {renderContent()}
                      </motion.div>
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
              <nav className="sticky top-0 z-50 bg-surface/90 backdrop-blur-md border-b border-border p-4">
                <div className="max-w-6xl mx-auto px-4">
                  <div className="flex items-center justify-between h-16">
                    <div className="flex items-center gap-2">
                      <Logo size={32} />
                    </div>
                    <div className="flex items-center gap-2">
                      <ThemeToggle variant="icon" />
                      <LanguageToggle variant="icon" />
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
                  ⏸️ {activeWork.type} قيد التنفيذ — لا تغادر الصفحة
                </div>
              )}

              <main id="main-content" style={{
                padding: '20px 20px 110px',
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
                      <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                      >
                        {renderContent()}
                      </motion.div>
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
                onSignOut={() => supabase.auth.signOut()}
              />
            </div>
          </>
        )}
      </div>
      <GlobalToastHost />
      {/* الماسوك الطافي (MEDDY BUDDY) - يظهر للطالب في كل صفحة */}
      <FloatingCoachPro />
      {showOnboarding && session && <Onboarding onDone={() => setShowOnboarding(false)} />}
    </ReactLenis>
  );
}