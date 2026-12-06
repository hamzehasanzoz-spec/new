import React, { useEffect } from 'react';
import Confetti from './Confetti';
import { feedback } from '../../lib/feedback';

/**
 * Celebration — احتفال موحّد: confetti + صوت/اهتزاز (مرة واحدة عند الظهور).
 *
 * يُستخدم عند الاجتياز/الإنجاز/اكتمال سلسلة.
 *
 * @param {object} props
 * @param {number} props.count عدد قطع الـ confetti
 * @param {boolean} props.active هل الاحتفال مفعّل
 */
export default function Celebration({ count = 28, active = true }) {
  useEffect(() => {
    if (active) feedback.celebrate();
  }, [active]);

  if (!active) return null;
  return <Confetti count={count} />;
}