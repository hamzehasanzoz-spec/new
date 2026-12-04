import React from 'react';
import { motion } from 'framer-motion';

/**
 * SkeletonLoader - شاشة تحميل احترافية تظهر بدلاً من المحتوى أثناء الانتظار
 * يدعم أشكال متعددة: نص، صورة، زر، بطاقة، سطر
 */
export default function Skeleton({
  variant = 'text', // 'text' | 'image' | 'button' | 'card' | 'line'
  width = '100%',
  height = '16px',
  className = '',
  count = 1,
  rounded = 'md',
}) {
  const borderRadius = {
    sm: '4px',
    md: '8px',
    lg: '12px',
    xl: '16px',
    full: '9999px',
  }[rounded] || '8px';

  const styles = {
    text: { borderRadius: '4px', height: height },
    image: { borderRadius: '12px', height: height, width: width },
    button: { borderRadius: '8px', height: height, width: width },
    card: { borderRadius: '16px', height: height, width: width },
    line: { borderRadius: '4px', height: height, width: width },
    avatar: { borderRadius: '9999px', height: height, width: width },
  };

  const style = styles[variant] || styles.text;

  return (
    <motion.div
      className={`flex flex-col gap-3 ${className}`}
      animate={{ opacity: [0.4, 0.8, 0.4] }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-surface-soft rounded-lg animate-pulse"
          style={{
            width: variant === 'text' ? (i === count - 1 ? '55%' : '100%') : style.width,
            height: style.height,
            borderRadius: style.borderRadius,
          }}
        />
      ))}
    </motion.div>
  );
}