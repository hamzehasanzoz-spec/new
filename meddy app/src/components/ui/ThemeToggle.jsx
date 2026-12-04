import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

export default function ThemeToggle({ variant = 'icon' }) {
  const { toggleTheme, isDark } = useTheme();
  const label = isDark ? 'الوضع النهاري' : 'الوضع الليلي';

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        title={label}
        aria-label={label}
        className="w-10 h-10 shrink-0 rounded-xl border border-border bg-surface-card text-content shadow-sm flex items-center justify-center transition-all duration-200 hover:bg-surface-soft hover:border-brand/40 hover:text-brand active:scale-95"
      >
        {isDark ? <Sun size={19} /> : <Moon size={19} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-surface-card text-content shadow-sm transition-all duration-200 hover:bg-surface-soft hover:border-brand/40"
    >
      <span className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </span>
      <span className="font-semibold text-sm">{label}</span>
      <span className="mr-auto text-xs text-content-subtle">{isDark ? 'ليلي' : 'نهاري'}</span>
    </button>
  );
}
