# Web Push — التذكير المسائي

العميل جاهز ومختبَر، لكن **التسليم غير مفعّل**: لا توجد دالة إرسال (`/api/push-send`) في
المستودع، ولذلك تبقى واجهة التذكير مخفية افتراضياً. لا تظهر واجهة الاشتراك ولا طلب الإذن
إلا إذا كان `VITE_PUSH_ENABLED=true` وقت البناء **وفُهم أن مرسل الإشعارات منشور فعلاً**.
الافتراضي في `.env.example` هو `VITE_PUSH_ENABLED=false`.

> لذلك لا يعِد التطبيق الطالب بتذكير لا يعمل: `ReminderPrompt` و`PushToggle` يختفيان
> تماماً عندما تكون القيمة مختلفة عن `'true'`.

## 1) توليد مفاتيح VAPID

```bash
npm run vapid
```

انسخ الناتج إلى الأماكن التالية على **Cloudflare Pages**:

| المتغيّر | المكان | ملاحظة |
|---|---|---|
| `VITE_VAPID_PUBLIC_KEY` | متغيّرات بناء Cloudflare Pages (أو `.env.local` محلياً) | عام، يصل إلى المتصفح |
| `VAPID_PRIVATE_KEY` | Cloudflare Pages → Settings → Variables and Secrets (Secret) | لا يُرفع إلى Git ولا يبدأ بـ `VITE_` |
| `VAPID_SUBJECT` | Cloudflare Pages (Secret) | `mailto:you@example.com` |
| `CRON_SECRET` | Cloudflare Pages (Secret) | سلسلة عشوائية طويلة للمجدول |

## 2) قاعدة البيانات

شغّل الملفات بالترتيب في Supabase → SQL Editor:

1. `supabase-core.sql` (ينشئ `profiles` ودالة `is_admin()` التي تعتمد عليها بقية الملفات).
2. `supabase-push.sql` — ينشئ `push_subscriptions` مع RLS: كل مستخدم يقرأ ويكتب صفوفه فقط.

## 3) بناء دالة الإرسال (غير منفّذة بعد)

المطلوب دالة `functions/api/push-send.js` تعمل على Cloudflare Pages/Workers:

- تتحقق من `Authorization: Bearer <CRON_SECRET>` ولا تقبل إلا POST/auth الصحيح.
- تقرأ `push_subscriptions` بـ`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` (سِرّان على الخادم فقط).
- ترسل فقط لمن حانت ساعته المحلية (`reminder_hour` مع `timezone`)، وتستفيد من منطق
  `server/pushTime.js` المختبَر.
- تحذف الاشتراكات المنتهية (404/410) وتعيد ملخّصاً بلا كشف أي مفتاح أو رمز.
- تستخدم توقيع Web Push (VAPID)؛ مكتبة `web-push` تعتمد على وحدات Node ولا تعمل مباشرة
  على Workers، لذا يلزم حل Web Crypto متوافق أو Worker مخصّص — لا تعتمد على `web-push`
  كما هي.

## 4) المجدول (Cloudflare)

Cloudflare Pages Functions لا تدعم Cron Triggers مباشرة. الخيارات:

- **Worker منفصل صغير** بـCron Trigger كل ساعة يستدعي
  `https://meddy-buddy.pages.dev/api/push-send` مع `Authorization: Bearer $CRON_SECRET`، أو
- **Supabase pg_cron + pg_net** يستدعي الدالة نفسها بنفس الترويسة.

المهم أن يمرّر المجدول السر، وأن ترسل الدالة فقط لمن حانت ساعته المحلية.

## 5) التفعيل والاختبار

1. بعد نشر دالة الإرسال فقط، اضبط `VITE_PUSH_ENABLED=true` في متغيّرات بناء Cloudflare Pages
   (أو `.env.local` محلياً) وأعد البناء.
2. للتجربة المحلية الكاملة مع دوال `functions/api` استخدم:

```bash
npm run build
npm run preview:cf
```

> `vite preview` لا يشغّل دوال `functions/api/`؛ استخدم `npm run preview:cf` (wrangler pages dev).

3. سجّل الدخول، افتح حسابي → الإعدادات → فعّل «تذكير مسائي».
4. تأكد من وصول صف في `push_subscriptions`.
5. استدعِ الدالة يدوياً مع السر:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://meddy-buddy.pages.dev/api/push-send
```

## 6) ما يراه الطالب عند التفعيل

- المفتاح يظهر في **حسابي → الإعدادات → تذكير مسائي** فقط إذا:
  - كان `VITE_PUSH_ENABLED=true` وقت البناء،
  - وُجد `VITE_VAPID_PUBLIC_KEY` وقت البناء،
  - ودعم المتصفح Service Worker + PushManager + Notification.
- على iPhone يظهر «ثبّت التطبيق أولاً» لأن iOS لا يسمح بالإشعارات خارج PWA مثبّت.
- رفض الإذن يُعرض كحالة معطّلة مع إرشاد لإعدادات المتصفح — بلا نوافذ متكررة.
