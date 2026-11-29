import React from 'react';
import { motion } from 'framer-motion';
import { Sun, Moon } from 'lucide-react';

export default function ThemeToggle({ variant = 'icon' }) {
  if (variant === 'icon') {
    return (
      <button
        onClick={() => {
          const current = document.documentElement.getAttribute('data-theme');
          const next = current === 'dark' ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', next);
          localStorage.setItem('theme', next);
        }}
        title="تغيير الوضع"
        className="p-2 rounded-xl bg-surface-soft border border-border text-content-default hover:bg-surface transition-all duration-200 flex items-center justify-center"
        style={{
          width: 38,
          height: 38,
          backdropFilter: 'blur(8px)',
        }}
      >
        {document.documentElement.getAttribute('data-theme') === 'dark' ? (
          <Sun className="w-5 h-5 text-brand" />
        ) : (
          <Moon className="w-5 h-5 text-brand" />
        )}
      </button>
    );
  }

  return (
    <button
      onClick={() => {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
      }}
      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-soft border border-border text-content-default hover:bg-surface transition-all duration-200 flex items-center justify-center"
    >
      {document.documentElement.getAttribute('data-theme') === 'dark' ? (
        <Sun className="w-5 h-5 text-brand" />
      ) : (
        <Moon className="w-5 h-5 text-brand" />
      )}
      <span className="text-sm font-medium">{document.documentElement.getAttribute('data-theme') === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
    </button>
  );
}