import React from 'react';
import { m } from 'framer-motion';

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
    <m.div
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
    </m.div>
  );
}

/**
 * SkeletonList — هيكل تحميل لقوائم (بطاقات) بدل الـ spinner.
 * يُستخدم أثناء جلب البيانات في الشاشات ذات القوائم.
 * يُعلن الانتظار عبر منطقة حالة، والأشكال نفسها زينة لا تُقرأ.
 */
export function SkeletonList({ count = 3, rows = 3, className = '', label = 'جارٍ التحميل...' }) {
  return (
    <div role="status" aria-live="polite" className={`space-y-3 ${className}`}>
      <span className="sr-only">{label}</span>
      <div className="space-y-3" aria-hidden="true">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-border bg-surface-card p-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-surface-soft" />
              <div className="flex-1 space-y-2">
                {Array.from({ length: rows }).map((__, j) => (
                  <div
                    key={j}
                    className="h-3 animate-pulse rounded bg-surface-soft"
                    style={{ width: j === rows - 1 ? '55%' : '100%' }}
                  />
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}