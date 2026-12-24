import React, { useId } from 'react';
import { m } from 'framer-motion';
import { AlertCircle } from 'lucide-react';

export default function Input({
  label,
  error,
  hint,
  icon,
  trailing,
  type = 'text',
  className = '',
  required,
  'aria-label': ariaLabel,
  ...props
}) {
  const hasError = !!error;
  const autoId = useId();
  const inputId = props.id || autoId;

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <div className="flex items-baseline gap-2">
          <label htmlFor={inputId} className="text-xs font-semibold text-content-muted leading-none">
            {label}
          </label>
          {required && <span className="text-xs text-danger" aria-hidden="true">*</span>}
        </div>
      )}
      <div className="relative group">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-content-subtle text-sm pointer-events-none group-focus-within:text-brand">
            {icon}
          </span>
        )}
        <m.input
          type={type}
          whileFocus={{ borderColor: 'var(--brand)' }}
          className={`
            w-full bg-surface-soft border border-border rounded-xl
            px-4 py-3.5 text-content placeholder:text-content-subtle
            focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20
            transition-all duration-300 ease-out
            ${hasError ? 'border-danger focus:border-danger focus:ring-danger/20' : ''}
            ${icon ? 'pl-11' : ''}
            ${trailing ? 'pl-12' : ''}
            ${className}
          `}
          aria-label={ariaLabel || label || undefined}
          aria-invalid={hasError || undefined}
          aria-required={required || undefined}
          required={required || undefined}
          {...props}
          id={inputId}
        />
        {trailing && (
          <span className="absolute left-2 top-1/2 -translate-y-1/2">
            {trailing}
          </span>
        )}
      </div>
      {hasError && (
        <m.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="flex items-center gap-1.5"
          role="alert"
          aria-live="polite"
        >
          <span className="text-danger"><AlertCircle size={14} /></span>
          <p className="text-xs text-danger font-medium">{error}</p>
        </m.div>
      )}
      {!hasError && hint && (
        <p className="text-xs text-content-subtle">{hint}</p>
      )}
    </div>
  );
}