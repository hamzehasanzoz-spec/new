// achievements.js — قواعد التحفيز الهادئ: متى نحتفل، وماذا نشارك.
//
// الاحتفال محصور في لحظتين حقيقيتين: اجتياز جلسة (أول مرة أو مراجعة اليوم)
// وسلسلة بلغت معلماً. لا confetti على كل نقرة ولا على إعادة لا تضيف شيئاً.

/** معالم السلسلة المعروضة في التطبيق — مصدر واحد للبطاقة والمشاركة. */
export const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100, 365];

/** يعيد المعلم نفسه إن كانت السلسلة تساويه، وإلا null. */
export function streakMilestone(days) {
  const n = Math.floor(Number(days) || 0);
  return STREAK_MILESTONES.includes(n) ? n : null;
}

/** المعلم التالي بعد عدد الأيام الحالي، أو null بعد آخر معلم. */
export function nextStreakMilestone(days) {
  const n = Math.max(0, Math.floor(Number(days) || 0));
  return STREAK_MILESTONES.find((m) => m > n) || null;
}

/**
 * نص المشاركة الموحّد: سطرا الإنجاز ثم توقيع التطبيق ورابطه.
 * لا يحتوي أي بيانات شخصية — فقط ما يراه الطالب على الشاشة.
 */
export function buildShareText({ title, detail, url } = {}) {
  const lines = [title, detail].map((x) => String(x || '').trim()).filter(Boolean);
  const signature = 'MEDDY BUDDY — دراستك الطبية في مسار واحد';
  const link = String(url || '').trim();
  return `${lines.join('\n')}\n\n${signature}${link ? `\n${link}` : ''}`;
}

/** نسخ نص إلى الحافظة — يعيد نجاح العملية لا يرمي. */
export async function copyText(text, scope = globalThis) {
  const clip = scope?.navigator?.clipboard;
  if (!clip?.writeText) return false;
  try {
    await clip.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * مشاركة عبر Web Share إن توفرت، وإلا نسخ إلى الحافظة.
 * يعيد: 'shared' | 'copied' | 'cancelled' | 'failed'
 */
export async function shareText({ title, text, url, scope = globalThis } = {}) {
  const nav = scope?.navigator;
  if (nav?.share) {
    try {
      await nav.share(url ? { title, text, url } : { title, text });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copyText(text, scope)) ? 'copied' : 'failed';
}
