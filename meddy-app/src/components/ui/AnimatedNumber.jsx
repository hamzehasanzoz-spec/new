import React, { useEffect, useRef, useState } from 'react';
import { animate } from 'framer-motion';

// عدّاد رقمي متحرك — يعد من القيمة السابقة إلى الجديدة بنعومة
export default function AnimatedNumber({ value = 0, duration = 0.6, className = '' }) {
  const [display, setDisplay] = useState(value);
  const prev = useRef(value);

  useEffect(() => {
    const from = prev.current;
    const to = value;
    if (from === to) return;
    const controls = animate(from, to, {
      duration,
      ease: 'easeOut',
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    prev.current = to;
    return () => controls.stop();
  }, [value, duration]);

  return <span className={className}>{display}</span>;
}