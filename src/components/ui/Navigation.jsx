import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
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
} from 'lucide-react';

const MAIN_TABS = [
  { id: 'dashboard', label: 'الرئيسية', icon: Home, color: 'text-brand' },
  { id: 'chat', label: 'الدردشة', icon: MessageSquare, color: 'text-brand' },
  { id: 'my-chats', label: 'محادثاتي', icon: FolderOpen, color: 'text-brand' },
  { id: 'quiz', label: 'اختبارات', icon: Target, color: 'text-brand' },
  { id: 'profile', label: 'حسابي', icon: User, color: 'text-brand' },
];

const STUDY_TABS = [
  { id: 'files', label: 'ملفاتي', icon: FolderOpen, color: '#3B82F6' },
  { id: 'exam', label: 'محاكاة امتحان', icon: Clock, color: '#8B5CF6' },
  { id: 'bank', label: 'بنك الأخطاء', icon: AlertCircle, color: '#EF4444' },
  { id: 'weekly', label: 'التقرير الأسبوعي', icon: BarChart2, color: '#10B981' },
];

function iconColor(tab, isActive) {
  if (!isActive) return 'var(--content-muted)';
  return tab.color.startsWith('#') ? tab.color : 'var(--brand)';
}

function NavItem({ tab, isActive, onClick, compact = false }) {
  const Icon = tab.icon;
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={compact ? { scale: 1.03 } : { x: 4 }}
      whileTap={{ scale: 0.97 }}
      aria-current={isActive ? 'page' : undefined}
      className={
        compact
          ? 'flex-1 min-w-0 flex flex-col items-center justify-center gap-1 px-1 py-2 rounded-xl transition-colors duration-200'
          : `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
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
        <Icon size={compact ? 18 : 18} color={iconColor(tab, isActive)} />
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
        {tab.label}
      </span>
    </motion.button>
  );
}

export default function Navigation({ activeTab, switchTab, isMobile, isAdmin = false, onSignOut, collapsed, onCollapseChange }) {
  const studyTabs = isAdmin
    ? [...STUDY_TABS, { id: 'admin', label: 'لوحة الإدارة', icon: ShieldAlert, color: '#8B5CF6' }]
    : STUDY_TABS;

  return (
    <>
      {/* شريط التنقل السفلي للجوال */}
      {isMobile && (
        <motion.nav
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          aria-label="التنقل السفلي"
          className="fixed bottom-0 left-0 right-0 z-[100] pointer-events-auto"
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
        </motion.nav>
      )}

      {/* الشريط الجانبي لسطح المكتب - قابل للانهيار والتوسيع */}
      {!isMobile && (
        <>
          <motion.aside
            key={collapsed ? 'collapsed-sidebar' : 'expanded-sidebar'}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: collapsed ? 280 : 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            aria-label="القائمة الجانبية"
            className="fixed inset-y-0 right-0 z-[100] flex flex-col w-[280px] bg-surface-card border-l border-border shadow-xl"
          >
            <div className="p-4 border-b border-border flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-brand/10 flex items-center justify-center text-brand">
                  <ShieldAlert size={18} />
                </div>
                <div className="flex flex-col leading-tight">
                  <h1 className="text-sm font-extrabold text-content-default">MEDDY</h1>
                  <span className="text-[11px] font-bold text-brand tracking-wider">BUDDY</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCollapseChange?.(true)}
                title="تصغير القائمة"
                aria-label="تصغير القائمة"
                className="w-8 h-8 rounded-lg bg-surface-soft border border-border text-content-subtle hover:bg-surface-soft hover:text-brand transition-all duration-200 flex items-center justify-center"
              >
                ›
              </button>
            </div>

            {collapsed ? null : (
              <nav className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3" aria-label="القائمة الرئيسية">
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

                <div className="mb-2">
                  <h6 className="text-[10px] font-extrabold text-content-subtle uppercase px-3 mb-2 tracking-wider">شخصي</h6>
                  <div className="space-y-1">
                    <NavItem
                      tab={MAIN_TABS[4]}
                      isActive={activeTab === 'profile'}
                      onClick={() => switchTab('profile')}
                    />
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
          </motion.aside>

          {collapsed && (
            <button
              type="button"
              onClick={() => onCollapseChange?.(false)}
              title="توسيع القائمة"
              aria-label="توسيع القائمة"
              className="fixed top-4 right-4 z-[110] w-10 h-10 rounded-xl border border-border bg-surface-card text-brand shadow-lg flex items-center justify-center hover:bg-surface-soft hover:border-brand hover:scale-110 transition-all duration-200"
            >
              <Menu size={20} />
            </button>
          )}
        </>
      )}
    </>
  );
}
