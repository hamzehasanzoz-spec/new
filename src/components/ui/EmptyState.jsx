import React from 'react';
import { motion } from 'framer-motion';

/**
 * EmptyState - شاشة فارغة احترافية عندما لا توجد بيانات
 * يمكن تخصيص الأيقونة، العنوان، الوصف، والزر الإجرائي
 */
export default function EmptyState({
  icon = '📭',
  title = 'لا توجد بيانات',
  description = 'البيانات غير متوفرة في الوقت الحالي.',
  actionLabel,
  onAction,
  className = '',
  imageSize = 80,
  variant = 'default', // 'default' | 'centered' | 'compact'
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`flex flex-col items-center justify-center text-center p-8 ${variant === 'centered' ? 'h-full' : ''} ${className}`}
    >
      <div className="w-20 h-20 rounded-2xl bg-surface-soft border border-border flex items-center justify-center mb-6 text-3xl shrink-0">
        {icon}
      </div>
      <h3 className="text-xl font-bold text-content mb-2">{title}</h3>
      <p className="text-content-muted text-sm max-w-md leading-relaxed mb-6">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="bg-brand text-white px-6 py-3 rounded-2xl font-semibold hover:bg-brand-hover transition-all duration-300 shadow-brand hover:shadow-brand-lg"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
}