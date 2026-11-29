import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

/**
 * Mascot - كائن حي تفاعلي يعتمد على الصور فقط (بدون Lottie، بدون مصمم، مجاني 100%)
 * يدعم الصور اللي عندك في public/assets/
 * عندما تنقل صور من "New folder (4)" إلى public/assets، عدّل على OBJECT_IMAGE_MAP أدناه
 */

// الحالات المدعومة للماسكوت
const MASCOT_STATES = {
  IDLE: 'idle',           // حالة الاستراحة الطبيعية (طفو + تنفس + رمش)
  LISTENING: 'listening', // يستمع للمستخدم (يكتب في الدردشة)
  THINKING: 'thinking',   // الذكاء الاصطناعي يفكر في الرد
  TALKING: 'talking',     // الذكاء الاصطناعي يتكلم / يرد الآن
  HAPPY: 'happy',         // سعيد / نجاح عملية
  SAD: 'sad',             // حزين / حدث خطأ
  LOADING: 'loading',     // تحميل
  SUCCESS: 'success',     // نجاح محدد
  ERROR: 'error',         // خطأ محدد
  CURIOUS: 'curious',     // فضولي
};

// ============================================================
// ⚠️ عدل هنا بأسماء الصور الحقيقية اللي عندك في public/assets/
// الصور الحالية المستخدمة من المجلد public/assets/ الموجود في المشروع
// ============================================================
const OBJECT_IMAGE_MAP = {
  [MASCOT_STATES.IDLE]: '/assets/neutral.png',
  [MASCOT_STATES.LISTENING]: '/assets/curious.png',
  [MASCOT_STATES.THINKING]: '/assets/thinking.png',
  [MASCOT_STATES.TALKING]: '/assets/happy.png', // إذا عندك صورة بفم مفتوح، ضعها هنا بدلاً من happy.png
  [MASCOT_STATES.HAPPY]: '/assets/happy.png',
  [MASCOT_STATES.SAD]: '/assets/sleepy.png',
  [MASCOT_STATES.LOADING]: '/assets/thinking.png',
  [MASCOT_STATES.SUCCESS]: '/assets/cheerful.png',
  [MASCOT_STATES.ERROR]: '/assets/sleepy.png',
  [MASCOT_STATES.CURIOUS]: '/assets/curious.png',
  // صورة للرمش (العينين المغلقة) - تستخدم تلقائياً كل بضع ثوانٍ
  BLINK: '/assets/sleepy.png',
};

// ألوان الهالة الضوئية المحيطة بكل حالة
const STATE_AURA_COLORS = {
  [MASCOT_STATES.IDLE]: '#8B5CF6',      // بنفسجي
  [MASCOT_STATES.LISTENING]: '#3B82F6', // أزرق
  [MASCOT_STATES.THINKING]: '#F59E0B',  // برتقال
  [MASCOT_STATES.TALKING]: '#10B981',   // أخضر
  [MASCOT_STATES.HAPPY]: '#22C55E',     // أخضر فاتح
  [MASCOT_STATES.SAD]: '#6B7280',       // رمادي
  [MASCOT_STATES.LOADING]: '#8B5CF6',   // بنفسجي
  [MASCOT_STATES.SUCCESS]: '#10B981',   // أخضر
  [MASCOT_STATES.ERROR]: '#EF4444',     // أحمر
  [MASCOT_STATES.CURIOUS]: '#3B82F6',   // أزرق
};

const DEFAULT_SIZE = 110;

