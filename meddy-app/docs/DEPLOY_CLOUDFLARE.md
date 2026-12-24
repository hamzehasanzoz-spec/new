# النشر على Cloudflare Pages

هذا هو مسار النشر المعتمد. Vercel أُزيل بعد أن فشلت كل نشراته منذ 12 ديسمبر 2025
بلا سجل يمكن قراءته، بينما كان البناء النظيف ينجح في CI.

## البنية

```
meddy-app/
  dist/                  ← ناتج Vite (يُرفع كما هو)
  functions/api/*.js     ← دوال Pages: langgraph / generate-quiz / ingest-document / analytics / health
  server/*.js            ← منطق مشترك يعمل على Workers وNode (بلا Buffer أو process.env)
  public/_routes.json    ← يحصر الدوال في /api/* فقط
  public/_headers        ← سياسة الكاش + رؤوس الأمان (CSP، HSTS، Permissions-Policy…)
  wrangler.toml          ← اسم المشروع ومجلد الإخراج
```

لماذا `_routes.json` مهم: بعد إضافة أي دالة، تُشغَّل الدالة على *كل* طلب ما لم تُستثنَ المسارات.
`include: ["/api/*"]` يعني أن ملفات التطبيق الثابتة تُخدم مجاناً وبلا حدود، ولا تستهلك حصة الدوال.

## قاعدة البيانات (Supabase)

نفّذ ملفات SQL بالترتيب من SQL Editor:

1. `supabase-learn.sql` — التقدّم والتحفيز.
2. `supabase-phase-e.sql` — الأسئلة والملفات والتغطية.
3. `supabase-chat-files.sql` — المحادثات والرسائل وجداول `documents`/`document_chunks`
   مع pgvector (بعد `profiles`)، وسياسات RLS، ودالة `match_document_chunks`.
4. `supabase-srs.sql` ثم `supabase-push.sql` ثم `supabase-analytics.sql` حسب الحاجة.

**فهرسة ملفات الطلاب (RAG):** نقطة `POST /api/ingest-document` تستقبل
`Authorization: Bearer <access_token>` وجسم JSON:
`{ filename, title?, mimeType?, sizeBytes?, text }`. يُستخرج نص PDF في المتصفح
عبر `src/lib/fileExtractor.js` ثم يُرسل النص (حد 80,000 حرف، 120 مقتطفاً كحد أقصى).
الخادم يفكّك النص، يولّد تمثيلات `jina-embeddings-v3` بدفعات، ويحفظ المستند
بحالة `pending` والمقتطفات بتوكن المستخدم نفسه (RLS) بلا service role. يتطلب
`JINA_API_KEY` و`VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`، ويخضع للسقف اليومي
المشترك وحدّ 10 عمليات فهرسة في الساعة لكل مستخدم. من واجهة «المكتبة» يفتح الطالب
«فهرسة للمدرّب»، يُستخرج النص في المتصفح (`pdfjs-dist` يُحمَّل كسولاً عند اختيار PDF
ولا يدخل التحميل الأول)، ثم تُستدعى النقطة وتظهر البطاقة مع إمكانية الحذف من الفهرس.
المستندات المرفوضة من الإدارة لا تعيدها دالة البحث الدلالي.

## المتغيّرات المطلوبة

| المتغيّر | أين يُستخدم | إلزامي |
|---|---|---|
| `VITE_SUPABASE_URL` | وقت البناء (العميل) + التحقق على الخادم | نعم عند ربط Supabase |
| `VITE_SUPABASE_ANON_KEY` | وقت البناء (العميل) + التحقق على الخادم | نعم عند ربط Supabase |
| `SUPABASE_URL` + `SUPABASE_ANON_KEY` | الخادم (التحقق من الجلسات؛ بديل عن أسماء Vite) | اختياري |
| `GROQ_API_KEYS` | الخادم (مفاتيح مفصولة بفواصل) | للدردشة والتوليد |
| `OPENROUTER_KEY` | الخادم (احتياطي) | اختياري |
| `JINA_API_KEY` | الخادم (RAG) | اختياري |
| `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` | الخادم (القياس) | اختياري |
| `SITE_URL` | الخادم (ترويسة OpenRouter) | اختياري |
| `AI_DAILY_LIMIT` | الخادم (السقف اليومي المشترك لطلبات الذكاء الاصطناعي) | اختياري (الافتراضي 500) |
| `VITE_VAPID_PUBLIC_KEY` | وقت البناء | عند تفعيل التذكير |

