import React from 'react';
import { motion } from 'framer-motion';
import { dur, ease } from '../../lib/motion/tokens';

/**
 * PageTransition — غلاف انتقال بين المستويات/التبويبات.
 *
 * - `dir`: 'rtl' (افتراضي) | 'ltr' — يقلب اتجاه الانزلاق
 * - `mode`: 'wait' (افتراضي) يمنع تداخل شاشتين
 *
 * الاستخدام:
 *   <PageTransition tab={activeTab} dir="rtl">{children}</PageTransition>
 */
export default function PageTransition({
  children,
  tab,
  dir = 'rtl',
  mode = 'wait',
  className = '',
}) {
  const sign = dir === 'rtl' ? 1 : -1;

  return (
    <motion.div
      key={tab}
      initial={{ opacity: 0, x: 24 * sign }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 * sign }}
      transition={{ duration: dur.page, ease: ease.out }}
      className={className}
    >
      {children}
    </motion.div>
  );
}