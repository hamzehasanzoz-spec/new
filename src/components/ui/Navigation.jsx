import React, { useState, useEffect } from 'react';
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

export default function Navigation({
  activeTab,
  switchTab,
  isMobile,
  isAdmin = false,
  onSignOut,
}) {
  const [collapsed, setCollapsed] = useState(false);

  // التبويبات الرئيسية (للجوال - شريط سفلي)
  const MAIN_TABS = [
    { id: 'dashboard', label: 'الرئيسية', icon: <Home size={20} />, color: 'text-brand' },
    { id: 'chat', label: 'الدردشة', icon: <MessageSquare size={20} />, color: 'text-brand' },
    { id: 'my-chats', label: 'محادثاتي', icon: <FolderOpen size={20} />, color: 'text-content-muted' },
    { id: 'quiz', label: 'اختبارات', icon: <Target size={20} />, color: 'text-content-muted' },
    { id: 'profile', label: 'حسابي', icon: <User size={20} />, color: 'text-content-muted' },
  ];

  // التبويبات الإضافية (للكمبيوتر - الشريط الجانبي)
  const MORE_TABS = [
    { id: 'files', label: 'ملفاتي', icon: <FolderOpen size={20} />, color: '#3B82F6' },
    { id: 'exam', label: 'محاكاة امتحان', icon: <Clock size={20} />, color: '#8B5CF6' },
    { id: 'bank', label: 'بنك الأخطاء', icon: <AlertCircle size={20} />, color: '#EF4444' },
    { id: 'weekly', label: 'التقرير الأسبوعي', icon: <BarChart2 size={20} />, color: '#10B981' },
    ...(isAdmin ? [{ id: 'admin', label: 'لوحة الإدارة', icon: <ShieldAlert size={20} />, color: '#8B5CF6' }] : []),
  ];

  return (
    <>
      {/* === واجهة الجوال - شريط سفلي (مثل إنستغرام، تيك توك، واتساب) === */}
      {isMobile && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed bottom-0 left-0 right-0 z-[100] pointer-events-auto"
        >
          <div className="bg-surface-card border border-border rounded-3xl p-3 mx-4 mb-6 shadow-xl">
            <div className="flex items-center justify-center gap-4">
              {MAIN_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <motion.button
                    key={tab.id}
                    onClick={() => switchTab(tab.id)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl transition-all duration-200"
                  >
                    <div className={`w-8 h-8 flex items-center justify-center rounded-full transition-all duration-300 ${isActive ? `bg-${tab.color.replace('text-', '')}/10 border border-${tab.color.replace('text-', '')}/20` : 'bg-surface-soft border border-border/30'}`}>
                      {React.cloneElement(tab.icon, {
                        color: isActive ? tab.color : 'text-content-muted',
                        size: 18,
                      })}
                    </div>
                    <span className={`text-[10px] font-bold transition-colors duration-300 ${isActive ? tab.color : 'text-content-muted'}`}>
                      {tab.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </motion.div>
      )}

      {/* === واجهة سطح المكتب - الشريط الجانبي === */}
      {!isMobile && (
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="fixed inset-y-0 right-0 z-[100] flex flex-col w-[280px] bg-surface-card border-l border-border transition-all duration-300"
          style={{ transform: collapsed ? 'translateX(100%)' : 'translateX(0)' }}
        >
          {/* رأس الشريط الجانبي */}
          <div className="p-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center text-brand">
                <ShieldAlert size={16} />
              </div>
              <div className="flex flex-col">
                <h1 className="text-sm font-bold text-content-default">MEDDY</h1>
                <span className="text-xs text-content-muted">BUDDY</span>
              </div>
            </div>
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="p-2 rounded-lg bg-surface-soft border border-border text-content-subtle hover:bg-surface transition-all duration-200"
              title={collapsed ? 'توسيع القائمة' : 'تصغير القائمة'}
            >
              {collapsed ? '⟩' : '⟨'}
            </button>
          </div>

          {/* قائمة التبويبات */}
          <nav className="flex-1 overflow-y-auto p-3">
            {/* المجموعة الرئيسية */}
            <div className="mb-4">
              <h6 className="text-[10px] font-bold text-content-subtle uppercase px-4 mb-2 tracking-wider">الرئيسية</h6>
              <div className="space-y-1">
                {MAIN_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      onClick={() => switchTab(tab.id)}
                      whileHover={{ x: 4 }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive ? 'bg-brand/10 text-brand border border-brand/20' : 'text-content-muted hover:bg-surface hover:text-content-default'}`}
                    >
                      {React.cloneElement(tab.icon, { color: isActive ? tab.color : 'text-content-muted', size: 18 })}
                      <span className={isActive ? 'font-bold' : 'font-medium'}>{tab.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* المجموعة الإضافية */}
            <div className="mb-4">
              <h6 className="text-[10px] font-bold text-content-subtle uppercase px-4 mb-2 tracking-wider">الدراسة</h6>
              <div className="space-y-1">
                {MORE_TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      onClick={() => switchTab(tab.id)}
                      whileHover={{ x: 4 }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive ? 'bg-brand/10 text-brand border border-brand/20' : 'text-content-muted hover:bg-surface hover:text-content-default'}`}
                    >
                      {React.cloneElement(tab.icon, { color: isActive ? tab.color : 'text-content-muted', size: 18 })}
                      <span className={isActive ? 'font-bold' : 'font-medium'}>{tab.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/*group الشخصية */}
            <div className="mb-4">
              <h6 className="text-[10px] font-bold text-content-subtle uppercase px-4 mb-2 tracking-wider">شخصي</h6>
              <div className="space-y-1">
                <motion.button
                  onClick={() => switchTab('profile')}
                  whileHover={{ x: 4 }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${activeTab === 'profile' ? 'bg-brand/10 text-brand border border-brand/20' : 'text-content-muted hover:bg-surface hover:text-content-default'}`}
                >
                  <User size={18} className={activeTab === 'profile' ? 'text-brand' : 'text-content-muted'} />
                  <span className={activeTab === 'profile' ? 'font-bold' : 'font-medium'}>حسابي</span>
                </motion.button>
              </div>
            </div>
          </nav>

          {/* أسفل الشريط الجانبي - تسجيل الخروج */}
          <div className="p-4 border-t border-border">
            <button
              onClick={onSignOut}
              className="flex items-center gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-danger hover:bg-red-500/20 hover:text-danger transition-all duration-200 font-medium text-sm"
            >
              <LogOut size={18} />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        </motion.div>
      )}
    </>
  );
}