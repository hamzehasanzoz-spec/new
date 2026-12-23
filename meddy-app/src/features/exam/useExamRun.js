import { useRef } from 'react';

/**
 * useExamRun — حارس جيل المحاكاة.
 * كل بدء/تسليم/إعادة/إعادة محاولة يبطل أي توليد قديم حتى لا يمسح
 * اكتماله المتأخر حالة الماسكوت أو يعيدها إلى المحايد بعد النتيجة.
 */
export default function useExamRun() {
  const runIdRef = useRef(0);

  const beginRun = () => {
    runIdRef.current += 1;
    return runIdRef.current;
  };

  const isCurrentRun = (runId) => runIdRef.current === runId;

  const invalidateRun = () => {
    runIdRef.current += 1;
  };

  return { beginRun, isCurrentRun, invalidateRun };
}
