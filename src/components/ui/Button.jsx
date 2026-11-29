import React from 'react';
import { motion } from 'framer-motion';

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  icon,
  fullWidth = false,
  onClick,
  ...props
}) {
  const variants = {
    primary: 'bg-brand text-white shadow-brand hover:bg-brand-hover hover:shadow-brand-lg transition-all duration-300',
    ghost: 'bg-surface-soft text-content-default border border-border hover:bg-surface transition-all duration-300',
    outline: 'bg-transparent text-content-default border border-border hover:bg-surface hover:text-brand transition-all duration-300',
    danger: 'bg-danger text-white hover:bg-danger-hover hover:shadow-danger transition-all duration-300',
    success: 'bg-accent text-white hover:bg-accent-hover hover:shadow-accent transition-all duration-300',
  };

  const sizes = {
    sm: 'px-4 py-2 text-xs rounded-lg',
    md: 'px-6 py-3 text-sm rounded-xl',
    lg: 'px-8 py-4 text-base rounded-xl font-semibold',
  };

  return (
    <motion.button
      type="button"
      disabled={disabled || loading}
      onClick={onClick}
      whileHover={!disabled && !loading ? { scale: 1.02, boxShadow: '0 8px 24px -4px rgba(0,0,0,0.15)' } : {}}
      whileTap={!disabled && !loading ? { scale: 0.97 } : {}}
      className={`
        inline-flex items-center justify-center gap-2
        transition-all duration-300 ease-out
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${disabled || loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <motion.div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        icon
      )}
      {children}
    </motion.button>
  );
}