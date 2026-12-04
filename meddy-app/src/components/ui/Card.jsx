import React from 'react';

export default function Card({
  children,
  className = '',
  padding = 'lg',
  variant = 'default',
  hover = true,
  ...props
}) {
  const paddings = {
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
    xl: 'p-10',
    none: 'p-0',
  };

  const variants = {
    default: 'bg-surface-card border border-border',
    elevated: 'bg-surface-card border border-border shadow-sm hover:shadow-md transition-shadow duration-200',
    outlined: 'bg-transparent border-2 border-border hover:border-brand/40 transition-colors duration-200',
    ghost: 'bg-transparent border-none',
    glass: 'bg-surface-soft/50 backdrop-blur-md border border-border/30',
  };

  // لا تفرض حشوة افتراضية إذا مرّر المستدعي حشوة خاصة به.
  const hasCustomPadding = /(^|\s)(p|px|py|pt|pb|pl|pr)-/.test(className);
  const padClass = hasCustomPadding ? '' : paddings[padding];

  return (
    <div
      className={`
        rounded-xl
        transition-colors duration-200
        ${padClass}
        ${variants[variant]}
        ${hover ? 'hover:border-brand/25' : ''}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}
