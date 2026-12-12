// api/push-send.js — يرسل التذكير المسائي لاشتراكات Web Push.
//
// التشغيل: Vercel Cron كل ساعة (انظر vercel.json)، أو يدوياً:
//   curl -H "Authorization: Bearer $CRON_SECRET" https://<app>/api/push-send
//
// المتغيرات المطلوبة على الخادم:
//   SUPABASE_SERVICE_ROLE_KEY  (أو VITE_SUPABASE_ANON_KEY غير كافٍ — نحتاج قراءة كل الصفوف)
//   VITE_SUPABASE_URL
//   VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY / VAPID_SUBJECT (mailto:...)
//   CRON_SECRET
//
// الحزمة `web-push` اختيارية: إن لم تُثبَّت يعيد 501 برسالة واضحة بدل الانهيار.
import { createClient } from '@supabase/supabase-js';

const CRON_SECRET = process.env.CRON_SECRET || '';
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || process.env.VITE_VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:hello@meddybuddy.app';

const MESSAGES = [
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

export default async function handler(req, res) {
  if (CRON_SECRET) {
    const auth = req.headers?.authorization || '';
    if (auth !== `Bearer ${CRON_SECRET}`) {
      res.status(401).json({ error: 'unauthorized' });
      return;
    }
  }
  if (!SUPABASE_URL || !SERVICE_KEY) {
    res.status(501).json({ error: 'supabase service key not configured' });
    return;
  }
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    res.status(501).json({ error: 'VAPID keys not configured' });
    return;
  }

  let webpush;
  try {
    webpush = (await import('web-push')).default;
  } catch {
    res.status(501).json({ error: 'web-push package not installed (npm i web-push)' });
    return;
  }
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

  const supabase = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
  const { data, error } = await supabase.from('push_subscriptions').select('*');
  if (error) {
    res.status(502).json({ error: 'could not read subscriptions' });
    return;
  }

  const now = new Date();
  const due = (data || []).filter((row) => isDueNow(row, now));
  const message = MESSAGES[now.getUTCDate() % MESSAGES.length];
  let sent = 0;
  const expired = [];

  for (const row of due) {
    try {
      await webpush.sendNotification(
        { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
        JSON.stringify({ ...message, url: '/#/learn', tag: 'meddy-daily' }),
      );
      sent += 1;
    } catch (err) {
      if (err?.statusCode === 404 || err?.statusCode === 410) expired.push(row.endpoint);
    }
  }

  if (expired.length) {
    await supabase.from('push_subscriptions').delete().in('endpoint', expired);
  }

  res.status(200).json({ due: due.length, sent, removed: expired.length });
}
