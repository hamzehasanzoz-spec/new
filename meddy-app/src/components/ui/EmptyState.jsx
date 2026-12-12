import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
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
}) {
  const isComponent = isIconComponent(Icon);

  useEffect(() => {
    track('empty_state_view', { route: currentRoute(), hasAction: !!actionLabel, variant });
  }, [actionLabel, variant]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`flex flex-col items-center justify-center text-center p-8 ${variant === 'centered' ? 'h-full' : ''} ${className}`}
    >
      <div className="w-20 h-20 rounded-2xl bg-surface-soft border border-border flex items-center justify-center mb-6 text-3xl shrink-0 text-brand">
        {isComponent ? <Icon size={36} strokeWidth={1.8} /> : Icon}
      </div>
      <h3 className="text-xl font-bold text-content mb-2">{title}</h3>
      <p className="text-content-muted text-sm max-w-md leading-relaxed mb-6">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="bg-brand text-white px-6 py-3 rounded-2xl font-semibold hover:bg-brand-hover transition-all duration-300"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
}