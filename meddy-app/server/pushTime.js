// pushTime.js — منطق التوقيت للتذكير المسائي، منفصل عن أي حزمة إرسال.
//
// كان داخل api/push-send.js الذي حُذف مع الانتقال إلى Cloudflare Pages.
// إرسال Push الحقيقي يحتاج مفاتيح VAPID وحزمة توقيع، وسيعود كدالة مجدولة
// على الخادم عند تفعيل الميزة؛ أما "من يحين وقته الآن" فهو منطق نقي يُختبر هنا.

export const PUSH_MESSAGES = [
  { title: 'دقيقة مراجعة تكفي', body: 'بطاقات اليوم تنتظرك في MEDDY BUDDY.' },
  { title: 'حافظ على سلسلتك', body: 'جلسة قصيرة الآن، وتنجو سلسلتك.' },
  { title: 'سؤال واحد فقط', body: 'افتح التطبيق وأجب سؤالاً — لا أكثر.' },
];

/** الساعة المحلية للمشترك من اسم منطقته الزمنية. */
export function localHour(timezone, now = new Date()) {
  try {
    const hour = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone || 'UTC', hour: 'numeric', hour12: false,
    }).format(now);
    return Number(hour) % 24;
  } catch {
    return now.getUTCHours();
  }
}

/** هل حان وقت هذا المشترك الآن؟ (ساعة واحدة لكل مشترك) */
export function isDueNow(subscription, now = new Date()) {
  const hour = Number(subscription?.reminder_hour);
  if (!Number.isFinite(hour)) return false;
  return localHour(subscription?.timezone, now) === hour;
}

/** رسالة اليوم، ثابتة لكل يوم كي لا تتبدّل أثناء التشغيل. */
export function messageFor(now = new Date()) {
  return PUSH_MESSAGES[now.getUTCDate() % PUSH_MESSAGES.length];
}
