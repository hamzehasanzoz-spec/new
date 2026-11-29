import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

/**
 * CoachMascotPro - شخصية MEDDY BUDDY الحية التفاعلية
 * مبنية من طبقات WebP من مجلد MEDBUDDY RIV/character/assets/
 * لا تستخدم .riv file، بل تقلد سلوك Rive عبر CSS + React:
 * تنفس، طفح، تتبع نظر، رمش، فم يتكلم، إمالة رأس، انتقالات ناعمة بين الحالات
 */

// الحالات المدعومة - متوافقة مع كل الكود الحالي
export const MASCOT_STATES = {
  IDLE: 'idle',
  LISTENING: 'listening',
  THINKING: 'thinking',
  TALKING: 'talking',
  HAPPY: 'happy',
  SAD: 'sad',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
  WELCOME: 'welcome',
  CURIOUS: 'curious',
  CELEBRATE: 'celebrate',
};

// خريطة الحالات إلى أسماء ملفات الويب في MEDBUDDY RIV/character/assets/
const STATE_ASSETS = {
  [MASCOT_STATES.IDLE]: 'neutral',
  [MASCOT_STATES.LISTENING]: 'curious',
  [MASCOT_STATES.THINKING]: 'thinking',
  [MASCOT_STATES.TALKING]: 'thinking',
  [MASCOT_STATES.HAPPY]: 'happy',
  [MASCOT_STATES.SAD]: 'sad',
  [MASCOT_STATES.LOADING]: 'thinking',
  [MASCOT_STATES.SUCCESS]: 'happy',
  [MASCOT_STATES.ERROR]: 'sad',
  [MASCOT_STATES.WELCOME]: 'neutral',
  [MASCOT_STATES.CURIOUS]: 'curious',
  [MASCOT_STATES.CELEBRATE]: 'happy',
};

// ألوان الهالة لكل حالة (خفيفة ومهذبة)
const STATE_AURA_COLORS = {
  [MASCOT_STATES.IDLE]: '#8B5CF6',
  [MASCOT_STATES.LISTENING]: '#3B82F6',
  [MASCOT_STATES.THINKING]: '#F59E0B',
  [MASCOT_STATES.TALKING]: '#10B981',
  [MASCOT_STATES.HAPPY]: '#22C55E',
  [MASCOT_STATES.SAD]: '#6B7280',
  [MASCOT_STATES.LOADING]: '#8B5CF6',
  [MASCOT_STATES.SUCCESS]: '#10B981',
  [MASCOT_STATES.ERROR]: '#EF4444',
  [MASCOT_STATES.WELCOME]: '#3B82F6',
  [MASCOT_STATES.CURIOUS]: '#3B82F6',
  [MASCOT_STATES.CELEBRATE]: '#22C55E',
};

