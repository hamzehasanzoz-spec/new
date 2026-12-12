# Web Push — التذكير المسائي

العميل جاهز ومختبَر. ما ينقص هو مفاتيح VAPID وقاعدة البيانات وطرف الإرسال.

## 1) توليد المفاتيح

```bash
npm run vapid
```

انسخ الناتج:

| المتغير | المكان | ملاحظة |
|---|---|---|
| `VITE_VAPID_PUBLIC_KEY` | `.env.local` + Vercel | عام، يصل إلى المتصفح |
| `VAPID_PRIVATE_KEY` | Vercel فقط | لا يُرفع إلى Git أبداً |
| `VAPID_SUBJECT` | Vercel | `mailto:you@example.com` |
| `CRON_SECRET` | Vercel | سلسلة عشوائية طويلة |

## 2) قاعدة البيانات

شغّل `supabase-push.sql` كاملاً في Supabase → SQL Editor.
الجدول `push_subscriptions` محمي بـ RLS: كل مستخدم يقرأ ويكتب صفوفه فقط.

## 3) تثبيت مرسل الإشعارات

```bash
npm i web-push
```

بدون هذه الحزمة يعيد `/api/push-send` الرمز 501 برسالة واضحة.

## 4) المجدول (Vercel Cron)

أضف إلى `vercel.json`:

```json
{
  "crons": [{ "path": "/api/push-send", "schedule": "0 * * * *" }]
}
```

يعمل كل ساعة، ويرسل فقط لمن حانت ساعته المحلية (`reminder_hour`، الافتراضي 20).
Vercel يمرّر `Authorization: Bearer $CRON_SECRET` تلقائياً إن ضُبط المتغير.

## 5) ما يراه الطالب

- المفتاح يظهر في **حسابي → الإعدادات → تذكير مسائي** فقط إذا:
  - كان المتصفح يدعم Service Worker + PushManager + Notification،
  - وُجد `VITE_VAPID_PUBLIC_KEY` وقت البناء.
- على iPhone يظهر «ثبّت التطبيق أولاً» لأن iOS لا يسمح بالإشعارات خارج PWA مثبّت.
- رفض الإذن يُعرض كحالة معطّلة مع إرشاد لإعدادات المتصفح — بلا نوافذ متكررة.

## 6) الاختبار محلياً

1. `npm run build && npx vite preview --port 4173`.
2. سجّل الدخول، افتح حسابي → الإعدادات → فعّل «تذكير مسائي».
3. تأكد من وصول صف في `push_subscriptions`.
4. استدعِ الطرف يدوياً (يتخطى فلترة الساعة إن عدّلت `reminder_hour` مؤقتاً):

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/push-send
```

> ملاحظة: `vite preview` لا يشغّل دوال `api/`. للتجربة الكاملة استخدم `vercel dev`.
