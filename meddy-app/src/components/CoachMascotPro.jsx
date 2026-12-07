import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';

/**
 * CoachMascotPro - Ø´Ø®ØµÙŠØ© MEDDY BUDDY Ø§Ù„Ù…Ø±Ø§ÙÙ‚Ø© Ø§Ù„Ù‡Ø§Ø¯Ø¦Ø©
 * Ø¨Ø³ÙŠØ·Ø© ÙˆÙ…Ø¶Ù…ÙˆÙ†Ø© Ø§Ù„Ø¹Ù…Ù„: ØµÙˆØ±Ø© ÙˆØ§Ø­Ø¯Ø© + ØªØ£Ø«ÙŠØ±Ø§Øª CSS Ø®ÙÙŠÙØ© ÙÙ‚Ø·
 * Ù„Ø§ ØµÙˆØ± Ù…ØªØ¯Ø§Ø®Ù„Ø©ØŒ Ù„Ø§ Ø­Ø±ÙƒØ© Ø³Ø±ÙŠØ¹Ø©ØŒ Ù„Ø§ ØªØ´ÙˆÙ‡
 * Ø­Ø§Ù„Ø§Øª: idle, listening, thinking, talking, happy, sad, loading, success, error, welcome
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

// Ø®Ø±ÙŠØ·Ø© Ø§Ù„ØµÙˆØ± Ø§Ù„Ø¨Ø³ÙŠØ·Ø© - ØµÙˆØ±Ø© ÙˆØ§Ø­Ø¯Ø© Ù„ÙƒÙ„ Ø­Ø§Ù„Ø© Ù…Ù† Ù…Ù„ÙØ§Øª Ø§Ù„ÙˆÙŠØ¨ Ø§Ù„Ù…ÙˆØ¬ÙˆØ¯Ø©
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

// Ø£Ù„ÙˆØ§Ù† Ø§Ù„Ù‡Ø§Ù„Ø© Ù„ÙƒÙ„ Ø­Ø§Ù„Ø© (Ø®ÙÙŠÙØ©)
const STATE_AURA_COLORS = {
  [MASCOT_STATES.IDLE]: '#7C3AED',
  [MASCOT_STATES.LISTENING]: '#2563EB',
  [MASCOT_STATES.THINKING]: '#B45309',
  [MASCOT_STATES.TALKING]: '#0F766E',
  [MASCOT_STATES.HAPPY]: '#15803D',
  [MASCOT_STATES.SAD]: '#4B5563',
  [MASCOT_STATES.LOADING]: '#7C3AED',
  [MASCOT_STATES.SUCCESS]: '#0F766E',
  [MASCOT_STATES.ERROR]: '#DC2626',
  [MASCOT_STATES.WELCOME]: '#2563EB',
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

  // Ø§Ù„Ø±Ù…Ø´ Ø§Ù„Ø®ÙÙŠÙ Ø§Ù„Ù†Ø§Ø¯Ø± ÙƒÙ„ 6-10 Ø«ÙˆØ§Ù†Ù (Ù„Ø§ Ø­Ø±ÙƒØ© Ø³Ø±ÙŠØ¹Ø©)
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
        // ØªØ£Ø«ÙŠØ± float Ø®ÙÙŠÙ Ø¬Ø¯Ø§Ù‹ ÙˆØ¨Ø·ÙŠØ¡
        ...(floating && {
          animation: 'mascotFloat 6s ease-in-out infinite',
        }),
      }}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      onClick={handleClick}
    >
      {/* Ù‡Ø§Ù„Ø© Ø®ÙÙŠÙØ© Ø­ÙˆÙ„ Ø§Ù„Ø´Ø®ØµÙŠØ© */}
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

      {/* Ø§Ù„ØµÙˆØ±Ø© Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ© ÙÙ‚Ø· - Ù„Ø§ ØµÙˆØ± Ù…ØªØ¯Ø§Ø®Ù„Ø© */}
      <img
        src={imageSrc}
        alt="Ù…Ø§Ø³ÙˆÙƒ MEDDY BUDDY"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
          display: 'block',
          // Ø§Ù„Ø±Ù…Ø´ Ø§Ù„Ø®ÙÙŠÙ - ØªÙ‚Ù„ÙŠÙ„ Ø¹ØªØ§Ù…Ø© Ø§Ù„ØµÙˆØ±Ø© ÙÙ‚Ø·
          opacity: isBlinking ? 0.4 : 1,
          transition: 'opacity 0.2s ease',
          filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.2))',
        }}
      />

      {/* ØªØ£Ø«ÙŠØ± bounce Ø®ÙÙŠÙ Ø¹Ù†Ø¯ Ø§Ù„Ø¶ØºØ· */}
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

// Ù†Ù…Ø· Ø§Ù„Ù€ float ÙŠÙØ­Ù‚Ù† Ù…Ø±Ø© ÙˆØ§Ø­Ø¯Ø© ÙÙ‚Ø·
if (typeof document !== 'undefined' && !document.getElementById('meddy-mascot-float')) {
  const style = document.createElement('style');
  style.id = 'meddy-mascot-float';
  style.textContent = `
    @keyframes mascotFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-4px); }
    }
  `;
  document.head.appendChild(style);
}
