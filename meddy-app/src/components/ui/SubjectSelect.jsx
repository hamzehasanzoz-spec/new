import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, Plus } from 'lucide-react';

/**
 * SubjectSelect - قائمة منسدلة لاختيار المادة الدراسية
 * - تعرض قائمة المواد المحمّلة (subjectsList)
 * - خيار "مادة مخصصة" يفتح حقل كتابة
 * @param {Array<{name:string}>} subjectsList قائمة المواد
 * @param {string} value القيمة الحالية (اسم المادة)
 * @param {function} onChange دالة التغيير
 * @param {string} error رسالة خطأ
 */
export default function SubjectSelect({ subjectsList = [], value, onChange, error }) {
  const [open, setOpen] = useState(false);
  const [customMode, setCustomMode] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const names = subjectsList.map((s) => s.name).filter(Boolean);
  const isCustomSelected = customMode || (value && !names.includes(value));

  const selectName = (name) => {
    setCustomMode(false);
    setOpen(false);
    onChange(name);
  };

  const enableCustom = () => {
    setCustomMode(true);
    setOpen(false);
    onChange('');
  };

  return (
    <div ref={wrapperRef} className="relative">
      <label className="text-xs font-semibold text-content-muted mb-2 block">المادة الدراسية</label>

      {!isCustomSelected ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`w-full flex items-center justify-between gap-2 bg-surface-soft border rounded-xl px-4 py-3 text-sm font-medium transition-all duration-200 ${
            error ? 'border-danger' : 'border-border hover:border-brand/40'
          } ${value ? 'text-content' : 'text-content-subtle'}`}
        >
          <span className="truncate">{value || 'اختر المادة الدراسية...'}</span>
          <ChevronDown size={16} className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={customValue}
            onChange={(e) => { setCustomValue(e.target.value); onChange(e.target.value); }}
            placeholder="اكتب اسم المادة..."
            aria-label="اسم المادة"
            className="flex-1 bg-surface-soft border border-border rounded-xl px-4 py-3 text-sm text-content placeholder:text-content-subtle focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition-all duration-300"
          />
          <button
            type="button"
            onClick={() => { setCustomMode(false); setCustomValue(''); onChange(names[0] || ''); }}
            className="shrink-0 text-xs font-semibold text-brand hover:underline px-2 py-2"
          >
            إلغاء
          </button>
        </div>
      )}

      {error && <p className="text-xs text-danger mt-1.5 font-medium">{error}</p>}

      {open && (
        <div className="absolute top-full right-0 left-0 mt-2 bg-surface-card border border-border rounded-xl shadow-xl z-30 overflow-hidden max-h-64 overflow-y-auto" data-lenis-prevent>
          {names.length === 0 && (
            <div className="px-4 py-3 text-sm text-content-subtle">لا توجد مواد محمّلة</div>
          )}
          {names.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => selectName(name)}
              className={`w-full flex items-center justify-between gap-2 text-start px-4 py-2.5 text-sm font-medium transition-colors duration-200 ${
                value === name ? 'bg-brand/10 text-brand' : 'text-content-muted hover:bg-surface'
              }`}
            >
              <span className="truncate">{name}</span>
              {value === name && <Check size={16} className="shrink-0" />}
            </button>
          ))}
          <button
            type="button"
            onClick={enableCustom}
            className="w-full flex items-center gap-2 text-start px-4 py-2.5 text-sm font-semibold text-brand border-t border-border hover:bg-brand/5 transition-colors duration-200"
          >
            <Plus size={16} />
            مادة مخصصة (كتابة يدوية)
          </button>
        </div>
      )}
    </div>
  );
}