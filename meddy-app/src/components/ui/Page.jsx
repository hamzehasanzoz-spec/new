import React from 'react';

/**
 * حاوية الصفحة الموحّدة — عرض أقصى ثابت، هوامش متسقة، واتجاه RTL.
 */
export function Page({ children, className = '', width = 'default' }) {
  const widths = {
    default: 'max-w-[1120px]',
    wide: 'max-w-[1280px]',
    narrow: 'max-w-[760px]',
  };
  return (
    <div
      dir="rtl"
      className={`mx-auto w-full ${widths[width] || widths.default} px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-16 space-y-6 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * رأس الصفحة: عنوان + وصف + إجراءات.
 */
export function PageHeader({ title, description, eyebrow, actions, icon: Icon, className = '' }) {
  return (
    <header className={`flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between ${className}`}>
      <div className="min-w-0">
        {eyebrow && (
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-brand">
            {eyebrow}
          </div>
        )}
        <h1 className="flex items-center gap-2 text-[22px] font-bold tracking-tight text-content sm:text-2xl">
          {Icon && <Icon size={22} className="shrink-0 text-brand" />}
          <span className="truncate">{title}</span>
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-content-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/**
 * رأس قسم داخل الصفحة.
 */
export function SectionHeader({ title, description, actions, icon: Icon, className = '' }) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-base font-bold text-content">
          {Icon && <Icon size={17} className="shrink-0 text-brand" />}
          {title}
        </h2>
        {description && <p className="mt-0.5 text-xs leading-relaxed text-content-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

/** شريط إحصاءات مختصر. */
export function StatStrip({ items, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {items.map(({ id, icon: Icon, label, value, tone = 'text-content' }) => (
        <div
          key={id || label}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-card px-3 py-1.5"
        >
          {Icon && <Icon size={15} className={tone} />}
          <span className="nums text-sm font-semibold text-content">{value}</span>
          {label && <span className="text-[11px] text-content-muted">{label}</span>}
        </div>
      ))}
    </div>
  );
}

/** بطاقة محتوى مسطّحة بحدود خفيفة. */
export function Panel({ children, className = '', as: Tag = 'div', ...props }) {
  return (
    <Tag
      className={`rounded-xl border border-border bg-surface-card ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

/** شارة حالة صغيرة. */
export function Badge({ children, tone = 'neutral', className = '' }) {
  const tones = {
    neutral: 'bg-surface-soft text-content-muted border-border',
    brand: 'bg-brand/10 text-brand-ink border-brand/20',
    success: 'bg-success/10 text-success-ink border-success/20',
    warn: 'bg-warn/10 text-warn-ink border-warn/20',
    danger: 'bg-danger/10 text-danger-ink border-danger/20',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${tones[tone] || tones.neutral} ${className}`}
    >
      {children}
    </span>
  );
}

/** شريط تقدم رفيع. */
export function ProgressBar({ value = 0, className = '', tone = 'bg-brand-gradient' }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className={`h-1.5 overflow-hidden rounded-full bg-surface-soft ${className}`} data-progress-track>
      <div
        className={`h-full rounded-full ${tone}`}
        style={{ width: `${pct}%` }}
        data-progress-fill
      />
    </div>
  );
}