// واجهة المكون
export default function CoachMascotPro({
  state = MASCOT_STATES.IDLE,
  size = 90,
  zIndex = 200,
  position = 'bottom-left',
  onMascotClick,
  onStateChange,
  visible = true,
  floating = true,
  breathing = true,
  interactive = true,
  aura = true,
}) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [bounceTrigger, setBounceTrigger] = useState(0);
  const [currentAsset, setCurrentAsset] = useState('neutral');

  // تحديث اسم الأصل حسب الحالة مع انتقال ناعم
  useEffect(() => {
    const asset = STATE_ASSETS[state] || 'neutral';
    setCurrentAsset(asset);
  }, [state]);

  // الرمش التلقائي كل 3-7 ثوانٍ
  useEffect(() => {
    const blink = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 180);
      const nextBlink = 3000 + Math.random() * 5000;
      setTimeout(blink, nextBlink);
    };
    const timer = setTimeout(blink, 3000);
    return () => clearTimeout(timer);
  }, []);

  // حركة التكلم (فم يفتح ويغلق بسرعة)
  useEffect(() => {
    if (state === MASCOT_STATES.TALKING) {
      setIsTalking(true);
    } else {
      setIsTalking(false);
    }
  }, [state]);

  // تتبع الماوس (الرأس والعيون تميل نحو المؤشر)
  useEffect(() => {
    if (!interactive) return;
    const handleMouseMove = (e) => {
      const { innerWidth, innerHeight } = window;
      const x = ((e.clientX / innerWidth) - 0.5) * 12;
      const y = ((e.clientY / innerHeight) - 0.5) * 12;
      setMousePosition({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [interactive]);

  // دوال عامة يمكن استدعاؤها من أي مكان عبر coachMascotAPI (في FloatingCoachPro)
  const setMascotState = useCallback((newState) => {
    setState(newState);
    if (onStateChange) onStateChange(newState);
  }, [onStateChange]);

  const triggerBounce = useCallback(() => {
    setBounceTrigger((t) => t + 1);
  }, []);

  const handleClick = useCallback(() => {
    triggerBounce();
    if (onMascotClick) onMascotClick();
  }, [triggerBounce, onMascotClick]);

  // حساب موضع الثبات
  const getPositionStyle = () => {
    const offset = 24;
    switch (position) {
      case 'bottom-left':
        return { left: offset, bottom: offset, top: 'auto', right: 'auto' };
      case 'bottom-right':
        return { right: offset, bottom: offset, top: 'auto', left: 'auto' };
      case 'top-left':
        return { left: offset, top: offset, bottom: 'auto', right: 'auto' };
      case 'top-right':
        return { right: offset, top: offset, bottom: 'auto', left: 'auto' };
      default:
        return { left: offset, bottom: offset, top: 'auto', right: 'auto' };
    }
  };

  if (!visible) return null;

  const baseSize = size;
  const headWidth = baseSize * 0.55;
  const headHeight = baseSize * 0.78;
  const eyeHeight = baseSize * 0.14;
  const mouthHeight = baseSize * 0.09;

  // إحداثيات تقريبية للطبقات (تناسب manifest.js في MEDBUDDY RIV)
  const headX = (baseSize - headWidth) / 2;
  const headY = baseSize * 0.12;
  const eyesY = headY + headHeight * 0.28;
  const browsY = headY + headHeight * 0.18;
  const mouthY = headY + headHeight * 0.62;
  const blushY = headY + headHeight * 0.52;

  const auraColor = STATE_AURA_COLORS[state] || STATE_AURA_COLORS[MASCOT_STATES.IDLE];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{ duration: 0.25 }}
      style={{
        position: 'fixed',
        ...getPositionStyle(),
        zIndex,
        width: baseSize,
        height: baseSize,
        pointerEvents: interactive ? 'auto' : 'none',
        userSelect: 'none',
        willChange: 'transform',
      }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={handleClick}
    >
      {/* هالة الحالة حول الماسوك */}
      {aura && (
        <motion.div
          className="absolute inset-0 rounded-full flex items-center justify-center"
          animate={{
            boxShadow: bounceTrigger % 2 === 0
              ? `0 0 24px ${auraColor}44, 0 0 48px ${auraColor}22`
              : `0 0 32px ${auraColor}66, 0 0 64px ${auraColor}33`,
          }}
          transition={{ duration: 2, repeat: Infinity, repeatType: 'mirror' }}
          style={{ width: baseSize * 1.4, height: baseSize * 1.4, marginLeft: -baseSize * 0.2, marginTop: -baseSize * 0.2 }}
        />
      )}

      {/* حاوية الشخصية */}
      <div
        className="relative"
        style={{
          width: baseSize,
          height: baseSize,
          position: 'relative',
          transformOrigin: '50% 100%',
          // تنفس مستمر للجسم
          ...(breathing && {
            animation: `mascotBreath ${4 + Math.random() * 2}s ease-in-out infinite`,
          }),
          // طفح خفيف
          ...(floating && {
            animation: `mascotFloat ${5 + Math.random() * 3}s ease-in-out infinite`,
          }),
        }}
      >
        {/* الجسم + المعطف */}
        <img
          src="/assets/torso.webp"
          alt="جسم الماسوك"
          style={{
            position: 'absolute',
            left: 0,
            top: baseSize * 0.55,
            width: baseSize,
            height: baseSize * 0.45,
            objectFit: 'contain',
            pointerEvents: 'none',
            zIndex: 1,
            filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.25))',
          }}
        />

        {/* קבוצת الرأس (نفصلة عن الجسم لتميل بحرية) */}
        <motion.div
          className="absolute"
          style={{
            left: headX,
            top: headY,
            width: headWidth,
            height: headHeight,
            position: 'absolute',
            transformOrigin: '50% 44%',
            willChange: 'transform',
            // ميلان الرأس نحو الماوس + ميلان حسب الحالة
            transform: `rotate(${
              mousePosition.x * 0.15 +
              (state === MASCOT_STATES.THINKING ? -4 : state === MASCOT_STATES.CURIOUS ? 3 : 0)
            }deg) translateY(${mousePosition.y * 0.1}px)`,
            transition: 'transform 0.15s ease-out',
          }}
        >
          {/* الرأس الأساسي */}
          <img
            src="/assets/head.webp"
            alt="رأس الماسوك"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              zIndex: 2,
            }}
          />

          {/* طبقة الحواجب (تتغير حسب الحالة) */}
          <img
            src={`/assets/${currentAsset}__brows.webp`}
            alt="حاجبي الماسوك"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              zIndex: 3,
              opacity: isBlinking ? 0 : 1,
              transition: 'opacity 0.15s ease',
            }}
          />

          {/* طبقة العيون (تتغير حسب الحالة + رمش) */}
          <img
            src={`/assets/${currentAsset}__eyes.webp`}
            alt="عيني الماسوك"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              zIndex: 4,
              // تتبع النظر خفيف
              transform: `translate(${mousePosition.x * 0.3}px, ${mousePosition.y * 0.3}px)`,
              // الرمش - ضغط رأسي
              transformOrigin: '50% 50%',
              ...(isBlinking && { transform: 'scaleY(0.15)' }),
              transition: 'all 0.12s ease',
            }}
          />

          {/* طبقة الفم (تفتح وتغلق عند التكلم) */}
          <img
            src={`/assets/${currentAsset}__mouth.webp`}
            alt="فم الماسوك"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              pointerEvents: 'none',
              zIndex: 5,
              // حركة الفم عند التكلم
              transform: isTalking ? 'scaleY(1.4)' : 'scaleY(1)',
              transformOrigin: '50% 50%',
              transition: 'transform 0.08s ease',
            }}
          />

          {/* الخدود (تظهر في حالات الفرح والخجل) */}
          {(state === MASCOT_STATES.HAPPY || state === MASCOT_STATES.SUCCESS || state === MASCOT_STATES.CELEBRATE) && (
            <img
              src="/assets/blush.webp"
              alt="خدي الماسوك"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                pointerEvents: 'none',
                zIndex: 6,
                opacity: 0.6,
              }}
            />
          )}

          {/* الخدود (تظهر في حالات الفرح والخجل) */}
          {(state === MASCOT_STATES.HAPPY || state === MASCOT_STATES.SUCCESS || state === MASCOT_STATES.CELEBRATE) && (
            <img
              src="/assets/medbuddy-blush.webp"
              alt="خدي الماسوك"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                pointerEvents: 'none',
                zIndex: 6,
                opacity: 0.6,
              }}
            />
          )}
        </motion.div>

        {/* ظل تفاعلي تحت الجسم */}
        <div
          className="absolute"
          style={{
            left: '50%',
            bottom: baseSize * 0.02,
            transform: 'translateX(-50%)',
            width: baseSize * 0.6,
            height: baseSize * 0.08,
            background: 'radial-gradient(50% 50% at 50% 50%, rgba(0,0,0,0.35), transparent 70%)',
            filter: 'blur(4px)',
            zIndex: 0,
            pointerEvents: 'none',
            ...(floating && {
              animation: `mascotShadow ${5 + Math.random() * 3}s ease-in-out infinite`,
            }),
          }}
        />
      </div>
    </motion.div>
  );
}

// أنماط التنفيس والطفح والظل تُحقن عبر CSS مرة واحدة
if (typeof document !== 'undefined' && !document.getElementById('medbuddy-mascot-styles')) {
  const style = document.createElement('style');
  style.id = 'medbuddy-mascot-styles';
  style.textContent = `
    @keyframes mascotBreath {
      0%, 100% { transform: scaleY(1); }
      50% { transform: scaleY(1.03); }
    }
    @keyframes mascotFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
    }
    @keyframes mascotShadow {
      0%, 100% { transform: translateX(-50%) scaleX(1); opacity: 0.35; }
      50% { transform: translateX(-50%) scaleX(0.85); opacity: 0.2; }
    }
  `;
  document.head.appendChild(style);
}
