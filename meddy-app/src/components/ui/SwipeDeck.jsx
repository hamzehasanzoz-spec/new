import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { spring } from '../../lib/motion/tokens';

/**
 * SwipeDeck — حامل شرائح أفقي بسحب يمين/يسار.
 *
 * - يعتمد على CSS scroll-snap (أرخص وأسلاسة من مكتبة JS)
 * - نقاط مؤشر بـ layoutId
 * - دعم لوحة المفاتيح (الأسهم معكوسة في RTL)
 * - `onIndexChange` لإبلاغ الأب
 *
 * @param {Array} slides  عناصر الشرائح
 * @param {number} index  الشريحة النشطة (controlled)
 * @param {function} onIndexChange
 */
export default function SwipeDeck({
  slides,
  index,
  onIndexChange,
  dir = 'rtl',
  className = '',
  height,
}) {
  const ref = useRef(null);
  const [active, setActive] = useState(index || 0);
  const count = slides.length;

  const goTo = useCallback(
    (i) => {
      const clamped = Math.max(0, Math.min(count - 1, i));
      const el = ref.current;
      if (el) {
        const child = el.children[clamped];
        if (child) child.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
      setActive(clamped);
      if (onIndexChange) onIndexChange(clamped);
    },
    [count, onIndexChange]
  );

  // مزامنة index الخارجي
  useEffect(() => {
    if (typeof index === 'number' && index !== active) {
      setActive(index);
      const el = ref.current;
      const child = el && el.children[index];
      if (child) child.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // حساب الشريحة النشطة أثناء التمرير
  const onScroll = () => {
    const el = ref.current;
    if (!el || count === 0) return;
    const slideW = el.scrollWidth / count;
    const pos = dir === 'rtl' ? el.scrollLeft : Math.abs(el.scrollLeft);
    const i = Math.round(pos / slideW);
    const clamped = Math.max(0, Math.min(count - 1, i));
    if (clamped !== active) {
      setActive(clamped);
      if (onIndexChange) onIndexChange(clamped);
    }
  };

  // لوحة المفاتيح
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    // في RTL: السهم الأيمن = التالي
    const fwd = dir === 'rtl' ? e.key === 'ArrowLeft' : e.key === 'ArrowRight';
    goTo(active + (fwd ? 1 : -1));
  };

  if (count === 0) return null;

  return (
    <div className={className}>
      <div
        ref={ref}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        className="swipe-deck w-full focus:outline-none"
        style={{ height }}
      >
        {slides.map((s, i) => (
          <div
            key={s.key || i}
            className="swipe-slide"
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} من ${count}`}
          >
            {s.content}
          </div>
        ))}
      </div>

      {/* نقاط المؤشر */}
      {count > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5" role="tablist" aria-label="الوحدات">
          {slides.map((s, i) => {
            const on = i === active;
            return (
              <button
                key={s.key || i}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={s.label || `شريحة ${i + 1}`}
                onClick={() => goTo(i)}
                className="relative flex h-6 items-center"
                style={{ width: on ? 22 : 8 }}
              >
                {on && (
                  <motion.span
                    layoutId="swipe-dot-active"
                    transition={spring.soft}
                    className="absolute inset-0 rounded-full bg-brand"
                  />
                )}
                {!on && <span className="absolute inset-0 rounded-full bg-surface-border" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}