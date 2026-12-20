import React from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { BookOpen, ChevronDown } from 'lucide-react';
import { Panel } from '../../components/ui/Page';

/** تهيئة المادة: لوحة قابلة للفتح تعرض المقدمة والمواضيع والنصيحة. */
export default function StagePrimer({ primer, open, onToggle }) {
  return (
    <Panel className="p-4">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2"
      >
        <span className="flex items-center gap-2 text-sm font-bold text-content">
          <BookOpen size={16} className="text-brand" /> تهيئة المادة
        </span>
        <ChevronDown
          size={16}
          className={`text-content-subtle transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="space-y-3 pt-3">
              <p className="text-sm leading-relaxed text-content-muted">{primer.intro}</p>
              {primer.topics.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {primer.topics.map((tp) => (
                    <span
                      key={tp}
                      className="rounded-md bg-brand/10 px-2 py-1 text-[11px] font-semibold text-brand"
                    >
                      {tp}
                    </span>
                  ))}
                </div>
              )}
              <p className="border-t border-border pt-2 text-[11px] text-content-subtle">{primer.tip}</p>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </Panel>
  );
}
