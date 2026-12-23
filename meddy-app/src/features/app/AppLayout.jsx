import React, { Suspense, useEffect, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { LayoutGrid, Pause } from 'lucide-react';
import Logo from '../../components/Logo';
import ThemeToggle from '../../components/ui/ThemeToggle';
import Navigation, { getStudyTabs } from '../../components/ui/Navigation';
import MoreSheet from '../../components/ui/MoreSheet';
import ErrorBoundary from '../../components/ErrorBoundary';
import GlobalToastHost from '../../components/ui/GlobalToastHost';
import OfflineBanner from '../../components/ui/OfflineBanner';
import { t } from '../../lib/i18n';
import { lazyWithRetry } from '../../lib/lazyWithRetry';
import { useIsMobile, useMediaQuery } from '../../hooks/useMediaQuery';
import ScreenFallback from './ScreenFallback';

const FloatingCoachPro = lazyWithRetry(() => import('../../components/FloatingCoachPro'));
const Onboarding = lazyWithRetry(() => import('../../components/Onboarding'));

/** شريط العمل الجاري — تحذير ثابت أعلى المحتوى أثناء جلسة/امتحان. */
function ActiveWorkBanner({ activeWork }) {
  if (!activeWork) return null;
  return (
    <div className="border-b border-warn/20 bg-warn/10 px-4 py-2 text-center text-[0.82em] font-semibold text-warn">
      <span className="inline-flex items-center gap-1.5"><Pause size={14} aria-hidden="true" /> {activeWork.type} قيد التنفيذ — لا تغادر الصفحة</span>
    </div>
  );
}

/** منطقة المحتوى — انتقال بسيط بين التبويبات مع هيكل انتظار موحّد. */
function MainContent({ activeTab, children }) {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <ErrorBoundary>
        <AnimatePresence mode="wait">
          <m.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            {children}
          </m.div>
        </AnimatePresence>
      </ErrorBoundary>
    </Suspense>
  );
}

/**
 * AppLayout — هيكل التطبيق بعد الدخول: شريط جانبي دائم على سطح المكتب،
 * وشريط علوي وسفلي على الجوال، مع الإشعارات والماسوك والتعريف.
 */
export default function AppLayout({
  session,
  profile,
  activeTab,
  switchTab,
  onSignOut,
  activeWork,
  showOnboarding,
  onOnboardingDone,
  children,
}) {
  const isMobile = useIsMobile();
  const isWide = useMediaQuery('(min-width: 1280px)');
  const [collapsedDesktop, setCollapsedDesktop] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const railCollapsed = !isWide || collapsedDesktop;
  const railWidth = railCollapsed ? 76 : 248;
  const studyTabs = getStudyTabs(profile?.role === 'admin');
  const isMoreActive = studyTabs.some((tab) => tab.id === activeTab);

  useEffect(() => { setMoreOpen(false); }, [activeTab]);
  useEffect(() => { if (!isMobile) setMoreOpen(false); }, [isMobile]);

  return (
    <>
      {/* رابط التخطي للمحتوى الرئيسي (للمستخدمين الذين يتنقلون بلوحة المفاتيح) */}
      <a href="#main-content" className="skip-link">
        تخطي إلى المحتوى الرئيسي
      </a>

      <div style={{
        minHeight: '100vh',
        background: 'var(--surface-default)',
        direction: 'rtl',
      }}>
        {/* واجهة سطح المكتب — شريط جانبي دائم + شبكة محتوى */}
        {!isMobile && (
          <>
            <Navigation
              activeTab={activeTab}
              switchTab={switchTab}
              isMobile={false}
              isAdmin={profile?.role === 'admin'}
              onSignOut={onSignOut}
              collapsed={railCollapsed}
              onCollapseChange={setCollapsedDesktop}
              canCollapse={isWide}
              utilities={<ThemeToggle variant="icon" />}
            />

            <div style={{
              paddingRight: `${railWidth}px`,
              transition: 'padding-right 0.25s ease',
              minHeight: '100vh',
            }}>
              <ActiveWorkBanner activeWork={activeWork} />

              <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-[1240px] px-4 py-6 sm:px-6 sm:py-8"
              >
                <MainContent activeTab={activeTab}>{children}</MainContent>
              </main>
            </div>
          </>
        )}

        {/* واجهة الجوال - شريط علوي وسفلي */}
        {isMobile && (
          <div style={{ minHeight: '100vh', background: 'var(--bg)', direction: 'rtl' }}>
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
                    <button
                      type="button"
                      onClick={() => setMoreOpen(true)}
                      aria-haspopup="dialog"
                      aria-expanded={moreOpen}
                      aria-controls={moreOpen ? 'more-sheet' : undefined}
                      aria-label={t('nav.more')}
                      title={t('nav.more')}
                      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold shadow-sm transition-all duration-200 active:scale-95 ${
                        moreOpen || isMoreActive
                          ? 'border-brand/30 bg-brand/10 text-brand'
                          : 'border-border bg-surface-card text-content hover:border-brand/40 hover:bg-surface-soft hover:text-brand'
                      }`}
                    >
                      <LayoutGrid size={17} aria-hidden="true" />
                      <span>{t('nav.more')}</span>
                    </button>
                    <ThemeToggle variant="icon" />
                  </div>
                </div>
              </div>
            </nav>

            <ActiveWorkBanner activeWork={activeWork} />

            <main id="main-content" tabIndex={-1} style={{
              padding: '20px 20px calc(110px + env(safe-area-inset-bottom, 0px))',
              position: 'relative',
            }}>
              <MainContent activeTab={activeTab}>{children}</MainContent>
            </main>

            <Navigation
              activeTab={activeTab}
              switchTab={switchTab}
              isMobile={true}
              isAdmin={profile?.role === 'admin'}
              onSignOut={onSignOut}
            />

            <MoreSheet
              open={moreOpen}
              tabs={studyTabs}
              activeTab={activeTab}
              onClose={() => setMoreOpen(false)}
              onSelect={(id) => {
                setMoreOpen(false);
                switchTab(id);
              }}
              onSignOut={onSignOut ? () => {
                setMoreOpen(false);
                onSignOut();
              } : undefined}
            />
          </div>
        )}
      </div>

      <GlobalToastHost />
      <OfflineBanner />
      {/* الماسوك الطافي (MEDDY BUDDY) - يظهر للطالب في كل صفحة */}
      <Suspense fallback={null}>
        <FloatingCoachPro />
      </Suspense>
      {showOnboarding && session && (
        <Suspense fallback={null}>
          <Onboarding
            onDone={(opts) => {
              onOnboardingDone?.(opts);
            }}
          />
        </Suspense>
      )}
    </>
  );
}
