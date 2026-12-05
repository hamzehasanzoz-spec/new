// tokens.js — رموز الحركة الموحّدة لـ MEDDY BUDDY
// كل حلقة motion في التطبيق تُقرأ من هنا — لا قيم عشوائية في الملفات.

/** نوابض (spring) بأسماء دلالية */
export const spring = {
  /** سريع وحاسم — الأزرار والأيقونات */
  snappy: { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 },
  /** هادئ — البطاقات والصفوف */
  soft: { type: 'spring', stiffness: 260, damping: 26 },
  /** مرن — العُقد والعناصر البارزة */
  bouncy: { type: 'spring', stiffness: 520, damping: 22, mass: 0.9 },
  /** ثقيل — الألواح الكبيرة */
  heavy: { type: 'spring', stiffness: 180, damping: 24, mass: 1.4 },
};

/** مدد زمنية (ثوانٍ) */
export const dur = {
  fast: 0.16,
  base: 0.24,
  slow: 0.4,
  page: 0.32,
};

/** منحنيات تسهيل */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
};

/** طبقات z */
export const z = {
  base: 0,
  card: 10,
  sticky: 30,
  overlay: 50,
  modal: 100,
  toast: 200,
};

/** ضغط موحّد لكل عنصر تفاعلي */
export const press = {
  /** الأزرار: انخفاض رأسي + انكماش خفيف */
  button: { whileTap: { y: 3, scale: 0.985 }, transition: spring.snappy },
  /** العُقد: انكماش أوضح */
  node: { whileTap: { scale: 0.92 }, transition: spring.bouncy },
  /** البطاقات والصفوف */
  card: { whileTap: { scale: 0.99 }, transition: spring.soft },
  /** الأيقونات الصغيرة */
  icon: { whileTap: { scale: 0.92 }, transition: spring.snappy },
};

/** ظلال الأزرار المجسّمة (تُستخدم مع whileTap) */
export const btnShadow = {
  primary: { rest: '0 4px 0 0 #6D28D9', press: '0 1px 0 0 #6D28D9' },
  accent: { rest: '0 4px 0 0 #0D9488', press: '0 1px 0 0 #0D9488' },
  danger: { rest: '0 4px 0 0 #DC2626', press: '0 1px 0 0 #DC2626' },
  gold: { rest: '0 4px 0 0 #D99A00', press: '0 1px 0 0 #D99A00' },
  neutral: { rest: '0 4px 0 0 #DDE1EC', press: '0 1px 0 0 #DDE1EC' },
};

/** إعدادات whileInView الافتراضية */
export const inView = { once: true, amount: 0.4 };

/** تتابع (stagger) مختصر */
export const stagger = (i, step = 0.05) => ({ delay: i * step });