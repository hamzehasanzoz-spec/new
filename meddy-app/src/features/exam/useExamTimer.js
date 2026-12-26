import { useEffect, useRef } from 'react';

/**
 * الثواني المتبقية حتى موعد مطلق (deadline). نستخدم السقف كي تظهر 10:00 في
 * أول لحظة ثم 09:59 بعد أول ثانية، ولا نقفز ثانية بسبب تأخر أول tick.
 */
export function remainingSeconds(deadline, now = Date.now()) {
  if (!Number.isFinite(deadline) || !Number.isFinite(now)) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/**
 * useExamTimer — مؤقت الامتحان الفعلي والتسليم التلقائي عند انتهاء الوقت.
 *
 * المؤقت يعتمد على موعد مطلق (Date.now + الثواني المتبقية) بدل خصم 1 كل tick:
 * عندما يوقف النظام مؤقتات الخلفية أو يعلّق WebView (تبديل تطبيق/قفل الشاشة)
 * يعوّض أول tick الفارق الزمني كاملاً، فلا يحصل الطالب على وقت إضافي.
 * عند الإيقاف المؤقت تُلغى المؤقتة، وعند الاستئناف يُحسب موعد جديد من المتبقي.
 * يعيد مرجع المؤقت لإيقافه عند الإيقاف المؤقت أو التسليم أو إعادة الضبط.
 */
export default function useExamTimer({
  stage, timeLeft, setTimeLeft, handleAutoSubmit,
}) {
  const timerRef = useRef(null);
  const autoSubmittingRef = useRef(false);
  const handleAutoSubmitRef = useRef(handleAutoSubmit);
  handleAutoSubmitRef.current = handleAutoSubmit;

  useEffect(() => {
    if (stage !== 'running') return undefined;
    const initial = Math.max(0, Number(timeLeft) || 0);
    if (initial <= 0) return undefined;
    const deadline = Date.now() + initial * 1000;
    const tick = () => {
      const next = remainingSeconds(deadline);
      setTimeLeft(prev => (prev === next ? prev : next));
    };
    tick();
    timerRef.current = setInterval(tick, 250);
    return () => clearInterval(timerRef.current);
    // نعتمد على stage فقط: قيمة timeLeft تُقرأ عند بدء/استئناف الجلسة ولا نعيد
    // إنشاء المؤقت مع كل ثانية (وإلا انزاح الموعد المطلق للأمام).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  useEffect(() => {
    if (stage !== 'running') {
      autoSubmittingRef.current = false;
      return;
    }
    if (timeLeft === 0 && !autoSubmittingRef.current) {
      autoSubmittingRef.current = true;
      handleAutoSubmitRef.current?.();
    }
  }, [stage, timeLeft]);

  return timerRef;
}
