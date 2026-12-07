import React from 'react';
import { motion } from 'framer-motion';

const COLORS = ['#7C3AED', '#6366F1', '#0F766E', '#F5B301', '#DC2626', '#6D28D9'];

// احتفال خفيف (confetti) بدون اعتماديات — قطع تتطاير لأسفل
export default function Confetti({ count = 24 }) {
  const pieces = Array.from({ length: count }).map((_, i) => {
    const left = Math.random() * 100;
    const delay = Math.random() * 0.3;
    const duration = 1.2 + Math.random() * 0.8;
    const color = COLORS[i % COLORS.length];
    const size = 6 + Math.random() * 6;
    const rotate = Math.random() * 360;
    return { left, delay, duration, color, size, rotate, i };
  });

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <motion.span
          key={p.i}
          initial={{ y: -20, x: 0, opacity: 1, rotate: 0 }}
          animate={{ y: 320, x: (Math.random() - 0.5) * 120, opacity: 0, rotate: p.rotate }}
          transition={{ duration: p.duration, delay: p.delay, ease: 'easeIn' }}
          style={{ position: 'absolute', left: `${p.left}%`, top: 0, width: p.size, height: p.size, backgroundColor: p.color, borderRadius: 2 }}
        />
      ))}
    </div>
  );
}