export default function Mascot({
  state = MASCOT_STATES.IDLE,
  size = DEFAULT_SIZE,
  className = '',
  floating = true,
  breathing = true,
  interactive = true,
  aura = true,
  onClick,
  blinkInterval = 4000, // كل كم ميلوثانية يرمش الماسكوت
  'aria-label': ariaLabel = 'مساعد MEDDY BUDDY التفاعلي',
  ...props
}) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [isTalking, setIsTalking] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [bounceTrigger, setBounceTrigger] = useState(0);
  const imgRef = useRef(null);

  // preload الصور لتجنب الوميض عند التبديل بين الحالات
  useEffect(() => {
    const imagesToPreload = Object.values(OBJECT_IMAGE_MAP);
    imagesToPreload.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // 1. تتبع حركة الماوس (Parallax head tracking)
  // الماسكوت يلتفت يميناً/يساراً وأسفل/أعلى حسب مكان الماوس على الشاشة
  useEffect(() => {
    if (!interactive) return;
    const handleMouseMove = (e) => {
      const { innerWidth, innerHeight } = window;
      const x = ((e.clientX / innerWidth) - 0.5) * 25; // أقصى ميلان 25 درجة
      const y = ((e.clientY / innerHeight) - 0.5) * 25;
      setMousePosition({ x, y });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [interactive]);

  // 2. الرمش التلقائي كل blinkInterval + وقت عشوائي
  useEffect(() => {
    const blink = () => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 200); // مدة الرمشة 200ms
      const nextBlink = blinkInterval + Math.random() * 3000;
      setTimeout(blink, nextBlink);
    };
    const timer = setTimeout(blink, blinkInterval);
    return () => clearTimeout(timer);
  }, [blinkInterval]);

  // 3. حركة "التكلم" - عندما تكون الحالة TALKING، يظهر مؤشر فم نابض
  useEffect(() => {
    if (state === MASCOT_STATES.TALKING) {
      setIsTalking(true);
      return;
    }
    setIsTalking(false);
  }, [state]);

  // 4. تأثير النرتع (Bounce) عند النقر على الماسكوت
  const handleClick = useCallback(() => {
    setBounceTrigger((t) => t + 1);
    if (onClick) onClick();
  }, [onClick]);

  // 5. تحديد الصورة المعروضة بناءً على الحالة والرمش
  const getImage = useCallback(() => {
    if (isBlinking) {
      return OBJECT_IMAGE_MAP.BLINK || OBJECT_IMAGE_MAP[MASCOT_STATES.IDLE];
    }
    return OBJECT_IMAGE_MAP[state] || OBJECT_IMAGE_MAP[MASCOT_STATES.IDLE];
  }, [state, isBlinking]);

  const auraColor = STATE_AURA_COLORS[state] || STATE_AURA_COLORS[MASCOT_STATES.IDLE];

  return (
    <motion.div
      className={`relative flex items-center justify-center pointer-events-auto ${className}`}
      style={{
        width: size,
        height: size,
        perspective: 1200,
        cursor: interactive ? 'pointer' : 'default',
      }}
      // حركة الطفو الدائم (Floating) للأعلى والأسفل
      animate={{
        y: floating ? [0, -12, 0] : 0,
        rotateX: interactive ? mousePosition.y * 0.6 : 0,
        rotateY: interactive ? mousePosition.x * 0.6 : 0,
      }}
      transition={{
        y: floating
          ? {
              duration: 4,
              repeat: Infinity,
              ease: 'easeInOut',
            }
          : { duration: 0 },
        rotateX: { type: 'spring', stiffness: 140, damping: 28 },
        rotateY: { type: 'spring', stiffness: 140, damping: 28 },
      }}
      whileTap={{ scale: 0.9 }}
      onClick={handleClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
      tabIndex={interactive ? 0 : -1}
      role="button"
      aria-label={ariaLabel}
      aria-live="polite"
      aria-busy={state === MASCOT_STATES.LOADING || state === MASCOT_STATES.THINKING}
      {...props}
    >
      {/* 1. الهالة الضوئية المحيطة (Aura Glow) */}
      {aura && (
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            width: size * 1.8,
            height: size * 1.8,
            marginTop: -size * 0.4,
            marginLeft: -size * 0.4,
            background: `radial-gradient(circle at center, ${auraColor}35 0%, ${auraColor}00 70%)`,
            filter: 'blur(24px)',
            opacity: state === MASCOT_STATES.IDLE ? 0.45 : 0.75,
            pointerEvents: 'none',
            zIndex: 0,
          }}
          animate={{
            opacity: state === MASCOT_STATES.IDLE ? [0.3, 0.7, 0.3] : [0.6, 1, 0.6],
            scale: [0.85, 1.15, 0.85],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      )}

      {/* 2. طبقة الماسكوت الرئيسية (للعمق البصري) */}
      <motion.div
        className="w-full h-full relative z-10"
        // حركة التنفس (Breathing) - يكبر ويصغر ببطء
        animate={{
          scale: breathing ? [1, 1.04, 1] : 1,
          // اهتزاز خفيف beim الاستماع
          ...(state === MASCOT_STATES.LISTENING && { x: [0, -4, 4, 0] }),
          // ميلان خفيف beim التفكير
          ...(state === MASCOT_STATES.THINKING && { rotate: [0, -3, 3, 0] }),
        }}
        transition={{
          scale: breathing
            ? { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0 },
          ...(state === MASCOT_STATES.LISTENING && {
            x: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
          }),
          ...(state === MASCOT_STATES.THINKING && {
            rotate: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' },
          }),
        }}
      >
        {/* 3. مؤشر الفم beim التكلم (نابض للأعلى والأسفل) */}
        {isTalking && state === MASCOT_STATES.TALKING && (
          <motion.div
            className="absolute -bottom-6 left-1/2 -translate-x-1/2"
            style={{
              width: size * 0.3,
              height: size * 0.3,
              background: '#FFFFFF',
              borderRadius: '50%',
              boxShadow: `0 0 16px ${auraColor}`,
              opacity: 0.85,
            }}
            animate={{
              scale: [0.4, 1, 0.4],
              opacity: [0.2, 0.9, 0.2],
            }}
            transition={{
              duration: 0.18,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        )}

        {/* 4. الصورة الرئيسية مع انتقال ناعم عند تغيير الحالة */}
        <AnimatePresence mode="wait">
          <motion.img
            key={getImage()}
            src={getImage()}
            alt={`Coach Mascot - ${state}`}
            className="absolute inset-0 w-full h-full object-contain drop-shadow-2xl filter drop-shadow-[0_0_10px_rgba(0,0,0,0.35)]"
            style={{
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
            initial={{ opacity: 0, scale: 0.85, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 1.1, rotate: 3 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            onError={(e) => {
              e.target.style.display = 'none';
              // fallback: رسم دائرة ملونة إذا الصورة مفقودة
              e.target.parentElement?.insertAdjacentHTML(
                'beforeend',
                `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;border-radius:50%;background:${auraColor};color:#fff;font-weight:bold;font-size:${size * 0.25}px;">⚕</div>`
              );
            }}
            ref={imgRef}
          />
        </AnimatePresence>

        {/* 5. تأثير النرتع beim النقر (Bounce effect) */}
        <motion.div
          className="absolute inset-0"
          animate={{ scale: [1, 1.2, 1], opacity: [0, 0.35, 0] }}
          transition={{
            duration: 0.4,
            repeat: bounceTrigger,
          }}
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

// تصدير الحالات لاستخدامها في مكونات أخرى (مثل ChatCoach)
export { MASCOT_STATES };