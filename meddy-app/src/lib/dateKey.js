// dateKey.js — مفاتيح اليوم المحلية (وليس UTC).
//
// لماذا: الطالب في السعودية (UTC+3) كان يرى السلسلة والهدف اليومي
// يُعاد ضبطهما الساعة 3 صباحاً، لأن المفاتيح كانت تُبنى بـ toISOString.
// كل مفاتيح «اليوم» في التطبيق تُبنى الآن من التاريخ المحلي للجهاز.

/** مفتاح اليوم المحلي YYYY-MM-DD. */
export function dayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return dayKey(new Date());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** مفتاح اليوم بتوقيت UTC — للترحيل فقط (بيانات قديمة كُتبت به). */
export function utcDayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return utcDayKey(new Date());
  return d.toISOString().slice(0, 10);
}

/** إزاحة مفتاح يوم بعدد أيام (يتعامل مع الشهر/السنة والتحويل الصيفي). */
export function shiftDayKey(key, delta) {
  const [y, m, d] = String(key || '').split('-').map(Number);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return dayKey();
  const date = new Date(y, m - 1, d + Number(delta || 0), 12, 0, 0);
  return dayKey(date);
}

/** بداية الأسبوع (الاثنين) كمفتاح محلي. */
export function weekStartKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const mondayOffset = (d.getDay() + 6) % 7;
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - mondayOffset, 12, 0, 0));
}

/**
 * هل المفتاح هو يوم اليوم؟ يقبل أيضاً المفاتيح القديمة المكتوبة بـ UTC،
 * لكن فقط عندما لا تكون «أمس» محلياً — وإلا عُدّت أمسَ يوماً حاضراً في
 * المناطق شرق UTC عند الساعات الأولى بعد منتصف الليل.
 */
export function isDayKeyToday(key, now = new Date()) {
  const local = dayKey(now);
  if (key === local) return true;
  const utc = utcDayKey(now);
  return key === utc && utc >= local;
}
