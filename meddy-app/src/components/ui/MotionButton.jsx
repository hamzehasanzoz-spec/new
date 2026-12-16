import React from 'react';
import { m } from 'framer-motion';
import { isIconComponent } from '../../lib/icons';
import { press, btnShadow, spring } from '../../lib/motion/tokens';
import { feedback } from '../../lib/feedback';

/**
 * MotionButton — زر ثلاثي الأبعاد بحافة سفلية صلبة تنضغط عند الضغط.
 *
 * - `tone`: primary | accent | danger | gold | neutral | ghost | outline
 * - `size`: sm | md | lg
 * - يرث كل خصائص m.button (onClick, disabled, type, ...)
 *
 * ملاحظة: الظل السفلي يُدار بـ animate لا بـ className حتى ينكمش مع الضغط.
 */
const TONES = {
  primary: 'bg-brand text-white',
  accent: 'bg-accent text-white',
  danger: 'bg-danger text-white',
  gold: 'bg-gold text-[#3B2A00]',
  neutral: 'bg-surface-soft text-content border border-border',
  ghost: 'bg-transparent text-content border border-border',
  outline: 'bg-transparent text-brand border-2 border-brand/40',
};

const SIZES = {
  sm: 'px-4 py-2 text-xs rounded-lg',
  md: 'px-6 py-3 text-sm rounded-xl',
  lg: 'px-8 py-4 text-base rounded-xl font-semibold',
};

export default function MotionButton({
  children,
  tone = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  fullWidth = false,
  icon,
  onClick,
  ...props
}) {
  const inactive = disabled || loading;
  const shadow = btnShadow[tone] || btnShadow.primary;
  const is3D = tone !== 'ghost' && tone !== 'outline';
  // icon يقبل عنصراً جاهزاً (<Download size={15} />) أو مكوّن أيقونة (Download).
  // تمرير المكوّن الخام كطفل كان يُسقط الصفحة بخطأ React #31.
  const renderedIcon = isIconComponent(icon) ? React.createElement(icon, { size: 16 }) : icon;

  const handleClick = (e) => {
    if (inactive) return;
    feedback.tap();
    if (onClick) onClick(e);
  };

  return (
    <m.button
      type="button"
      disabled={inactive}
      onClick={handleClick}
      initial={false}
      animate={{
        boxShadow: inactive || !is3D ? '0 0 0 0 rgba(0,0,0,0)' : shadow.rest,
        y: 0,
        scale: 1,
      }}
      whileHover={inactive ? undefined : { scale: 1.02 }}
      whileTap={inactive ? undefined : { y: is3D ? 3 : 0, scale: 0.985, boxShadow: is3D ? shadow.press : '0 0 0 0 rgba(0,0,0,0)' }}
      transition={spring.snappy}
      className={`
        inline-flex select-none items-center justify-center gap-2
        font-semibold transition-colors duration-200
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2
        ${TONES[tone] || TONES.primary}
        ${SIZES[size] || SIZES.md}
        ${fullWidth ? 'w-full' : ''}
        ${inactive ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <m.span
          className="h-4 w-4 rounded-full border-2 border-current border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 0.7, repeat: Infinity, ease: 'linear' }}
        />
      ) : renderedIcon}
      {children}
    </m.button>
  );
}

export { press };