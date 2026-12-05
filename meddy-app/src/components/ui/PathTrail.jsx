import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';

/**
 * PathTrail — خط متقطّع يربط العُقد ويمتلئ مع التقدّم.
 *
 * - `d`: مسار SVG من pathD(points)
 * - `height`: ارتفاع الحاوية
 * - `progress`: 0..1 (نسبة العُقد المكتملة)
 *
 * التنفيذ: مسارَان متطابقان — الخلفية رمادية متقطّعة،
 * والأمامية بنفسجية تُكشف بـ strokeDashoffset مربوط بـ progress.
 */
export default function PathTrail({ d, height, progress = 0, width = 320 }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start center', 'end center'],
  });

  // نأخذ الأعلى بين التقدّم الفعلي والتقدّم البصري بالتمرير
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const dash = useTransform(smooth, (v) => 1 - Math.min(1, Math.max(progress, v)));

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" style={{ height }}>
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        className="absolute inset-0"
        aria-hidden="true"
      >
        {/* الخلفية المتقطّعة */}
        <path
          d={d}
          fill="none"
          stroke="var(--surface-border)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray="2 10"
        />
        {/* المقدّمة الممتلئة */}
        <motion.path
          d={d}
          fill="none"
          stroke="var(--brand)"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray="2 10"
          style={{ pathLength: dash }}
        />
      </svg>
    </div>
  );
}