import React from 'react';
import { m } from 'framer-motion';
import { press } from '../../lib/motion/tokens';
import { feedback } from '../../lib/feedback';

/**
 * Pressable — غلاف موحّد يمنح أي عنصر استجابة ضغط حيّة.
 *
 * يُستخدم للبطاقات والصفوف والأيقونات وأي عنصر قابل للفتح،
 * حتى لا يُنسى `whileTap` في أي مكان.
 *
 * عند تمرير `onClick` يصبح العنصر قابلاً للوصول:
 *   role="button" + tabIndex=0 + Enter/Space
 *
 * @param {object} props
 * @param {'card'|'node'|'icon'|'button'} props.kind نوع الاستجابة
 * @param {boolean} props.disabled يعطّل الاستجابة (يبقى opacity فقط)
 * @param {string} props.as 'div' (افتراضي) | 'button'
 */
export default function Pressable({
  children,
  kind = 'card',
  disabled = false,
  className = '',
  as = 'div',
  onClick,
  ariaLabel,
  ...props
}) {
  const cfg = press[kind] || press.card;
  const isButton = as === 'button';
  const Tag = isButton ? m.button : m.div;
  const interactive = !!onClick && !disabled;

  const handleKeyDown = interactive && !isButton
    ? (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          feedback.select();
          onClick(e);
        }
      }
    : undefined;

  // عند التعطيل لا يُربط أي معالج: عنصر div لا يمنع النقر من تلقاء نفسه،
  // فترك onClick مربوطاً يعني أن البطاقة «المعطّلة» ما زالت تفتح.
  const handleClick = interactive
    ? (e) => {
        feedback.select();
        onClick(e);
      }
    : undefined;

  return (
    <Tag
      type={isButton ? 'button' : undefined}
      disabled={isButton ? disabled : undefined}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role={!isButton && interactive ? 'button' : undefined}
      tabIndex={!isButton && interactive ? 0 : undefined}
      aria-label={ariaLabel}
      aria-disabled={!isButton && disabled ? true : undefined}
      initial={false}
      animate={{ scale: 1 }}
      whileHover={disabled ? undefined : kind === 'icon' ? { scale: 1.08 } : undefined}
      whileTap={disabled ? undefined : cfg.whileTap}
      transition={cfg.transition}
      className={`${disabled ? 'cursor-not-allowed opacity-60' : ''} ${
        interactive ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}