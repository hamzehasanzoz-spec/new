import React, { useEffect, useState } from 'react';
import { t } from '../../lib/i18n';
import Logo from '../Logo';
import MoreSheet from './MoreSheet';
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
  LogOut,
  BookOpen,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const MAIN_TABS = [
  { id: 'dashboard', label: 'الرئيسية', icon: Home, color: '#7C3AED' },
  { id: 'learn', label: 'تعلّم', icon: BookOpen, color: '#7C3AED' },
  { id: 'practice', label: 'تدرّب', icon: Target, color: '#B45309' },
  { id: 'profile', label: 'حسابي', icon: User, color: '#7C3AED' },
];

const MORE_TAB = { id: 'more', label: 'المزيد', icon: LayoutGrid, color: '#7C3AED' };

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

/** عنصر التنقل السفلي على الجوال. */
function NavItem({ tab, isActive, onClick, isMore = false, expanded = false }) {
  const Icon = tab.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={!isMore && isActive ? 'page' : undefined}
      aria-haspopup={isMore ? 'dialog' : undefined}
      aria-expanded={isMore ? expanded : undefined}
      aria-controls={isMore && expanded ? 'more-sheet' : undefined}
      className="flex-1 min-w-0 flex flex-col items-center justify-center gap-1 px-1 py-2 rounded-xl transition-colors duration-200"
    >
      <span
        className={`w-9 h-9 flex items-center justify-center rounded-full border transition-all duration-200 ${
          isActive ? 'bg-brand/10 border-brand/25' : 'bg-surface-soft border-border/40'
        }`}
      >
        <Icon size={18} color={iconColor(tab, isActive)} />
      </span>
      <span
        className={`w-full text-center text-[10px] leading-none font-bold truncate whitespace-nowrap ${
          isActive ? 'text-brand' : 'text-content-muted'
        }`}
      >
        {t('nav.' + tab.id)}
      </span>
    </button>
  );
}

/**
 * عنصر الشريط الجانبي على سطح المكتب.
 * في الوضع المضغوط يبقى الاسم مقروءاً لقارئ الشاشة عبر sr-only، ويظهر
 * كتلميح عند المرور بالفأرة — فلا يفقد الزر اسمه أبداً.
 */
function RailItem({ tab, isActive, collapsed, onClick }) {
  const Icon = tab.icon;
  const label = t('nav.' + tab.id);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={isActive ? 'page' : undefined}
      title={collapsed ? label : undefined}
      className={`group flex w-full items-center gap-3 rounded-xl border transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
        collapsed ? 'justify-center px-0 py-2' : 'px-3 py-2'
      } ${
        isActive
          ? 'border-brand/20 bg-brand/10 text-brand'
          : 'border-transparent text-content-muted hover:bg-surface-soft hover:text-content'
      }`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
          isActive ? 'border-brand/20 bg-brand/10' : 'border-border/60 bg-surface-soft'
        }`}
      >
        <Icon size={18} color={iconColor(tab, isActive)} />
      </span>
      <span className={collapsed ? 'sr-only' : 'truncate text-sm font-semibold'}>{label}</span>
    </button>
  );
}

function RailGroup({ label, items, activeTab, collapsed, switchTab }) {
  return (
    <div role="group" aria-label={label}>
      {!collapsed && (
        <div aria-hidden="true" className="px-3 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-wider text-content-subtle">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {items.map((tab) => (
          <RailItem
            key={tab.id}
            tab={tab}
            isActive={activeTab === tab.id}
            collapsed={collapsed}
            onClick={() => switchTab(tab.id)}
          />
        ))}
      </div>
    </div>
  );
}

export default function Navigation({
  activeTab, switchTab, isMobile, isAdmin = false, onSignOut,
  collapsed, onCollapseChange, canCollapse = false, utilities,
}) {
  const studyTabs = isAdmin
    ? [...STUDY_TABS, { id: 'admin', label: 'لوحة الإدارة', icon: ShieldAlert, color: '#7C3AED' }]
    : STUDY_TABS;
  const [moreOpen, setMoreOpen] = useState(false);
  const isMoreActive = studyTabs.some((tab) => tab.id === activeTab);

  useEffect(() => { setMoreOpen(false); }, [activeTab]);
  useEffect(() => { if (!isMobile) setMoreOpen(false); }, [isMobile]);

  return (
    <>
      {/* شريط التنقل السفلي للجوال */}
      {isMobile && (
        <>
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
                  />
                ))}
                <NavItem
                  tab={MORE_TAB}
                  isActive={moreOpen || isMoreActive}
                  expanded={moreOpen}
                  isMore
                  onClick={() => setMoreOpen(true)}
                />
              </div>
            </div>
          </nav>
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
        </>
      )}

      {/* الشريط الجانبي الدائم لسطح المكتب */}
      {!isMobile && (
        <aside
          id="desktop-rail"
          aria-label="التنقل الرئيسي"
          data-rail={collapsed ? 'compact' : 'expanded'}
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            bottom: 0,
            zIndex: 150,
            width: collapsed ? '76px' : '248px',
            backgroundColor: 'var(--surface-card)',
            borderLeft: '1px solid var(--surface-border)',
            boxShadow: 'var(--shadow-xl)',
            display: 'flex',
            flexDirection: 'column',
            transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        >
          <div className={`flex h-16 shrink-0 items-center border-b border-border ${collapsed ? 'justify-center px-2' : 'px-4'}`}>
            <Logo size={30} showText={!collapsed} />
          </div>

          <nav
            aria-label="أقسام التطبيق"
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2.5 space-y-2"
          >
            <RailGroup
              label="الرئيسية"
              items={MAIN_TABS}
              activeTab={activeTab}
              collapsed={collapsed}
              switchTab={switchTab}
            />
            <div className="border-t border-border/70" aria-hidden="true" />
            <RailGroup
              label="الدراسة"
              items={studyTabs}
              activeTab={activeTab}
              collapsed={collapsed}
              switchTab={switchTab}
            />
          </nav>

          <div className="shrink-0 space-y-1 border-t border-border p-2.5">
            {utilities && (
              <div className={`flex pb-1 ${collapsed ? 'justify-center' : 'justify-start'}`}>
                {utilities}
              </div>
            )}
            <button
              type="button"
              onClick={onSignOut}
              title={collapsed ? 'تسجيل الخروج' : undefined}
              aria-label="تسجيل الخروج"
              className={`flex w-full items-center gap-3 rounded-xl border border-transparent text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/40 ${
                collapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'
              }`}
            >
              <LogOut size={18} />
              <span className={collapsed ? 'sr-only' : 'text-sm font-semibold'}>تسجيل الخروج</span>
            </button>

            {canCollapse && (
              <button
                type="button"
                onClick={() => onCollapseChange?.(!collapsed)}
                aria-expanded={!collapsed}
                aria-controls="desktop-rail"
                aria-label={collapsed ? 'توسيع القائمة' : 'طيّ القائمة'}
                title={collapsed ? 'توسيع القائمة' : 'طيّ القائمة'}
                className={`flex w-full items-center gap-3 rounded-xl border border-transparent text-content-subtle transition-colors hover:bg-surface-soft hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60 ${
                  collapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'
                }`}
              >
                {collapsed ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                <span className={collapsed ? 'sr-only' : 'text-xs font-semibold'}>
                  {collapsed ? 'توسيع القائمة' : 'طيّ القائمة'}
                </span>
              </button>
            )}
          </div>
        </aside>
      )}
    </>
  );
}
