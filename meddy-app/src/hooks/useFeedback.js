import { useCallback, useState } from 'react';
import { feedback, isFeedbackEnabled, setFeedbackEnabled } from '../lib/feedback';
import { setSoundMuted } from '../lib/sound';

/**
 * useFeedback — واجهة React لطبقة الإحساس.
 *
 * @returns {{
 *   enabled: boolean,
 *   toggle: () => void,
 *   setEnabled: (v: boolean) => void,
 *   setMuted: (m: boolean) => void,
 *   tap: () => void, select: () => void,
 *   success: () => void, error: () => void, celebrate: () => void,
 * }}
 *
 * الاستخدام:
 *   const { tap, success } = useFeedback();
 *   <Button onClick={tap}>ابدأ</Button>
 */
export function useFeedback() {
  const [enabled, setEnabledState] = useState(isFeedbackEnabled);

  const toggle = useCallback(() => {
    const next = !isFeedbackEnabled();
    setFeedbackEnabled(next);
    setEnabledState(next);
  }, []);

  const setEnabled = useCallback((v) => {
    setFeedbackEnabled(!!v);
    setEnabledState(!!v);
  }, []);

  const tap = useCallback(() => feedback.tap(), []);
  const select = useCallback(() => feedback.select(), []);
  const success = useCallback(() => feedback.success(), []);
  const error = useCallback(() => feedback.error(), []);
  const celebrate = useCallback(() => feedback.celebrate(), []);

  const setMuted = useCallback((m) => setSoundMuted(!!m), []);

  return { enabled, toggle, setEnabled, setMuted, tap, select, success, error, celebrate };
}

export default useFeedback;