import React, { useEffect } from 'react';
import { m } from 'framer-motion';
import { Inbox } from 'lucide-react';
import { isIconComponent } from '../../lib/icons';
import { track } from '../../lib/analytics';

/** اسم التبويب الحالي من المسار — لمعرفة أي شاشة يعرض فيها الطالب حالة فارغة. */
function currentRoute() {
  try {
    const raw = (window.location.hash || '').replace(/^#\/?/, '');
    const base = raw.split(/[/?]/)[0];
    return base || 'home';
  } catch {
    return 'unknown';
  }
}

/**
 * EmptyState - شاشة فارغة احترافية عندما لا توجد بيانات
 * يمكن تخصيص الأيقونة (مكوّن Lucide أو إيموجي)، العنوان، الوصف، والزر الإجرائي
 *
 * variant:
 *  - default: كتلة واسعة داخل الصفحة (أيقونة كبيرة).
 *  - centered: نفس الكتلة لكن تملأ ارتفاع الحاوية.
 *  - compact: بطاقة صغيرة داخل قسم أو جدول — أيقونة أصغر ونص أخف، بنفس الشكل
 *    في كل الشاشات، فلا يخترع كل مكوّن حالته الفارغة من جديد.
 *
 * imageSize: حجم مربع الأيقونة بالبكسل (كان يُمرَّر سابقاً ويُتجاهَل).
 * level: مستوى العنوان — 2 افتراضياً لأن الحالة الفارغة تظهر عادةً مباشرة
 *   تحت عنوان الصفحة h1، فيمنع القفز إلى h3. مرّر 3 إذا كانت داخل قسم h2.
 */
export default function EmptyState({
  icon: Icon = Inbox,
  title = 'لا توجد بيانات',
  description = 'البيانات غير متوفرة في الوقت الحالي.',
  actionLabel,
  onAction,
  className = '',
  imageSize = 80,
  variant = 'default', // 'default' | 'centered' | 'compact'
  level = 2,
}) {
  const Heading = `h${level}`;
  const isComponent = isIconComponent(Icon);
  const compact = variant === 'compact';
  const boxSize = compact ? Math.min(imageSize, 56) : imageSize;
  const glyphSize = Math.max(16, Math.round(boxSize * 0.45));

  useEffect(() => {
    track('empty_state_view', { route: currentRoute(), hasAction: !!actionLabel, variant });
  }, [actionLabel, variant]);

  return (
    <m.div
      initial={{ opacity: 0, y: compact ? 8 : 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`flex flex-col items-center justify-center text-center ${
        compact
          ? 'gap-1 rounded-2xl border border-border bg-surface-card p-8'
          : 'p-8'
      } ${variant === 'centered' ? 'h-full' : ''} ${className}`}
    >
      <div
        className={`rounded-2xl bg-surface-soft border border-border flex items-center justify-center shrink-0 text-brand ${
          compact ? '' : 'mb-6'
        }`}
        style={{ width: boxSize, height: boxSize }}
        aria-hidden="true"
      >
        {isComponent ? <Icon size={glyphSize} strokeWidth={1.8} /> : Icon}
      </div>
      <Heading
        className={
          compact
            ? 'mt-3 text-base font-bold text-content'
            : 'text-xl font-bold text-content mb-2'
        }
      >
        {title}
      </Heading>
      {description ? (
        <p
          className={
            compact
              ? 'mt-1 max-w-md text-sm leading-relaxed text-content-muted'
              : 'text-content-muted text-sm max-w-md leading-relaxed mb-6'
          }
        >
          {description}
        </p>
      ) : null}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`bg-brand text-white rounded-2xl font-semibold transition-all duration-300 hover:bg-brand-hover ${
            compact ? 'mt-4 px-4 py-2 text-sm' : 'px-6 py-3'
          }`}
        >
          {actionLabel}
        </button>
      )}
    </m.div>
  );
}
