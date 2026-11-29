import React from 'react';
import { motion } from 'framer-motion';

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
    elevated: 'bg-surface-card border border-border shadow-md hover:shadow-lg transition-shadow duration-300',
    outlined: 'bg-transparent border-2 border-border hover:border-brand transition-colors duration-300',
    ghost: 'bg-transparent border-none',
    glass: 'bg-surface-soft/50 backdrop-blur-md border border-border/30',
  };

  return (
    <motion.div
      whileHover={hover ? { y: -4, scale: 1.01 } : {}}
      whileTap={{ scale: 0.98 }}
      className={`
        rounded-2xl
        transition-all duration-300 ease-out
        ${paddings[padding]}
        ${variants[variant]}
        ${className}
      `}
      {...props}
    >
      {children}
    </motion.div>
  );
}