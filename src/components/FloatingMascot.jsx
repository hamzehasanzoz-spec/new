import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Mascot, { MASCOT_STATES } from './Mascot';

/**
 * FloatingMascot: ماسكوت طافي يظهر في زاوية الشاشة ويعمل كمرافق حي للمستخدم
 * يمكن تخصيص موقعه وحالته من الخارج
 */
export default function FloatingMascot({
  position = 'bottom-left', // 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'
  state = MASCOT_STATES.IDLE,
  size = 90,
  className = '',
  zIndex = 50,
  visible = true,
  onClick,
}) {
  const [hovered, setHovered] = useState(false);

  const positionStyles = {
    'bottom-left': { left: '24px', bottom: '24px', top: 'auto', right: 'auto' },
    'bottom-right': { right: '24px', bottom: '24px', top: 'auto', left: 'auto' },
    'top-left': { left: '24px', top: '24px', bottom: 'auto', right: 'auto' },
    'top-right': { right: '24px', top: '24px', bottom: 'auto', left: 'auto' },
  }[position];

  if (!visible) return null;

  return (
    <motion.div
      className={`fixed z-[${zIndex}] pointer-events-auto ${className}`}
      style={{ ...positionStyles }}
      initial={{ opacity: 0, scale: 0.8, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      whileHover={{ scale: 1.05 }}
    >
      <div
        className="relative flex flex-col items-center gap-2"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        {/* الماسكوت نفسه */}
        <Mascot
          state={state}
          size={size}
          floating
          breathing
          interactive
          aura
          onClick={() => {
            onClick?.();
          }}
        />

        {/* tooltip عند التمرير */}
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-full mb-6 px-3 py-2 rounded-lg bg-surface-card border border-border text-xs text-content shadow-lg whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 duration-200"
          >
            MEDDY BUDDY - مساعدك الذكي
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}