import React from 'react';
import MotionButton from './MotionButton';

/**
 * Button — غلاف توافقي فوق MotionButton.
 *
 * يحافظ على الواجهة القديمة (variant/size) ويحوّلها إلى tone/size الجديد،
 * so every existing screen gets the 3D press for free.
 *
 * variant: primary | ghost | outline | danger | success
 * size:    sm | md | lg
 */
const VARIANT_TO_TONE = {
  primary: 'primary',
  ghost: 'neutral',
  outline: 'outline',
  danger: 'danger',
  success: 'accent',
};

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
  return (
    <MotionButton
      tone={VARIANT_TO_TONE[variant] || 'primary'}
      size={size}
      className={className}
      disabled={disabled}
      loading={loading}
      icon={icon}
      fullWidth={fullWidth}
      onClick={onClick}
      {...props}
    >
      {children}
    </MotionButton>
  );
}

export { MotionButton };