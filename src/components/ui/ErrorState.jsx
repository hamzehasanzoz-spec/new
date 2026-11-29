import React from 'react';
import { motion } from 'framer-motion';

/**
 * ErrorState - شاشة خطأ احترافية مع إمكانية إعادة المحاولة
 */
export default function ErrorState({
  error = 'حدث خطأ غير متوقع',
  onRetry,
  className = '',
  icon = '⚠️',
  title = 'حدث خطأ',
  variant = 'default',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className={`flex flex-col items-center justify-center text-center p-8 ${variant === 'centered' ? 'h-full' : ''} ${className}`}
    >
      <div className="w-16 h-16 rounded-full bg-danger/10 border border-danger/20 flex items-center justify-center mb-4 text-2xl shrink-0">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-content mb-2">{title}</h3>
      <p className="text-content-muted text-sm max-w-md leading-relaxed mb-6">{error}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="bg-brand text-white px-6 py-3 rounded-2xl font-semibold hover:bg-brand-hover transition-all duration-300 shadow-brand hover:shadow-brand-lg"
        >
          إعادة المحاولة
        </button>
      )}
    </motion.div>
  );
}