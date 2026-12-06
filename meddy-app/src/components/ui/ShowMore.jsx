import React from 'react';
import { motion } from 'framer-motion';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { feedback } from '../../lib/feedback';

/**
 * ShowMore — زر «عرض المزيد (N)» / «عرض أقل» للإفصاح التدريجي.
 *
 * @param {object} props
 * @param {number} props.hiddenCount عدد العناصر المخفية
 * @param {boolean} props.expanded هل القائمة موسّعة
 * @param {function} props.onToggle
 */
export default function ShowMore({ hiddenCount = 0, expanded = false, onToggle }) {
  if (!hiddenCount && !expanded) return null;
  return (
    <div className="flex justify-center">
      <motion.button
        type="button"
        initial={{ opacity: 0, y: 6 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        whileTap={{ scale: 0.97 }}
        onClick={() => {
          feedback.tap();
          if (onToggle) onToggle();
        }}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-card px-5 py-2.5 text-xs font-semibold text-content-muted transition-colors hover:border-brand/40 hover:text-brand"
      >
        {expanded ? (
          <>عرض أقل <ChevronUp size={15} /></>
        ) : (
          <>عرض المزيد ({hiddenCount}) <ChevronDown size={15} /></>
        )}
      </motion.button>
    </div>
  );
}