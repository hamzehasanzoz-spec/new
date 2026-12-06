import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Lock, Play, Star } from 'lucide-react';
import { spring, press } from '../../lib/motion/tokens';
import { feedback } from '../../lib/feedback';

/**
 * PathNode — عقدة مسار بحالات: done | current | locked | partial
 *
 * - done:    أخضر + علامة ✓ + Trial متقطّع
 * - current: بنفسجي + حلقة نابضة + أيقونة Play + «ابدأ» فوقها
 * - locked:  رمادي + قفل (اهتزاز خفيف عند الضغط)
 * - partial: ذهبي + نجمة (محتوى ناقص)
 *
 * @param {object} props
 * @param {object} props.node  عقدة من buildPathLayout
 * @param {number} props.size  قطر العقدة
 * @param {function} props.onPress
 */
export default function PathNode({ node, size = 68, onPress }) {
  const [shake, setShake] = useState(0);
  const { state } = node;
  const isDone = state === 'done';
  const isCurrent = state === 'current';
  const isLocked = state === 'locked';
  const isPartial = state === 'partial';

  const palette = isDone
    ? { bg: 'var(--accent)', ring: 'rgba(20,184,166,0.35)', fg: '#fff' }
    : isCurrent
      ? { bg: 'var(--brand)', ring: 'rgba(139,92,246,0.40)', fg: '#fff' }
      : isPartial
        ? { bg: 'var(--gold)', ring: 'rgba(245,179,1,0.35)', fg: '#fff' }
        : { bg: 'var(--surface-soft)', ring: 'rgba(0,0,0,0)', fg: 'var(--content-subtle)' };

  const handlePress = () => {
    if (isLocked) {
      feedback.error();
      setShake((s) => s + 1);
      return;
    }
    feedback.tap();
    if (onPress) onPress(node);
  };

  return (
    <div
      className="absolute"
      style={{
        left: node.x,
        top: node.y,
        width: size,
        height: size,
        transform: 'translate(-50%, -50%)',
      }}
    >
      {/* شارة «ابدأ» فوق العقدة الحالية */}
      {isCurrent && (
        <motion.div
          initial={{ opacity: 0, y: 6, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...spring.bouncy, delay: 0.15 }}
          className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-brand px-2 py-0.5 text-[10px] font-bold text-white"
          style={{ top: -22 }}
        >
          ابدأ
        </motion.div>
      )}

      {/* الحلقة النابضة للعقدة الحالية */}
      {isCurrent && (
        <motion.span
          className="absolute inset-0 rounded-full"
          style={{ background: palette.ring }}
          animate={{ scale: [1, 1.45], opacity: [0.55, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeOut' }}
        />
      )}

      <motion.button
        type="button"
        onClick={handlePress}
        aria-label={node.title || 'عقدة مرحلة'}
        aria-disabled={isLocked}
        initial={{ opacity: 0, scale: 0.6 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ ...spring.bouncy, delay: Math.min(node.index * 0.05, 0.4) }}
        whileHover={isLocked ? undefined : { scale: 1.06 }}
        whileTap={isLocked ? undefined : press.node.whileTap}
        animate={shake ? { x: [0, -3, 3, -2, 2, 0] } : {}}
        key={`node-${node.id}-${shake}`}
        className="relative flex h-full w-full items-center justify-center rounded-full font-bold"
        style={{
          background: palette.bg,
          color: palette.fg,
          /* الحافة السفلية المجسّمة */
          boxShadow: isLocked
            ? 'inset 0 -3px 0 0 rgba(0,0,0,0.06)'
            : `inset 0 -4px 0 0 rgba(0,0,0,0.18)`,
          cursor: isLocked ? 'not-allowed' : 'pointer',
          opacity: isLocked ? 0.75 : 1,
        }}
      >
        {isDone ? (
          <Check size={size * 0.34} strokeWidth={3.5} />
        ) : isCurrent ? (
          <Play size={size * 0.32} strokeWidth={2.5} fill="currentColor" />
        ) : isPartial ? (
          <Star size={size * 0.3} strokeWidth={2.5} fill="currentColor" />
        ) : (
          <Lock size={size * 0.28} strokeWidth={2.5} />
        )}
      </motion.button>
    </div>
  );
}