**تنبيه مهم:** كل ما يبدأ بـ `VITE_` يُدمج في الحزمة وقت البناء، فلا بد أن يكون موجوداً
في بيئة البناء نفسها (لوحة Pages أو GitHub Actions)، وليس فقط في بيئة التشغيل.

## الطريقة أ — ربط Git في لوحة Cloudflare (الأبسط)

1. Workers & Pages → Create → Pages → Connect to Git.
2. اختر المستودع `hamzehasanzoz-spec/new` والفرع `main`.
3. الإعدادات:
   - Framework preset: **Vite**
   - Root directory: **`meddy-app`**
   - Build command: **`npm run build`**
   - Build output directory: **`dist`**
   - Node version: **22** (متغيّر بيئة `NODE_VERSION=22`)
4. أضف متغيّرات البيئة من الجدول أعلاه (Production وPreview).
5. Deploy. بعد أول نجاح، راقب `/api/health`.

## الطريقة ب — النشر من GitHub Actions (موصى به: السجل يظهر في Actions)

1. أنشئ توكن API من Cloudflare: My Profile → API Tokens → Create Token
   بصلاحية **Cloudflare Pages: Edit**، وحدّد الحساب.
2. أضف في المستودع → Settings → Secrets and variables → Actions:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID` (من Overview في لوحة Cloudflare)
   - واختيارياً: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`
3. ادفع إلى `main`. مسار `.github/workflows/deploy-pages.yml` يشغّل:
   `npm ci` → فحص حزم الخادم → الاختبارات → البناء → `wrangler pages deploy`.
4. قبل إضافة الأسرار يتخطّى المسار نفسه بهدوء، فلا يفشل CI.

أول نشر ينشئ المشروع تلقائياً باسم `meddy-buddy`، ويصبح الرابط:
`https://meddy-buddy.pages.dev`

## التحقق بعد كل نشر

```bash
curl -s https://meddy-buddy.pages.dev/api/health
# {"ok":true,"app":"MEDDY BUDDY","providers":["groq"],"supabase":true,"analytics":false,"rateLimit":"memory"}
```

- `providers` فارغة ⇒ لم تصل مفاتيح الذكاء الاصطناعي إلى بيئة الصفحة.
- `supabase: false` ⇒ `VITE_SUPABASE_URL` غير موجودة.
- `rateLimit: "memory"` ⇒ العدّاد لكل نسخة على حدة؛ انظر «حدود الطلبات» أدناه.
- 404 على `/api/health` ⇒ الدوال لم تُنشر (تحقق من `functions/` و`_routes.json`).

**ملاحظة CSP:** سياسة المحتوى في `public/_headers` تسمح بالاتصال بـ Supabase
(`https://*.supabase.co` و`wss://*.supabase.co`) وبالموقع نفسه فقط. إذا أضفت نطاق
Supabase مخصصاً أو غيّرت `VITE_ANALYTICS_ENDPOINT` إلى نطاق خارجي فأضف أصله إلى
`connect-src`. بصمة `script-src` تطابق السكربت المضمّن في `index.html`، واختبار
`tests/securityHeaders.test.js` يفشل تلقائياً إن تغيّر السكربت دون تحديث البصمة.

## حدود الطلبات (حماية التكلفة)

المسارات المدفوعة (`/api/langgraph` و`/api/generate-quiz`) تتحقق أولاً من توكن
`Authorization: Bearer <access_token>` لدى Supabase Auth (`/auth/v1/user`) قبل أي
استرجاع أو توليد. التوكن المزوّر أو المنتهي يعيد **401**، وتعذّر الوصول إلى
Supabase أو غياب إعداد التحقق يعيد **503** (فشل مغلق — لا يُقبل توكن غير موثّق).
لا يُقبل التوكن داخل جسم الطلب. لا يوجد مسار ذكاء اصطناعي عام بلا توثيق:
`/api/chat` القديم أُزيل لأن الواجهة لا تستدعيه وكان يستهلك المفاتيح بلا حساب.

