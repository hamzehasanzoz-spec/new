// setupPrefs.js — تفضيلات التهيئة الأولى المحفوظة على الجهاز فقط.
//
// مصدر واحد لموعد الامتحان ودقائق المذاكرة ووقت التذكير، تقرأه شاشة
// التهيئة وعدّاد الامتحان وإعدادات الإشعارات، فلا تتناقض النسخ.
import { dayKey } from './dateKey.js';

export const EXAM_DATE_KEY = 'meddy_exam_date';
export const DAILY_MINUTES_KEY = 'meddy_daily_minutes_v1';
export const REMINDER_HOUR_KEY = 'meddy_reminder_hour_v1';
export const DEFAULT_REMINDER_HOUR = 20; // الثامنة مساءً

export const DAILY_MINUTE_OPTIONS = [10, 15, 25, 40];
export const MINUTES_TO_XP = { 10: 20, 15: 30, 25: 50, 40: 100 };
export const REMINDER_HOUR_OPTIONS = [18, 19, 20, 21, 22];

function storeOf(store) {
  if (store) return store;
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function readValue(store, key) {
  try {
    return storeOf(store)?.getItem(key) || '';
  } catch {
    return '';
  }
}

function writeValue(store, key, value) {
  const target = storeOf(store);
  if (!target) return false;
  try {
    target.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function removeValue(store, key) {
  try {
    storeOf(store)?.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

/* ── موعد الامتحان ────────────────────────────────────────────────────────── */
/** تاريخ صالح بصيغة YYYY-MM-DD فقط (لا نقبل تواريخ تُصحّح نفسها مثل 31 فبراير). */
export function isValidExamDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

/** تاريخ اليوم المحلي بصيغة YYYY-MM-DD — لحقل التاريخ وحدّه الأدنى. */
export function todayISO(now = Date.now()) {
  const date = new Date(now);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function getExamDate(store) {
  const value = readValue(store, EXAM_DATE_KEY);
  return isValidExamDate(value) ? value : '';
}

/** يحفظ موعد الامتحان، أو يمسحه عند تمرير قيمة فارغة. */
export function setExamDate(value, store) {
  if (!value) {
    removeValue(store, EXAM_DATE_KEY);
    return '';
  }
  if (!isValidExamDate(value)) return getExamDate(store);
  writeValue(store, EXAM_DATE_KEY, value);
  return value;
}

/** الأيام المتبقية على موعد الامتحان، أو null إن لم يكن محدداً. */
export function daysUntilExam(value, now = Date.now()) {
  if (!isValidExamDate(value)) return null;
  const target = new Date(`${value}T00:00:00`);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
}

/* ── دقائق المذاكرة اليومية ───────────────────────────────────────────────── */
/** يحوّل دقائق مختارة إلى هدف XP اليومي المعتمد. */
export function xpForMinutes(minutes) {
  const value = Number(minutes);
  if (MINUTES_TO_XP[value]) return MINUTES_TO_XP[value];
  const nearest = DAILY_MINUTE_OPTIONS.reduce(
    (best, option) => (Math.abs(option - value) < Math.abs(best - value) ? option : best),
    DAILY_MINUTE_OPTIONS[0],
  );
  return MINUTES_TO_XP[nearest];
}

/** يعيد أقرب خيار دقائق لهدف XP قائم (كي تبدأ التهيئة من اختيار سابق). */
export function minutesForXp(xp) {
  const value = Number(xp);
  const exact = DAILY_MINUTE_OPTIONS.find((option) => MINUTES_TO_XP[option] === value);
  if (exact) return exact;
  return DAILY_MINUTE_OPTIONS.reduce(
    (best, option) => (
      Math.abs(MINUTES_TO_XP[option] - value) < Math.abs(MINUTES_TO_XP[best] - value)
        ? option
        : best
    ),
    DAILY_MINUTE_OPTIONS[0],
  );
}

export function getDailyMinutes(store) {
  const value = Number(readValue(store, DAILY_MINUTES_KEY));
  return DAILY_MINUTE_OPTIONS.includes(value) ? value : 15;
}

export function setDailyMinutes(minutes, store) {
  const value = DAILY_MINUTE_OPTIONS.includes(Number(minutes)) ? Number(minutes) : 15;
  writeValue(store, DAILY_MINUTES_KEY, String(value));
  return value;
}

/* ── وقت التذكير ──────────────────────────────────────────────────────────── */
export function getReminderHour(store) {
  const raw = readValue(store, REMINDER_HOUR_KEY);
  if (!raw) return DEFAULT_REMINDER_HOUR;
  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 && value <= 23 ? value : DEFAULT_REMINDER_HOUR;
}

export function setReminderHour(hour, store) {
  const value = Number(hour);
  const safe = Number.isFinite(value)
    ? Math.max(0, Math.min(23, Math.round(value)))
    : DEFAULT_REMINDER_HOUR;
  writeValue(store, REMINDER_HOUR_KEY, String(safe));
  return safe;
}

/** صياغة عربية قصيرة للساعة: 20 → «8:00 مساءً». */
export function formatReminderHour(hour) {
  const value = Number.isInteger(Number(hour)) ? Number(hour) : DEFAULT_REMINDER_HOUR;
  if (value === 0) return '12:00 منتصف الليل';
  if (value < 12) return `${value}:00 صباحاً`;
  if (value === 12) return '12:00 ظهراً';
  return `${value - 12}:00 مساءً`;
}

/** مفتاح اليوم الحالي — يُستخدم لتفادي تذكيرين في اليوم نفسه. */
export function reminderDayKey() {
  return dayKey();
}
