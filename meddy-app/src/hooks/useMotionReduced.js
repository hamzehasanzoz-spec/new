import { useEffect, useState } from 'react';
import { MOTION_EVENT, shouldReduceMotion } from '../lib/motionPref';

/**
 * useMotionReduced — يعيد true إذا طُلب تقليل الحركة.
 *
 * framer-motion's useReducedMotion يقرأ إعداد النظام فقط، فيتجاهل مفتاح
 * «تقليل الحركة» داخل الإعدادات. هذا الخطّاف يدمج الاثنين ويعيد الرسم
 * عند تغيير أيٍّ منهما.
 */
export function useMotionReduced() {
  const [reduced, setReduced] = useState(() => shouldReduceMotion());

  useEffect(() => {
    const sync = () => setReduced(shouldReduceMotion());
    window.addEventListener(MOTION_EVENT, sync);
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    query?.addEventListener?.('change', sync);
    return () => {
      window.removeEventListener(MOTION_EVENT, sync);
      query?.removeEventListener?.('change', sync);
    };
  }, []);

  return reduced;
}

export default useMotionReduced;