كل مسار ذكاء اصطناعي موثّق يحمل حدّاً افتراضياً في `server/rateLimit.js`:

| المسار | الحد | النافذة | المفتاح |
|---|---|---|---|
| `/api/langgraph` | 20 | 10 دقائق | معرّف المستخدم |
| `/api/generate-quiz` | 8 | 15 دقيقة | معرّف المستخدم |
| `/api/ingest-document` | 10 | ساعة | معرّف المستخدم |

عند التجاوز يعود **429** مع `Retry-After` ورسالة عربية، ولا يصل الطلب إلى المزوّد.
عنوان IP لا يُخزَّن: يُحوَّل إلى بصمة SHA-256 قبل استخدامه مفتاحاً.

**السقف اليومي المشترك للتكلفة:** فوق حدود المستخدم يعمل عدّاد يومي واحد لكل
مسارات الذكاء الاصطناعي (`global:ai`، نافذة 24 ساعة بتوقيت UTC) قيمته الافتراضية
**500 طلب**، ويُضبط عبر متغيّر البيئة `AI_DAILY_LIMIT` (القيمة غير الصالحة تعود
إلى الافتراضي). عند بلوغه يعود **429** برسالة «بلغ التطبيق حدّه اليومي…» قبل أي
استرجاع أو اتصال بالمزوّد، ويُصفَّر تلقائياً مع اليوم التالي.

الحد يعمل بلا أي إعداد، لكن العدّادات تكون داخل النسخة الحالية. لجعلها مشتركة:

1. Workers & Pages → KV → Create namespace باسم `RATE_LIMIT`.
2. انسخ Namespace ID إلى `wrangler.toml` (الكتلة المعلّقة في نهاية الملف).
3. أعد النشر، وتأكد أن `/api/health` يعيد `"rateLimit":"kv"`.

ملاحظة حدّة: KV في الخطة المجانية يسمح بألف كتابة يومياً. كل طلب AI ناجح يكتب
عدّاد السقف اليومي وعدّاد المستخدم (كتابتان)، لذا الافتراضي 500 طلب يومياً يستهلك
حدّ الكتابة المجاني كاملاً تقريباً. إن رفعت `AI_DAILY_LIMIT` فوق ذلك على الخطة
المجانية فقد يفشل KV في الكتابة ويتحوّل العدّ إلى الذاكرة لكل نسخة (fail-open).
إن كبر الاستخدام فالانتقال إلى Workers Rate Limiting أو Durable Object أو خطة KV
مدفوعة هو الخطوة التالية، لا رفع الحدود.

## النطاق المخصص (لاحقاً)

1. Pages → المشروع → Custom domains → Set up a domain.
2. أضف CNAME إلى `<project>.pages.dev`.
3. أضف النطاق في Supabase → Authentication → URL Configuration (Site URL + Redirect URLs).

## التراجع

Pages → Deployments → اختر نشراً ناجحاً سابقاً → **Rollback**.
التراجع فوري ولا يحتاج إعادة بناء.

## ما تغيّر عن Vercel

| Vercel | Cloudflare Pages |
|---|---|
| `api/*.js` بصيغة `(req, res)` أو Edge | `functions/api/*.js` بصيغة `onRequestPost(context)` |
| `vercel.json` rewrites + headers | `public/_redirects` (غير مطلوب) + `public/_headers` |
| `process.env` | `context.env` |
| `Buffer` | `atob` + `TextDecoder` |
| `vercel.json` cron | لاحقاً: دالة مجدولة أو Supabase pg_cron |

## مؤجّل بوعي

- **إرسال Web Push**: يحتاج مفاتيح VAPID وحزمة توقيع؛ سيعود كدالة مجدولة عند تفعيله.
  منطق التوقيت موجود ومُختبر في `server/pushTime.js`.
- **Cron التذكير**: Cloudflare Workers Cron متاح، لكنه يحتاج حساباً مربوطاً بالدوال.
- **التوليد من ملفات PDF**: مسار RAG مكتمل برمجياً عبر `/api/ingest-document` و`match_document_chunks`
  في Supabase، ويحتاج مشروع Supabase حقيقي ومفتاح `JINA_API_KEY` للتشغيل الفعلي.
