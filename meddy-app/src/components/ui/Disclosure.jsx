import React, { useId, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { feedback } from '../../lib/feedback';
import { useMotionReduced } from '../../hooks/useMotionReduced';

/**
 * Disclosure — قسم ثانوي قابل للفتح والإغلاق.
 *
 * الهدف: إخفاء التفاصيل غير الضرورية خلف نقرة واحدة حتى تبقى الشاشة
 * مركّزة على الإجراء الأساسي. يستخدم aria-expanded/aria-controls للوصولية.
 *
 * @param {object} props
 * @param {string} props.title عنوان القسم
 * @param {string} [props.description] سطر توضيحي قصير
 * @param {React.ComponentType} [props.icon] أيقونة Lucide
 * @param {React.ReactNode} props.children المحتوى المخفي
 * @param {boolean} [props.defaultOpen]
 */
export default function Disclosure({
  title,
  description,
  icon: Icon,
  children,
  defaultOpen = false,
  className = '',
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();
  const reduceMotion = useMotionReduced();

  return (
    <section className={`overflow-hidden rounded-xl border border-border bg-surface-card ${className}`}>
      <button
        type="button"
        onClick={() => {
          feedback.tap();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 p-4 text-right transition-colors hover:bg-surface-soft/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60"
      >
        {Icon && (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <Icon size={17} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-content">{title}</span>
          {description && (
            <span className="mt-0.5 block text-xs leading-relaxed text-content-muted">{description}</span>
          )}
        </span>
        <ChevronDown
          size={18}
          aria-hidden="true"
          className={`shrink-0 text-content-subtle transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <m.div
            id={panelId}
            initial={reduceMotion ? false : { height: 0, opacity: 0 }}
            animate={reduceMotion ? false : { height: 'auto', opacity: 1 }}
            exit={reduceMotion ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-border p-4">{children}</div>
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
