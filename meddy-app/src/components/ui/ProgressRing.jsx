import React from 'react';

/**
 * ProgressRing — حلقة تقدّم دائرية للهدف اليومي.
 *
 * تُستخدم حين يكون التقدّم محور الشاشة (هدف اليوم) لا مجرد سطر ثانوي.
 * تحترم تقليل الحركة عبر CSS transition قصير فقط.
 *
 * @param {object} props
 * @param {number} props.value نسبة 0–100
 * @param {number} [props.size] القطر بالبكسل
 * @param {number} [props.stroke] سماكة الحلقة
 * @param {React.ReactNode} [props.children] محتوى وسط الحلقة
 * @param {string} [props.label] وصف لقارئ الشاشة
 */
export default function ProgressRing({
  value = 0,
  size = 76,
  stroke = 8,
  children,
  label = 'التقدّم',
  className = '',
}) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      data-progress-ring
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--brand)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        {children}
      </div>
    </div>
  );
}
