import { useEffect, useRef } from 'react';

/**
 * useExamTimer — مؤقت الامتحان الفعلي والتسليم التلقائي عند انتهاء الوقت.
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
    if (stage !== 'running' || timeLeft <= 0) return undefined;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [stage, timeLeft > 0]);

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
