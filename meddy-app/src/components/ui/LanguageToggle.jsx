import React, { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';
import { getLang, setLang } from '../../lib/i18n';

export default function LanguageToggle({ variant = 'icon' }) {
  const [lang, setL] = useState(getLang());

  useEffect(() => {
    const h = () => setL(getLang());
    window.addEventListener('meddy-lang-change', h);
    return () => window.removeEventListener('meddy-lang-change', h);
  }, []);

  const toggle = () => setLang(lang === 'ar' ? 'en' : 'ar');
  const label = lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية';

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={toggle}
        title={label}
        aria-label={label}
        className="w-10 h-10 shrink-0 rounded-xl border border-border bg-surface-card text-content shadow-sm flex items-center justify-center transition-all duration-200 hover:bg-surface-soft hover:border-brand/40 hover:text-brand active:scale-95"
      >
        <Languages size={19} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-border bg-surface-card text-content shadow-sm transition-all duration-200 hover:bg-surface-soft hover:border-brand/40"
    >
      <span className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center shrink-0">
        <Languages size={18} />
      </span>
      <span className="font-semibold text-sm">{lang === 'ar' ? 'العربية' : 'English'}</span>
    </button>
  );
}