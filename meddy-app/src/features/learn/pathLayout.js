// pathLayout.js — هندسة المسار المتعرّج (Zigzag) للمراحل.
//
// التموّج: 8 مواضع متكرّرة [0,+1,+2,+1,0,-1,-2,-1] × amplitude
// المسافة الرأسية ثابتة (gapY) لتبقى مريحة للإبهام.
// كل الإحداثيات中心-محورية (center-based) — تُطبّق بـ translate(-50%,-50%).

/** نمط التموّج الأفقي (8 مواضع) */
export const WAVE = [0, 1, 2, 1, 0, -1, -2, -1];

const DEFAULTS = {
  width: 320,
  padX: 56,
  gapY: 104,
  amplitude: 52,
  tailSpace: 120,
};

/**
 * بناء إحداثيات العُقد.
 * @param {Array} stages قائمة المراحل (تحتاج فقط `id` و`state`)
 * @param {object} opts تجاوزات الأبعاد
 * @returns {Array<{id, x, y, state, index}>}
 */
export function buildPathLayout(stages, opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  const list = Array.isArray(stages) ? stages : [];
  const scale = o.width / 320;

  return list.map((s, i) => {
    const wave = WAVE[i % WAVE.length];
    const rawX = o.width / 2 + wave * o.amplitude * scale;
    // منع تجاوز الحدود مع احترام نصف قطر العقدة
    const minX = o.padX * 0.5;
    const maxX = o.width - o.padX * 0.5;
    const x = Math.min(maxX, Math.max(minX, rawX));

    return {
      id: s.id,
      index: i,
      x,
      y: o.padX + i * o.gapY,
      state: s.state || 'locked',
      title: s.title || s.ar || '',
      meta: s,
    };
  });
}

/** ارتفاع الحاوية الكافية لآخر عقدة */
export function pathHeight(points, opts = {}) {
  const o = { ...DEFAULTS, ...opts };
  if (!points || points.length === 0) return o.padX * 2;
  return points[points.length - 1].y + o.tailSpace;
}

/**
 * مسار SVG (Q curves) يربط مراكز العُقد.
 * الانحناء الرأسي يجعل الخط ناعماً بدل الزوايا الحادة.
 */
export function pathD(points) {
  if (!points || points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const midY = (prev.y + cur.y) / 2;
    // منحنيان متتاليان عبر منتصف المسافة الرأسية
    d += ` C ${prev.x} ${midY}, ${cur.x} ${midY}, ${cur.x} ${cur.y}`;
  }
  return d;
}

/**
 * نسبة التقدّم (0..1) لملء الخط: تُحسب من عدد العُقد المكتملة.
 * @param {Array} points
 * @returns {number}
 */
export function pathProgress(points) {
  if (!points || points.length < 2) return 0;
  const done = points.filter((p) => p.state === 'done').length;
  return Math.max(0, Math.min(1, done / (points.length - 1)));
}

/** العقدة الحالية (أول عقدة state==='current') */
export function currentNode(points) {
  if (!points) return null;
  return points.find((p) => p.state === 'current') || null;
}

/** تحويل قائمة مراحل إلى عقد بحالات محسوبة من التقدّم */
export function withStates(stages, completedCount) {
  const list = Array.isArray(stages) ? stages : [];
  return list.map((s, i) => ({
    ...s,
    state: i < completedCount ? 'done' : i === completedCount ? 'current' : 'locked',
  }));
}