import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * CoachMascotPro - شخصية MEDDY BUDDY الاحترافية التفاعلية
 * مرافقة هادئة للطالب - لا تتحرك عشوائياً، لا تتقلب بشكل مزعج
 * فقط حركات طبيعية وخفيفة تجعلها تبدو "حية"
 */

// الحالات المدعومة - فقط الحالات المهمة
const MASCOT_STATES = {
  IDLE: 'idle',           // استراحة طبيعية (الوضع الافتراضي)
  LISTENING: 'listening', // يستمع للطالب (يكتب)
  THINKING: 'thinking',   // يفكر (الذكاء الاصطناعي يجيب)
  TALKING: 'talking',     // يتكلم/يرد
  HAPPY: 'happy',         // فرح (إجابة صحيحة/نجاح)
  SAD: 'sad',             // حزن (إجابة خاطئة)
  LOADING: 'loading',     // تحميل
  SUCCESS: 'success',     // نجاح محدد
  ERROR: 'error',         // خطأ محدد
  WELCOME: 'welcome',     // ترحيب أولي
  CURIOUS: 'listening',   // اسم بديل متوافق
  CELEBRATE: 'success',   // اسم بديل متوافق
};

// خريطة الصور - صور من مجلد public/assets/
const STATE_IMAGES = {
  [MASCOT_STATES.IDLE]: '/assets/neutral.png',
  [MASCOT_STATES.LISTENING]: '/assets/curious.png',
  [MASCOT_STATES.THINKING]: '/assets/thinking.png',
  [MASCOT_STATES.TALKING]: '/assets/explining.png',
  [MASCOT_STATES.HAPPY]: '/assets/happy.png',
  [MASCOT_STATES.SAD]: '/assets/sleepy.png',
  [MASCOT_STATES.LOADING]: '/assets/thinking.png',
  [MASCOT_STATES.SUCCESS]: '/assets/cheerful.png',
  [MASCOT_STATES.ERROR]: '/assets/sad close up.jfif',
  [MASCOT_STATES.WELCOME]: '/assets/welcome.png',
  BLINK: '/assets/sleepy.png', // للرمش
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
}) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [bounceTrigger, setBounceTrigger] = useState(0);
  const [hovered, setHovered] = useState(false);
  const containerRef = useRef(null);

  // preload الصور
  useEffect(() => {
    const images = Object.values(STATE_IMAGES);
    images.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // تتبع الماوس (الرأس يميل خفيفاً naar الماوس)
  useEffect(() => {
    const handleMouseMove = (e) => {
      const { innerWidth, innerHeight } = window;
      const x = ((e.clientX / innerWidth) - 0.5) * 15;
      const y = ((e.clientY / innerHeight) - 0.5) * 15;
      setMousePosition({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // الرمش التلقائي كل 4-7 ثوانٍ
  useEffect(() => {
    const blink = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 200);
      const nextBlink = 4000 + Math.random() * 4000;
      setTimeout(blink, nextBlink);
    };
    const timer = setTimeout(blink, 4000);
    return () => clearTimeout(timer);
  }, []);

  // حركة التكلم (فم نابض)
  useEffect(() => {
    if (state === MASCOT_STATES.TALKING) {
      setIsTalking(true);
    } else {
      setIsTalking(false);
    }
  }, [state]);

  // تحديد الصورة المعروضة
  const getImage = useCallback(() => {
    if (isBlinking) {
      return STATE_IMAGES.BLINK || STATE_IMAGES[MASCOT_STATES.IDLE];
    }
    return STATE_IMAGES[state] || STATE_IMAGES[MASCOT_STATES.IDLE];
  }, [state, isBlinking]);

  const auraColor = STATE_AURA_COLORS[state] || STATE_AURA_COLORS[MASCOT_STATES.IDLE];

  // دوال عامة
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

  // حساب موضع الثبات (ثابت في مكانه)
  const getPositionStyle = () => {
    const offset = 25;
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

  return (
    <motion.div
      ref={containerRef}
      className="fixed pointer-events-auto"
      style={{
        ...getPositionStyle(),
        width: size,
        height: size,
        perspective: 1200,
        cursor: 'pointer',
        zIndex: zIndex,
      }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{
        opacity: 1,
        scale: 1,
        y: [0, -8, 0],
        rotateX: mousePosition.y * 0.4,
        rotateY: mousePosition.x * 0.4,
      }}
      exit={{ opacity: 0, scale: 0.8 }}
      transition={{
        opacity: { duration: 0.4, ease: 'easeOut' },
        scale: { type: 'spring', stiffness: 200, damping: 20 },
        y: { duration: 5, repeat: Infinity, ease: 'easeInOut' },
        rotateX: { type: 'spring', stiffness: 80, damping: 25 },
        rotateY: { type: 'spring', stiffness: 80, damping: 25 },
      }}
      whileTap={{ scale: 0.9 }}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* الهالة الضوئية */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          width: size * 1.5,
          height: size * 1.5,
          marginTop: -size * 0.25,
          marginLeft: -size * 0.25,
          background: `radial-gradient(circle at center, ${auraColor}25 0%, ${auraColor}00 70%)`,
          filter: 'blur(16px)',
          opacity: state === MASCOT_STATES.IDLE ? 0.3 : 0.5,
          pointerEvents: 'none',
          zIndex: 0,
        }}
        animate={{
          opacity: state === MASCOT_STATES.IDLE ? [0.2, 0.5, 0.2] : [0.4, 0.7, 0.4],
          scale: [0.9, 1.1, 0.9],
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />

      {/* طبقة الشخصية */}
      <motion.div
        className="w-full h-full relative z-10"
        animate={{
          scale: [1, 1.03, 1],
          ...(state === MASCOT_STATES.LISTENING && { x: [0, -2, 2, 0] }),
          ...(state === MASCOT_STATES.THINKING && { rotate: [0, -2, 2, 0] }),
        }}
        transition={{
          scale: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
          ...(state === MASCOT_STATES.LISTENING && {
            x: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
          }),
          ...(state === MASCOT_STATES.THINKING && {
            rotate: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
          }),
        }}
      >
        {/* مؤشر التكلم */}
        {isTalking && state === MASCOT_STATES.TALKING && (
          <motion.div
            className="absolute -bottom-5 left-1/2 -translate-x-1/2"
            style={{
              width: size * 0.25,
              height: size * 0.25,
              background: '#FFFFFF',
              borderRadius: '50%',
              boxShadow: `0 0 10px ${auraColor}`,
              opacity: 0.7,
            }}
            animate={{
              scale: [0.4, 1, 0.4],
              opacity: [0.2, 0.7, 0.2],
            }}
            transition={{
              duration: 0.2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}

        {/* الصورة الرئيسية */}
        <AnimatePresence mode="wait">
          <motion.img
            key={getImage()}
            src={getImage()}
            alt={`Coach Mascot - ${state}`}
            className="absolute inset-0 w-full h-full object-contain drop-shadow-lg filter drop-shadow-[0_0_8px_rgba(0,0,0,0.25)]"
            style={{ userSelect: 'none', WebkitUserSelect: 'none' }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        </AnimatePresence>

        {/* تأثير النقر */}
        <motion.div
          className="absolute inset-0"
          animate={{ scale: [1, 1.15, 1], opacity: [0, 0.25, 0] }}
          transition={{ duration: 0.3, repeat: bounceTrigger }}
          style={{
            pointerEvents: 'none',
            borderRadius: '50%',
            background: 'rgba(255,255,255,0.3)',
            mixBlendMode: 'screen',
          }}
        />
      </motion.div>
    </motion.div>
  );
}

// تصدير الحالات
export { MASCOT_STATES };