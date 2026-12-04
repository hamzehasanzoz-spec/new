import React, { useState, useEffect, useCallback } from 'react';
import CoachMascotPro, { MASCOT_STATES } from './CoachMascotPro';
import RiveMascotPro, { getRiveMascotSrc } from './RiveMascotPro';

/**
 * FloatingCoachPro - ماسوك طافي يرافق الطالب في كل صفحة
 * يمكن التحكم في حالته من أي مكون عبر الدالة setMascotState
 * يدعم إظهار/إخفاء عبر زر عائم
 *
 * العرض:
 * - إذا وُجد ملف Rive (VITE_RIVE_MASCOT_URL أو prop src) → RiveMascotPro
 * - وإلا → CoachMascotPro (fallback من الصور)
 */

export default function FloatingCoachPro({
  size = 90,
  initialPosition = { x: 24, y: 24 },
  visible = true,
  autoMove = true,
  autoStateChange = true,
  zIndex = 200,
  src,
}) {
  const [isVisible, setIsVisible] = useState(visible);
  const [currentState, setCurrentState] = useState(MASCOT_STATES.IDLE);
  const resolvedSrc = src || getRiveMascotSrc();

  // الاستماع لأحداث التطبيق (الدردشة، الاختبارات، الامتحان) من أي مكون
  useEffect(() => {
    const handleState = (event) => {
      const next = event.detail?.state;
      if (next) setCurrentState(next);
    };
    const handleHide = () => setIsVisible(false);
    const handleShow = () => setIsVisible(true);

    window.addEventListener('coach-mascot-state', handleState);
    window.addEventListener('coach-mascot-hide', handleHide);
    window.addEventListener('coach-mascot-show', handleShow);

    return () => {
      window.removeEventListener('coach-mascot-state', handleState);
      window.removeEventListener('coach-mascot-hide', handleHide);
      window.removeEventListener('coach-mascot-show', handleShow);
    };
  }, []);

  // دوال عامة يمكن استدعاؤها من أي مكان في التطبيق
  const setMascotState = useCallback((state) => {
    setCurrentState(state);
  }, []);

  const toggleVisibility = useCallback(() => {
    setIsVisible((prev) => !prev);
  }, []);

  const hideMascot = useCallback(() => {
    setIsVisible(false);
  }, []);

  const showMascot = useCallback(() => {
    setIsVisible(true);
  }, []);

  return (
    <>
      {/* الماسوك نفسه */}
      {isVisible &&
        (resolvedSrc ? (
          <RiveMascotPro
            src={resolvedSrc}
            state={currentState}
            size={size}
            zIndex={zIndex}
            position={typeof initialPosition === 'string' ? initialPosition : 'bottom-left'}
            visible={isVisible}
            floating={autoMove}
            aura
            interactive
            onMascotClick={() => {
              // عند الضغط على الماسوك، يفرح قليلاً
              setCurrentState(MASCOT_STATES.HAPPY);
              setTimeout(() => setCurrentState(MASCOT_STATES.IDLE), 2000);
            }}
            onStateChange={(state) => {
              setCurrentState(state);
            }}
          />
        ) : (
          <CoachMascotPro
            state={currentState}
            size={size}
            zIndex={zIndex}
            initialPosition={initialPosition}
            visible={isVisible}
            autoMove={autoMove}
            autoStateChange={autoStateChange}
            onMascotClick={() => {
              // عند الضغط على الماسوك، يفرح قليلاً
              setCurrentState(MASCOT_STATES.HAPPY);
              setTimeout(() => setCurrentState(MASCOT_STATES.IDLE), 2000);
            }}
            onStateChange={(state) => {
              setCurrentState(state);
            }}
          />
        ))}

      {/* زر إظهار/إخفاء العائم (يظهر في الزاوية اليمنى السفلية) */}
      {isVisible && (
        <button
          onClick={hideMascot}
          className="fixed bottom-4 left-4 z-[9999] p-2 rounded-full bg-surface-card border border-border text-content-muted hover:text-brand hover:bg-surface-soft shadow-lg transition-all duration-200 flex items-center justify-center"
          title="إخفاء المساعد"
          aria-label="إخفاء المساعد"
          style={{
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        >
          👁️‍🗨️
        </button>
      )}

      {/* زر إظهار الماسوك إذا كان مخفياً */}
      {!isVisible && (
        <button
          onClick={showMascot}
          className="fixed bottom-4 left-4 z-[9999] p-2 rounded-full bg-brand/10 text-brand border border-brand/20 hover:bg-brand/20 shadow-lg transition-all duration-200 flex items-center justify-center"
          title="إظهار المساعد"
          aria-label="إظهار المساعد"
          style={{
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
          }}
        >
          👁️
        </button>
      )}
    </>
  );
}

// ============================================================
// API عالمي يمكن استدعاؤه من أي مكون في التطبيق
// ============================================================
export const coachMascotAPI = {
  setState: (state) => {
    window.dispatchEvent(
      new CustomEvent('coach-mascot-state', { detail: { state } })
    );
  },

  happy: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.HAPPY } }));
  },

  sad: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.SAD } }));
  },

  thinking: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.THINKING } }));
  },

  talking: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.TALKING } }));
  },

  success: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.SUCCESS } }));
  },

  error: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.ERROR } }));
  },

  welcome: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.WELCOME } }));
  },

  idle: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.IDLE } }));
  },

  celebrate: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-state', { detail: { state: MASCOT_STATES.CELEBRATE } }));
  },

  hide: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-hide'));
  },

  show: () => {
    window.dispatchEvent(new CustomEvent('coach-mascot-show'));
  },
};

export { MASCOT_STATES };