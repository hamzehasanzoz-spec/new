import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import RiveMascotRuntime, { useRive, useStateMachineInput, StateMachineInputType } from '@rive-app/react-canvas';

/**
 * RiveMascotPro - شخصية MEDDY BUDDY المصنوعة بـ Rive (MEDBUDDY RIV)
 *
 * المكوّن يحمّل ملف Rive عبر الـ runtime (@rive-app/react-canvas) ويشغّل
 * State Machine مخصصة، مع التحكم في الحالة عبر inputs.
 *
 * - `src`: رابط ملف .riv (من prop أو من VITE_RIVE_MASCOT_URL)
 * - `stateMachineName`: اسم الـ State Machine في ملف الـ Rive (افتراضياً MeddyBuddy)
 * - `state`: الحالة الحالية من MASCOT_STATES (idle, happy, thinking...)
 * - `visible` / `floating` / `aura` / `interactive`: خيارات التنسيق
 *
 * عند عدم توفّر ملف Rive (src فارغ) يعيد المكوّن null — والـ fallback
 * (CoachMascotPro) يتولى العرض في FloatingCoachPro.
 */

export const RIVE_DEFAULT_STATE_MACHINE = 'MeddyBuddy';

export function getRiveMascotSrc() {
  try {
    return (import.meta.env && import.meta.env.VITE_RIVE_MASCOT_URL) || '';
  } catch {
    return '';
  }
}

export default function RiveMascotPro({
  src: srcProp,
  state = 'idle',
  size = 90,
  zIndex = 200,
  position = 'bottom-left',
  stateMachineName = RIVE_DEFAULT_STATE_MACHINE,
  onMascotClick,
  onStateChange,
  visible = true,
  floating = true,
  aura = true,
  interactive = true,
}) {
  const src = srcProp || getRiveMascotSrc();
  const [bounceTrigger, setBounceTrigger] = useState(0);
  const firedRef = useRef(null);

  const { rive, RiveComponent, canvas, container } = useRive(
    { src, stateMachine: stateMachineName },
    { onRiveReady: () => {} }
  );

  const input = useStateMachineInput(rive, stateMachineName, state, false);

  // تحويل الحالة → input داخل State Machine
  useEffect(() => {
    if (!input) return;
    if (input.type === StateMachineInputType.Trigger) {
      input.fire();
    } else {
      // Boolean input: نضبط القيمة لتشغيل الحالة
      if (firedRef.current !== state) {
        input.value = true;
        firedRef.current = state;
      }
    }
    if (onStateChange) onStateChange(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, input, stateMachineName]);

  const handleClick = () => {
    setBounceTrigger((t) => t + 1);
    if (onMascotClick) onMascotClick();
  };

  if (!visible) return null;
  if (!src || !rive) return null;

  const offset = 24;
  const posStyle = position === 'bottom-right'
    ? { right: offset, bottom: offset, top: 'auto', left: 'auto' }
    : position === 'top-left'
    ? { left: offset, top: offset, bottom: 'auto', right: 'auto' }
    : position === 'top-right'
    ? { right: offset, top: offset, bottom: 'auto', left: 'auto' }
    : { left: offset, bottom: offset, top: 'auto', right: 'auto' };

  return (
    <motion.div
      key={state}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      style={{
        position: 'fixed',
        ...posStyle,
        zIndex,
        width: size,
        height: size,
        pointerEvents: interactive ? 'auto' : 'none',
        userSelect: 'none',
        willChange: 'transform',
        ...(floating && { animation: 'mascotFloat 6s ease-in-out infinite' }),
      }}
      whileHover={interactive ? { scale: 1.03 } : undefined}
      whileTap={interactive ? { scale: 0.97 } : undefined}
      onClick={handleClick}
    >
      {aura && (
        <div
          className="absolute inset-0 rounded-full flex items-center justify-center"
          style={{
            width: size * 1.5,
            height: size * 1.5,
            marginLeft: -size * 0.25,
            marginTop: -size * 0.25,
            boxShadow: `0 0 20px rgba(139, 92, 246, 0.25), 0 0 40px rgba(139, 92, 246, 0.12)`,
            pointerEvents: 'none',
          }}
        />
      )}

      <div style={{ width: size, height: size, position: 'absolute', inset: 0 }}>
        <Rive
          src={src}
          stateMachine={stateMachineName}
          artboard={undefined}
          shouldResizeCanvasToContainer
          style={{ width: '100%', height: '100%' }}
        />
      </div>

      {/* تأثير bounce خفيف عند الضغط */}
      <motion.div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          pointerEvents: 'none',
          transform: `scale(${1 + bounceTrigger * 0.05})`,
          opacity: Math.max(0, 1 - bounceTrigger * 0.2),
          transition: 'all 0.3s ease-out',
        }}
      />
    </motion.div>
  );
}
