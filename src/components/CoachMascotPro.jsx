import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

/**
 * CoachMascotPro - شخصية MEDDY BUDDY المرافقة الهادئة
 * بسيطة ومضمونة العمل: صورة واحدة + تأثيرات CSS خفيفة فقط
 * لا صور متداخلة، لا حركة سريعة، لا تشوه
 * حالات: idle, listening, thinking, talking, happy, sad, loading, success, error, welcome
 */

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
};

// خريطة الصور البسيطة - صورة واحدة لكل حالة من ملفات الويب الموجودة
const STATE_IMAGES = {
  [MASCOT_STATES.IDLE]: '/assets/neutral.png',
  [MASCOT_STATES.LISTENING]: '/assets/curious.png',
  [MASCOT_STATES.THINKING]: '/assets/thinking.png',
  [MASCOT_STATES.TALKING]: '/assets/thinking.png',
  [MASCOT_STATES.HAPPY]: '/assets/happy.png',
  [MASCOT_STATES.SAD]: '/assets/sad close up.jfif',
  [MASCOT_STATES.LOADING]: '/assets/thinking.png',
  [MASCOT_STATES.SUCCESS]: '/assets/happy.png',
  [MASCOT_STATES.ERROR]: '/assets/sad close up.jfif',
  [MASCOT_STATES.WELCOME]: '/assets/welcome.png',
};

// ألوان الهالة لكل حالة (خفيفة)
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
};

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
  const [bounceTrigger, setBounceTrigger] = useState(0);

  // الرمش الخفيف النادر كل 6-10 ثوانٍ (لا حركة سريعة)
  useEffect(() => {
    const blink = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 200);
      const nextBlink = 6000 + Math.random() * 6000;
      setTimeout(blink, nextBlink);
    };
    const timer = setTimeout(blink, 6000);
    return () => clearTimeout(timer);
  }, []);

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

  const imageSrc = STATE_IMAGES[state] || STATE_IMAGES[MASCOT_STATES.IDLE];
  const auraColor = STATE_AURA_COLORS[state] || STATE_AURA_COLORS[MASCOT_STATES.IDLE];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.2 }}
      style={{
        position: 'fixed',
        ...getPositionStyle(),
        zIndex,
        width: size,
        height: size,
        pointerEvents: interactive ? 'auto' : 'none',
        userSelect: 'none',
        willChange: 'transform',
        // تأثير float خفيف جداً وبطيء
        ...(floating && {
          animation: 'mascotFloat 6s ease-in-out infinite',
        }),
      }}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={handleClick}
    >
      {/* هالة خفيفة حول الشخصية */}
      {aura && (
        <div
          className="absolute inset-0 rounded-full flex items-center justify-center"
          style={{
            width: size * 1.5,
            height: size * 1.5,
            marginLeft: -size * 0.25,
            marginTop: -size * 0.25,
            boxShadow: `0 0 20px ${auraColor}40, 0 0 40px ${auraColor}20`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* الصورة الرئيسية فقط - لا صور متداخلة */}
      <img
        src={imageSrc}
        alt="ماسوك MEDDY BUDDY"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
          display: 'block',
          // الرمش الخفيف - تقليل عتامة الصورة فقط
          opacity: isBlinking ? 0.4 : 1,
          transition: 'opacity 0.2s ease',
          filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.2))',
        }}
      />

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

// نمط الـ float يُحقن مرة واحدة فقط
if (typeof document !== 'undefined' && !document.getElementById('medbuddy-mascot-float')) {
  const style = document.createElement('style');
  style.id = 'medbuddy-mascot-float';
  style.textContent = `
    @keyframes mascotFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }
  `;
  document.head.appendChild(style);
}
