import React, { useEffect, useRef } from 'react';
import { t } from '../../lib/i18n';
import {
  Activity,
  Home,
  MessageSquare,
  FolderOpen,
  Target,
  Clock,
  AlertCircle,
  User,
  BarChart2,
  ShieldAlert,
  Menu,
  LogOut,
  X,
  BookOpen,
} from 'lucide-react';

const MAIN_TABS = [
  { id: 'dashboard', label: 'الرئيسية', icon: Home, color: '#7C3AED' },
  { id: 'learn', label: 'تعلّم', icon: BookOpen, color: '#7C3AED' },
  { id: 'practice', label: 'تدرّب', icon: Target, color: '#B45309' },
  { id: 'profile', label: 'حسابي', icon: User, color: '#7C3AED' },
];

const STUDY_TABS = [
  { id: 'chat', label: 'المدرّب', icon: MessageSquare, color: '#7C3AED' },
  { id: 'my-chats', label: 'محادثاتي', icon: FolderOpen, color: '#2563EB' },
  { id: 'files', label: 'ملفاتي', icon: FolderOpen, color: '#2563EB' },
  { id: 'exam', label: 'محاكاة امتحان', icon: Clock, color: '#7C3AED' },
  { id: 'bank', label: 'بنك الأخطاء', icon: AlertCircle, color: '#DC2626' },
  { id: 'weekly', label: 'التقرير الأسبوعي', icon: BarChart2, color: '#0F766E' },
  { id: 'insights', label: 'رؤى التعلّم', icon: Activity, color: '#0F766E' },
];

function iconColor(tab, isActive) {
  if (!isActive) return 'var(--content-muted)';
  return tab.color;
}

function NavItem({ tab, isActive, onClick, compact = false }) {
  const Icon = tab.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      className={
        compact
          ? 'flex-1 min-w-0 flex flex-col items-center justify-center gap-1 px-1 py-2 rounded-xl transition-colors duration-200'
          : `w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
              isActive
                ? 'bg-brand/10 text-brand border border-brand/20'
                : 'text-content-muted hover:bg-surface hover:text-content-default'
            }`
      }
    >
      <span
        className={
          compact
            ? `w-9 h-9 flex items-center justify-center rounded-full border transition-all duration-200 ${
                isActive ? 'bg-brand/10 border-brand/25' : 'bg-surface-soft border-border/40'
              }`
            : 'w-5 h-5 flex items-center justify-center shrink-0'
        }
      >
        <Icon size={18} color={iconColor(tab, isActive)} />
      </span>
      <span
        className={
          compact
            ? `w-full text-center text-[10px] leading-none font-bold truncate whitespace-nowrap ${
                isActive ? 'text-brand' : 'text-content-muted'
              }`
            : isActive
              ? 'font-bold'
              : 'font-medium'
        }
      >
        {t('nav.' + tab.id)}
      </span>
    </button>
  );
}

export default function Navigation({ activeTab, switchTab, isMobile, isAdmin = false, onSignOut, collapsed, onCollapseChange }) {
  const studyTabs = isAdmin
    ? [...STUDY_TABS, { id: 'admin', label: 'لوحة الإدارة', icon: ShieldAlert, color: '#7C3AED' }]
    : STUDY_TABS;

  const reopenRef = useRef(null);

  // عند طيّ القائمة يختفي زر الطيّ معها، فننقل التركيز إلى زر التوسيع
  // كي لا يفقده مستخدمو لوحة المفاتيح.
  useEffect(() => {
    if (collapsed) reopenRef.current?.focus?.({ preventScroll: true });
  }, [collapsed]);

  return (
    <>
      {/* شريط التنقل السفلي للجوال */}
      {isMobile && (
        <nav
          aria-label="التنقل السفلي"
          className="fixed bottom-0 left-0 right-0 z-[100] pointer-events-auto"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        >
          <div className="bg-surface-card/95 backdrop-blur-md border border-border rounded-3xl p-2.5 mx-3 mb-4 shadow-xl">
            <div className="flex items-stretch justify-between gap-0.5 w-full">
              {MAIN_TABS.map((tab) => (
                <NavItem
                  key={tab.id}
                  tab={tab}
                  isActive={activeTab === tab.id}
                  onClick={() => switchTab(tab.id)}
                  compact
                />
              ))}
            </div>
          </div>
        </nav>
      )}

      {/* الشريط الجانبي لسطح المكتب */}
      {!isMobile && (
        <>
          <aside
            id="desktop-sidebar"
            aria-label="القائمة الجانبية"
            aria-hidden={collapsed || undefined}
            style={{
              position: 'fixed',
              top: '80px',
              right: 0,
              bottom: 0,
              zIndex: 150,
              width: '280px',
              backgroundColor: 'var(--surface-card)',
              borderLeft: '1px solid var(--surface-border)',
              boxShadow: 'var(--shadow-xl)',
              display: 'flex',
              flexDirection: 'column',
              transform: collapsed ? 'translateX(280px)' : 'translateX(0)',
              // visibility يمنع وصول Tab إلى عناصر مخفية خارج الشاشة،
              // ويبقى الانتقال مرئياً لأن visibility تتغيّر في نهاية المدّة.
              visibility: collapsed ? 'hidden' : 'visible',
              transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), visibility 0.3s',
            }}
          >
            <div className="p-4 border-b border-border flex items-center justify-between shrink-0">
              <span className="text-sm font-extrabold text-content-default">القائمة</span>
              <button
                type="button"
                onClick={() => onCollapseChange?.(true)}
                title="إغلاق القائمة"
                aria-label="إغلاق القائمة"
                className="w-8 h-8 rounded-lg bg-surface-soft border border-border text-content-subtle hover:text-danger transition-all duration-200 flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            {!collapsed && (
              <nav
                className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3"
                aria-label="القائمة الرئيسية"
                data-lenis-prevent
              >
                <div className="mb-4">
                  <h6 className="text-[10px] font-extrabold text-content-subtle uppercase px-3 mb-2 tracking-wider">الرئيسية</h6>
                  <div className="space-y-1">
                    {MAIN_TABS.map((tab) => (
                      <NavItem
                        key={tab.id}
                        tab={tab}
                        isActive={activeTab === tab.id}
                        onClick={() => switchTab(tab.id)}
                      />
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <h6 className="text-[10px] font-extrabold text-content-subtle uppercase px-3 mb-2 tracking-wider">الدراسة</h6>
                  <div className="space-y-1">
                    {studyTabs.map((tab) => (
                      <NavItem
                        key={tab.id}
                        tab={tab}
                        isActive={activeTab === tab.id}
                        onClick={() => switchTab(tab.id)}
                      />
                    ))}
                  </div>
                </div>
              </nav>
            )}

            <div className="p-4 border-t border-border shrink-0">
              <button
                type="button"
                onClick={onSignOut}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-danger/10 border border-danger/20 text-danger hover:bg-danger/20 transition-all duration-200 font-semibold text-sm"
              >
                <LogOut size={18} />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          </aside>

          {collapsed && (
            <button
              ref={reopenRef}
              type="button"
              onClick={() => onCollapseChange?.(false)}
              title="توسيع القائمة"
              aria-label="توسيع القائمة"
              aria-expanded={false}
              aria-controls="desktop-sidebar"
              style={{
                position: 'fixed',
                top: '96px',
                right: '16px',
                zIndex: 160,
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                border: '1px solid var(--surface-border)',
                backgroundColor: 'var(--surface-card)',
                color: 'var(--brand)',
                boxShadow: 'var(--shadow-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Menu size={20} />
            </button>
          )}
        </>
      )}
    </>
  );
}