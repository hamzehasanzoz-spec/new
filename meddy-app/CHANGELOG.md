# سجل التغييرات — MEDDY BUDDY

سجل مقروء للإصدارات، مشتق من رسائل الكوميت ومن `docs/PROFESSIONAL_ROADMAP_2027.md`.
الترتيب من الأحدث إلى الأقدم. كل إصدار يُقفل عند دفعة ناجحة في `main`.

## 2026-12-27 — تطبيق أندرويد (Capacitor 9) ومكتبة ذكية دون اتصال

**المرحلة 1+2 — الأساس والتكامل الأصلي (`dc4d24c`)**
- Capacitor 9.2.1 مع `appId = com.meddybuddy.app` و`webDir = dist` بلا `server.url`؛ Node 24 في `engines` وCI والنشر؛ إعادة توليد مشروع `android/` (minSdk 26، compile/target 37، AGP 9.4.1، Gradle 9.8.2، versionName 1.0.0).
- هوية أندرويد: أيقونات adaptive/legacy/round و11 شاشة بداية من أصول العلامة، خلفية `#EAF3FF`، أيقونة إشعار `ic_stat_meddy`، وتشديد `AndroidManifest` (`allowBackup=false`، `dataExtractionRules`، `usesCleartextTraffic=false`، إزالة `SCHEDULE_EXACT_ALARM`).
- تكامل أصلي كسول في `src/lib/nativeRuntime.js` (أشرطة النظام مع السمة، إخفاء شاشة البداية، لوحة المفاتيح، زر الرجوع: حوار → سجل → تصغير) بلا أي استيراد ثابت لحزم Capacitor في حزمة الويب.
- `platform.js`/`api.js` لتوجيه `/api` وروابط المشاركة خارج `https://localhost` داخل التطبيق؛ `server/cors.js` مع `withCors`/`preflight` لكل دوال `/api` الست؛ إصلاح `sendBeacon` عبر الأصول إلى `fetch keepalive`؛ مؤقّت الامتحان بموعد مطلق؛ تعطيل PWA داخل التطبيق؛ فتح الروابط الخارجية في المتصفح.
- `docs/MOBILE_ANDROID.md` يوثّق البنية والبناء (JDK 21 إلزامي لحزم Capacitor 9) والمتغيّرات والعوائق.

**المرحلة 3 — المكتبة الذكية (`a471bc9`)**
- `scripts/build-content.mjs` + `scripts/content-bundles.mjs`: تقسيم نصوص الأسئلة إلى `public/content/bundle/` (manifest مخطط 2 `kind: core` + وحدات حسب المادة/الموضوع ببصمات sha256) ووسائط إلى `content-dist/remote/` (manifest `kind: media` + ملفات) مع حد 100 MiB للنصوص يُفحص قبل أي كتابة/حذف، وتخطّي الأسئلة غير الصالحة.
- العميل: `src/content/library.js` يفضّل manifest الحزمة المضمّنة مع توافق خلفي مع manifest القديم؛ `src/content/media.js` + `mediaStore.js` + `nativeMediaStore.js`: تنزيل وسائط R2 لكل مادة مع تخطّي غير المتغيّر، فحص المساحة، استئناف `Range`، تحقّق SHA-256، تخزين Cache Storage أو نظام ملفات التطبيق (استيراد ديناميكي)، وحذف نظيف عند إزالة الحزمة.
- `src/lib/sha256.js` (SHA-256 تزايدي نقي JS) و`src/lib/pdfOptionalStub.js` مع alias في `vite.config.js` لتبعيتي jsPDF غير المستخدمتين (canvg/dompurify) → توفير ~51 KB gzip (إجمالي JS 776.0/830 KB).
- `VITE_MEDIA_BASE` في `.env.example` و`deploy-pages.yml` و`docs/MOBILE_ANDROID.md`؛ قواعد كاش جديدة في `public/_headers` لحزمة الأسئلة.
- اختبارات: 654/654 ناجحة (`tests/buildContent.test.js`, `tests/contentBundleClient.test.js` + تحديث `contentLibrary.test.js`)، 26/26 a11y، 11/11 لقطات، 5/5 E2E، CI وDeploy ناجحان.
- `docs/HANDOFF.md` جديد: حالة التسليم، بيئة البناء، حالة APK، وخطة المرحلة 5 (OTP داخل التطبيق، إشعارات محلية، حذف الحساب وصفحته العامة، الإبلاغ عن محتوى AI، حساب المراجع التجريبي).

## 2026-12-26 — تحصين أمني، قاعدة بيانات موحّدة، وتنظيم التوثيق

**الأسرار والمدخلات**
- قراءات البيئة في العميل (القياس، Rive، المكتبة، الإشعارات) صارت `import.meta.env.VITE_*` مباشرة بدل كائن البيئة الكامل، فلا تتسرّب أسماء متغيّرات الخادم إلى الحزمة.
- مسارات AI (`langgraph`, `generate-quiz`) و`server/ai.js` لم تعد تعيد أجزاء مفاتيح ولا `X-Key-Hint` ولا تفاصيل المزوّد أو `details`/`userId`/`dbError`؛ `/api/health` يعيد `{ ok: true, app: 'MEDDY BUDDY' }` فقط.
- `/api/analytics` محصّن: حد 60 طلباً/دقيقة لكل بصمة IP، حجم أقصى 8192 بايت، `session_id` بصيغة صارمة، مسارات محلية فقط، وقت الحدث مقصوص ±5 دقائق، ولا كتابة بلا مفاتيح خدمة.
- حُذف احتياط `VITE_JINA_API_KEY` من الخادم (`server/ingest.js` يتطلب `JINA_API_KEY` فقط)، وأُعادت كتابة `.env.example` بفصل واضح بين متغيّرات المتصفح وأسرار الخادم.
- حد كلمة المرور صار 8 أحرف مع رفض الأنماط الشائعة (`src/lib/passwords.js`)، وروابط Markdown تمر عبر `safeUrl.js` (http/https/mailto فقط ورفض `javascript:`/`data:` والمحارف التحكمية)، وتصدير PDF يهرّب الحقول النصية.
- `src/lib/supabase.js` بلا `console`، وService Worker v7 لا يخزّن استجابات التنقل الفاشلة.
- واجهة Web Push (`ReminderPrompt`/`PushToggle`) مخفية افتراضياً ولا تظهر إلا بـ`VITE_PUSH_ENABLED=true` لأن دالة الإرسال غير منفّذة بعد.

**حذف الحساب من الإدارة عبر الخادم**
- دالة جديدة `functions/api/admin-delete-user.js`: تتحقق من توكن المدير، وتمنع حذف الحساب الحالي، وتستخدم `SUPABASE_SERVICE_ROLE_KEY` على الخادم فقط لحذف حساب Auth ثم الصف؛ العميل (`useAdminData.js`) لم يعد يحذف `profiles` مباشرة.

**قاعدة البيانات (SQL)**
- `supabase-core.sql` جديد (يُنفَّذ أولاً): `profiles` مع trigger إنشاء تلقائي من `auth.users` وtrigger يمنع ترقية `role`/تغيير `id` لغير المدير، و`is_admin()`، و`waitlist`، و`subjects`/`professors`/`professor_styles`، و`student_grades`/`weekly_performance`/`wrong_answers`/`user_activity`.
- كل ملفات SQL: RLS مفعّل على كل جدول، سياسات بدور صريح (`to authenticated` / `to anon` لقائمة الانتظار)، `coverage_view` بـ`security_invoker = true`، تثبيت `search_path` لكل الدوال، و`supabase-chat-files.sql` بلا `security definer`.
- إصلاحات عميل مرتبطة بالمخطط: `Questionnaire` يضبط `questionnaire_completed: true`، الإدارة تحوّل السنة الفارغة إلى `null`، وقائمة الانتظار تطبّع البريد/السنة.

**الاختبارات والتحقق**
- اختبارات جديدة: `tests/securityAudit.test.js`، `tests/safeUrl.test.js`، `tests/sqlSecurity.test.js`، وتحديث اختبارات الصلاحيات/الحدود/التحليلات/الدفع/Rive/E2E.
- `npm test` 612/612 · `npm run build` ناجح · `npm run size` 103.8 / 11.4 / 140.3 / 821.9 KB gzip (108 حزمة) · `npm run audit:a11y` 26/26 · `npm run snapshots` 11/11 (0.00%) · `npm run e2e` 5/5.
- فحص `dist` لا يحتوي أسماء مفاتيح سرية ولا `X-Key-Hint` ولا `SUPABASE_SERVICE_ROLE_KEY`.
- ملفات SQL مختبَرة آلياً بفحوص بنيوية فقط، ولم تُنفَّذ بعد على مشروع Supabase حقيقي لغياب المفاتيح.

**التوثيق**
- تحديث `docs/DEPLOY_CLOUDFLARE.md` (ترتيب SQL، الدوال الست، المتغيّرات، الحدود)، وإعادة كتابة `docs/WEB_PUSH_SETUP.md` و`REVIEW.md`، وتحديث حالة `docs/PROFESSIONAL_ROADMAP_2027.md`، وإزالة بقايا Vercel من الأدلة والتعليقات.

## 2026-12-24 — لوحة قمع المنتج في الإدارة

**قمع المنتج من أحداث مجهولة**
- `ef55da8`: تبويب «القمع» في لوحة الإدارة (`AdminFunnel.jsx`) فوق وحدة نقية `funnel.js` تحسب المراحل المتداخلة (زيارة ← تسجيل ← أول جلسة ← أول نجاح) والتحويلات بينها، وأهداف المنتج (TTFQ < 90 ثانية، عودة D1 تقديرية ≥ 40%، استمرار D7 تقديري ≥ 20%)، وإشارات مساندة (تجربة الضيف، قائمة الانتظار، الدخول، محاكاة الامتحان، المراجعة، شراء القلوب الناجح). مؤشرا D1/D7 تقديريان من قيمة السلسلة (`streak ≥ 2` و`≥ 7`) لأن القياس مجهول بلا معرّف دائم، والمنهجية موضحة داخل اللوحة.
- `useFunnelData.js` يجلب صفوف `analytics_events` لفترات 7/30/90 يوماً على صفحات (1000 صف، حتى 5000 صف) مع حالات تحميل وخطأ وإعادة محاولة وفراغ، وزر «تحديث». القراءة محمية بسياسة `analytics_events_admin_select` في `supabase-funnel.sql` (SELECT فقط للمدير الموثّق عبر `profiles.role = 'admin'`) ولا تفتح أي كتابة أو وصول للمجهول.

**الاختبارات والتحقق**
- `tests/funnelDashboard.test.js` جديد (11 اختباراً: الحسابات النقية، الحدود الصارمة للأهداف، الدمج حسب `session_id`، حالات الفراغ، العقود المصدرية، وسياسة RLS)، وتحديث `tests/adminUi.test.js` و`tests/a11y.test.js` و`tests/e2e.test.js`.
- رحلة E2E خامسة `admin-funnel` تغطي فتح التبويب، أرقام القمع المحسوبة، تغيير الفترة وإعادة الجلب، وحالة الفراغ؛ وشاشة axe جديدة `admin-funnel-mobile-light`.
- `npm test` 578/578 · `npm run build` ناجح · `npm run size` 103.7 / 11.4 / 140.3 / 821.5 KB gzip (108 حزمة) · `npm run audit:a11y` 26/26 · `npm run snapshots` 11/11 (0.00%) · `npm run e2e` 5/5.
- `supabase-funnel.sql` لم يُنفَّذ على مشروع Supabase حقيقي بعد (ينتظر توفر المفاتيح وتنفيذ `supabase-analytics.sql` أولاً).

## 2026-12-24 — تجربة الضيف، اقتراحات المتابعة، والإبلاغ عن خطأ في إجابة

**تجربة سؤال للضيف قبل التسجيل**
- `37ca13a`: زر «جرّب سؤالاً الآن» في صفحة الترحيب يحمّل درساً تجريبياً محلياً كسولاً عند الطلب فقط (`GuestTrial.jsx`)، ويكشف الخيارات ثم يصحّح الإجابة الواحدة بخبرة فورية (`aria-disabled`) وشرح، وينتهي بزر «أنشئ حسابك المجاني» الذي ينقل الزائر إلى نموذج إنشاء الحساب. الزر ليس زراً أساسياً ثانياً (بقي CTA أساسي واحد فوق الطية)، وحدث `guest_trial_start` يُتتبع عند البدء. أُضيفت الشاشة `landing-trial-mobile-light` إلى فحص axe (25 شاشة) وحُدّثت لقطة `landing-mobile-light` فقط.

**اقتراحات متابعة سياقية في المدرّب**
- `8483f4a`: `src/features/chat/followUps.js` يبني 3 أسئلة متابعة نقية من مصادر آخر رد (أو 3 عامة إن لم توجد مصادر)، ويعرضها `ChatMessages` في `role="group"` معنون بأزرار حقيقية بعد اكتمال الرد فقط (لا أثناء التحميل ولا عند الخطأ ولا على الترحيب). النقر يرسل النص عبر `sendSuggestion` بلا أي طلب ذكاء إضافي، ورحلة E2E تتحقق من إرسال الطلب الثاني وحفظ رسالة المستخدم في المحادثة نفسها.

**الإبلاغ عن خطأ في إجابة المدرّب**
- `a713aed`: جدول `answer_reports` في `supabase-answer-reports.sql` (مقتطف سؤال/إجابة وملاحظة اختيارية، حالة `open`/`reviewed`/`dismissed`) مع RLS: إدراج صاحب البلاغ فقط مع التحقق من ملكية المحادثة، وقراءة صاحبه، ووصول كامل للمدير. `src/lib/reportModel.js` يقصّ النصوص بحدود آمنة ويبني الصف، و`chatStorage.saveAnswerReport` يكتب بتوكن المستخدم تحت RLS دون service role. زر «الإبلاغ عن خطأ» يظهر على ردود المدرّب غير الترحيبية، ويحوّل إلى «تم إرسال البلاغ» (`aria-disabled`) بعد النجاح، مع حوار متاح (`ReportAnswerDialog.jsx`) يمنع الإغلاق أثناء الإرسال. E2E يحاكي `/rest/v1/answer_reports` ويتحقق من الحقول والملاحظة.

**الاختبارات والتحقق**
- اختبارات جديدة: `tests/guestTrial.test.js` (4)، `tests/followUps.test.js` (3)، `tests/reportAnswer.test.js` (5)، مع تحديث رحلة E2E وفحص axe إلى 25 شاشة/حالة.
- `npm test` 567/567 · `npm run build` ناجح · `npm run size` 103.7 / 11.4 / 140.3 / 817.8 KB gzip (108 حزمة) · `npm run audit:a11y` 25/25 · `npm run snapshots` 11/11 (0.00%) · `npm run e2e` 4/4.
- `supabase-answer-reports.sql` لم يُنفَّذ على مشروع Supabase حقيقي بعد (ينتظر توفر المفاتيح وتنفيذ `supabase-chat-files.sql` أولاً).

## 2026-12-24 — رحلات E2E حرجة وإصلاح سمة required

**رحلات من طرف لطرف في Chrome حقيقي**
- `847a4d5`: `scripts/e2e-journeys.mjs` (`npm run e2e`) يشغّل `dist` محلياً وChrome عبر CDP بلا اعتماديات جديدة، ويحاكي Supabase و`/api/ingest-document` و`/api/langgraph` و`/api/analytics` بردود حتمية (تاريخ 2026-03-01 10:00 UTC، منطقة UTC، حركات مجمّدة)، ويتحقق من 4 رحلات: الضيف (الترحيب ← الانتظار ← الدخول ← تبديل إنشاء الحساب ← العودة)، التحدي اليومي (كل الأسئلة ← الشرح الفوري ← شاشة النتيجة)، فهرسة مكتبة TXT (استخراج في المتصفح ← إرسال بتوكن الجلسة ← ظهور البطاقة ← حذف بتأكيد)، ومحادثة المدرّب (بثّ SSE مع المصادر ← حفظ المحادثة والرسالتين).
- `847a4d5`: الربط بوظيفة `visual` في `.github/workflows/ci.yml` بعد فحص الإتاحة مع تمرير `CHROME_PATH` ورفع `e2e-report.json` عند الفشل، واستثناء التقرير في `.gitignore`.

**إصلاح حقل الإدخال**
- `63295d9`: `src/components/ui/Input.jsx` يمرّر سمة `required` الأصلية إلى `<input>` إضافة إلى `aria-required`، فيعمل التحقق الأصلي للمتصفح في شاشة الدخول وبقية النماذج.

**الاختبارات والتحقق**
- `tests/e2e.test.js` جديد (5 اختبارات) وتحديث `tests/qualityGates.test.js` و`tests/a11y.test.js`.
- `npm test` 555/555 · `npm run build` ناجح · `npm run size` 102.6 / 11.3 / 140.3 / 815.0 KB gzip (108 حزمة) · `npm run audit:a11y` 24/24 · `npm run e2e` 4/4 · `npm run snapshots` 11/11 (0.00%).

## 2026-12-20 — الموجة 12: تقليم الحزمة الأولية وإزالة تكرار نصوص التراخيص

**أداء الإقلاع**
- `486236e`: تحميل `AuthScreen` و`AppLayout` و`Onboarding` كسولاً عبر `lazyWithRetry` داخل `Suspense` بحالات انتظار واضحة، مع بقاء `Landing` ثابتة لـLCP. `App.jsx` يبدأ تنزيل هيكل التطبيق فور معرفة الجلسة بالتوازي مع جلب الملف الشخصي. استُخرجت حالة التهيئة (`shouldShowOnboarding`/`markOnboarded`) إلى `src/lib/onboardingState.js` كي لا يجذب المدخل شاشة التهيئة.
- `486236e`: في `vite.config.js` ضُبط `esbuild.legalComments: 'none'` لإزالة تكرار تعليقات التراخيص (كانت 128 نسخة متطابقة من تعليق Lucide في `vendor-icons` وحدها بنحو 22 KB خام) مع حفظ النصوص الفريدة (13) في `public/third-party-notices.txt`. وأُزيل تجميع `vendor-icons` اليدوي كي يقسّم Rollup الأيقونات مع الشاشات الكسولة فلا تُحمَّل كل الأيقونات مع الصفحة الأولى.
- اختبار جديد `tests/entrySplit.test.js` (3 اختبارات): تأجيل المدخل للهيكل والدخول والتهيئة، وسلامة وحدة حالة التهيئة عند تعذّر التخزين، وضبط Vite ووجود نصوص التراخيص.

**النتيجة:** JS الأولي 120.3 → **99.8 KB gzip** (−20.5 KB، −17%)؛ حزمة المدخل 31.3 → 22.8 KB gzip؛ واختفت حزمة `vendor-icons` (11.9 KB gzip) من التحميل الأولي. CSS الأولي 11.2 KB، أكبر حزمة 123.2 KB (`jspdf`)، وإجمالي JS 663.5 KB gzip (98 حزمة) ضمن حد 750 KB.

**التحقق:** `npm test` 464/464 · `npm run build` ناجح · الميزانية 99.8 / 11.2 / 123.2 / 663.5 KB gzip (98 حزمة) · `npm run audit:a11y` 22/22 · `npm run snapshots` 11/11 (أعلى فرق 0.41% في `landing-mobile-light`) · CI أخضر عند `486236e` (`verify` + `visual` + `lighthouse`).

## 2026-12-20 — الموجة 11: تقسيم الملفات المتوسطة المتبقية

**تقسيمات بلا تغيير سلوكي**
- `2f2428c`: `src/components/MyConversations.jsx` (406 أسطر) صار 157 سطراً. المنطق في `src/features/chat/useMyConversations.js` (التحميل، البحث، التجميع الزمني، التحديد والحذف الجماعي، إعادة التسمية)، والمجموعات وصفوف المحادثات في `ConversationGroup.jsx`، وحوار إعادة التسمية بنموذجه وفخ تركيزه في `RenameConversationDialog.jsx`. تحديث `tests/a11y.test.js` و`tests/errorCopy.test.js` وإضافة `tests/conversationsUi.test.js`.
- `551c403`: `src/components/WeeklyCheckin.jsx` (394 سطراً) صار 92 سطراً. المنطق في `src/features/checkin/useWeeklyCheckin.js` (التحميل، نموذج الأسبوع، الحفظ والحذف، اتجاه الدقة)، والنموذج في `WeeklyCheckinForm.jsx`، وبطاقة كل أسبوع في `WeeklyReportCard.jsx`، والمزاج والنموذج الفارغ في `checkinMeta.js`. تحديث `tests/errorCopy.test.js` وإضافة `tests/checkinUi.test.js`.
- `8190d2e`: `src/features/exam/useExam.js` (399 سطراً) صار 302 أسطر. إعداد المواد والأساتذة وتوليد الدفعات في `useExamSetup.js`، والمؤقت والتسليم التلقائي في `useExamTimer.js`، وطلب التوليد في `examApi.js`، ومساعدات الدفعات والأخطاء والنتيجة في `examRunHelpers.js`. تحديث `tests/examUi.test.js` و`tests/errorCopy.test.js` وإضافة `tests/examSplit.test.js`.
- `16b3a56`: `src/features/learn/StageScreen.jsx` (368 سطراً) صار 81 سطراً. الحالة والحزمة بلا إنترنت والبيانات في `useStageScreen.js`، والرأس والتقدم في `StageHeader.jsx`، والتهيئة في `StagePrimer.jsx`، وحالات التحميل والفراغ والجلسات في `StageSessions.jsx`، والتدريب الحر والتحدي والأنشطة في `StageExtras.jsx`. تحديث `tests/emptyStates.test.js` وإضافة `tests/stageScreenUi.test.js`.

**التحقق:** `npm test` 461/461 · `npm run build` ناجح · الميزانية 120.3 / 11.2 / 125.5 / 649.9 KB gzip (51 حزمة) · `npm run audit:a11y` 22/22 · `npm run snapshots` 11/11 (أعلى فرق 0.36% في `landing-mobile-light`) · CI أخضر عند `16b3a56` (`verify` + `visual` + `lighthouse`).

## 2026-12-20 — الموجة 10: تقسيم الملفات الكبيرة المتبقية (الدفعة الثانية) وقياس الأداء

**تقسيمات بلا تغيير سلوكي**
- `2c4dd3b`: `src/features/learn/SessionPlayer.jsx` (615 سطراً) صار منسّقاً رفيعاً (103 أسطر). المنطق في `useSessionPlayer.js` (الحالة، اختصارات 1–4 وEnter، الإرسال، الإنهاء/الإعادة، الحفظ في البنك)، وشاشة السؤال في `SessionQuestionView.jsx`، وودجة المطابقة في `MatchingBody.jsx`. تحديث `tests/sessionQuestion.test.js` و`tests/shadowing.test.js`.
- `a1e3d64`: `src/components/Dashboard.jsx` (486 سطراً) صار 241 سطراً يحتفظ بجلب البيانات والاشتقاقات وشبكة التخطيط؛ الكتل العرضية في `DashboardHero.jsx` و`DashboardPulse.jsx` و`DashboardSidebar.jsx` و`DashboardDetails.jsx`. تحديث `tests/dashboardFocus.test.js` و`tests/insightsUi.test.js` و`tests/a11y.test.js`.
- `936dcba`: `src/features/learn/progress.js` (547 سطراً) صار واجهة عامة (242 سطراً) تعيد تصدير `progressStore.js` (القيم الافتراضية والترحيل والتخزين) و`progressMistakes.js` (بنك الأخطاء) و`progressQuests.js` (الدوريات والتحديات وتجميد السلسلة)، بلا تغيير في التصديرات أو السلوك.
- `3150c13`: `src/features/admin/CoverageDashboard.jsx` (421 سطراً) و`FilesLibrary.jsx` (420 سطراً) قُسّما إلى `CoverageForm.jsx` و`CoverageSubjectDetails.jsx` و`FilesForm.jsx` و`FilesFilters.jsx` مع `formatSize` المشتركة في `adminFormat.js`. اختبار جديد في `tests/adminUi.test.js` وتحديث `tests/a11y.test.js`.
- `a6275b7`: `src/features/learn/LearnPath.jsx` (432 سطراً) صار 272 سطراً؛ نوايا الدخول الأربع (المراجعة/المتابعة/أول جلسة/الاستئناف) و`startReview` في `useLearnPathIntents.js`، وشريط السلسلة والقلوب والمراجعة والأخطاء في `LearnPathStatusActions.jsx`. تحديث `tests/learningPath.test.js`.

**قياس الأداء**
- بعد التقسيمات: Lighthouse محلياً أداء 100 (LCP 1.2s · FCP 1.2s · TBT 70ms · CLS 0.004) ووصولية 100 وأفضل الممارسات 100 وSEO 100؛ التحذير الوحيد `unused-javascript` (164 KiB تقديرية في حزم entry وReact وFramer) ولم يُضف تغيير أداء لأن لا تحسيناً آمناً قابلاً للقياس ظهر.

**التحقق:** `npm test` 441/441 · `npm run build` ناجح · الميزانية 120.3 / 11.2 / 125.5 / 648.9 KB gzip (51 حزمة) · `npm run audit:a11y` 22/22 · `npm run snapshots` 11/11 (أعلى فرق 0.40% في `landing-mobile-light`) · CI أخضر عند `a6275b7` (`verify` + `visual` + `lighthouse`).

## 2026-12-19 — الموجة 9: إصلاحات أخطاء تكرار أسماء حقيقية كشفها فحص شامل

**أخطاء runtime بسبب تسمية محلية تحجب import**
- `d0e2ac3`: `src/features/learn/SessionPlayer.jsx` — الـ state `feedback` ('correct'|'wrong') حجب الـ import `feedback` (طبقة الملمس: haptic + sound)، فيتعطل `feedback.success()`/`feedback.error()` في كل إجابة. صار الـ import مسمى `tactileFeedback` (`tactileFeedback.success()`/`tactileFeedback.error()`) مع بقاء state باسم `feedback`.
- `d0e2ac3`: `src/features/learn/LearnPath.jsx` — المتغير المحلي `track` حجب import `track` (analytics)، فيتعطل `track('hearts_blocked', ...)`. أعيد تعيين المتغير المحلي `selectedTrack` مع بقاء استدعاءات analytics كما هي.

**اختبارات**
- `tests/shadowing.test.js` جديد + مساعد `tests/helpers/shadowingScan.js` يفحص كل ملف في `src` لا يوجد تكرار أسماء (state/const/function shadow import).
- تحديث `tests/learningPath.test.js` لمراعاة اسم المتغير الجديد.

**التحقق:** `npm test` 439/439 · `npm run build` ناجح · الميزانية ثابتة (121.0 / 11.2 / 125.5 / 647.8 KB gzip) · `npm run audit:a11y` 22/22 · `npm run snapshots` 11/11.

## 2026-12-19 — الموجة 8: فحص وصولية تفاعلي بـ axe-core + تحسين LCP لصفحة الترحيب

**فحص وصولية تفاعلي (WCAG 2.2 A/AA)**
- `94cc968`: `scripts/a11y-audit.mjs` جديد يشغّل `dist` محلياً وChrome بلا واجهة عبر CDP، ويعترض طلبات Supabase وتوليد الأسئلة ببيانات وهمية ثابتة (تاريخ 2026-03-01 10:00 UTC)، وينتظر انتهاء حركات Framer Motion عبر `document.getAnimations()` ثم يحقن `axe-core` ويقيس **22 شاشة/حالة** فاتحة وداكنة: الترحيب والدخول والرئيسية (جوال/سطح مكتب) وتعلّم وتدرّب والسؤال والتغذية الراجعة (فاتح/داكن) وحسابي والإعدادات والامتحان (الإعداد/الحل، فاتح/داكن) والمدرّب. يفشل الأمر عند أي مخالفة WCAG ويكتب `a11y-report.json` (مستثنى من Git).
- `axe-core@4.14.1` أُضيف كاعتماد تطوير صريح، و`npm run audit:a11y` صار جزءاً من وظيفة `visual` في CI مع رفع التقرير عند الفشل.

**إصلاحات التباين المكتشفة**
- `3d7af6c`: شريط «قيد التنفيذ — لا تغادر الصفحة» (`AppLayout.jsx`) كان يستخدم `#D97706` على خلفية كهرمانية شفافة (تباين 2.74:1)؛ صار يستخدم `bg-warn/10 border-warn/20 text-warn` فيعمل في الوضعين. شارات دفعات الامتحان الجاهزة (`ExamRunning.jsx`) كانت `text-emerald-600` على `emerald-50/50` (3.54:1)؛ صارت `bg-surface-card text-success border-success/25`. النتيجة: 22/22 شاشة بلا أي مخالفة WCAG A/AA.

**أداء صفحة الترحيب (LCP)**
- `60e95e3`: أُزيلت شفافية `opacity: 0 → 1` من حركة بطل صفحة الترحيب وشريط الثقة فوق الطية، فبقي `h1` مرئياً منذ أول رسم (انزلاق لطيف فقط) بدل تأجيل LCP وخلق نتائج تباين زائفة أثناء الحركة. الميزانية لم تتغير: 121.0 / 11.2 / 125.5 / 647.8 KB gzip (51 حزمة). Lighthouse محلياً: أداء 0.84 (LCP 4.2s بسبب تنفيذ React تحت محاكاة الجوال؛ تحذيري) · وصولية 100 · أفضل الممارسات 100 · SEO 100.

**الاختبارات والتحقق**
- اختبارات مصدرية جديدة في `tests/a11y.test.js` (رموز تباين الشريط والشارات) و`tests/perf.test.js` (بطل الترحيب بلا `opacity: 0`) وتحديث `tests/qualityGates.test.js` (سكربت الفحص ومعاييره وربطه بـ CI).
- `npm test`: 436/436 · `npm run audit:a11y`: 22/22 · `npm run build`: ناجح · `npm run snapshots`: 11/11 (أعلى فرق 0.39% في `landing-mobile-light`).

## 2026-12-19 — الموجة 7: تقسيم `Exam.jsx` + إصلاح تسليم المحاكاة والمؤقت

**تقسيم شاشة الامتحان إلى hook ووحدات مراحل**
- `561acdb`: `src/components/Exam.jsx` (878 سطراً) صار منسّقاً رفيعاً (52 سطراً). المنطق في `src/features/exam/useExam.js`، والمساعدات النقية في `examUtils.js` (`EXAM_PRESETS`، `buildBatchPlan`، `formatExamDate`، `buildSubjectReport`، `scoreExam`، `buildRetryQuestions`)، والمراحل في `ExamSetup` و`ExamReadiness` و`ExamHistory` و`ExamRunning` و`ExamPaused` و`ExamLoading`. أُزيلت حالات ودوال ميتة (`isCustomSubject`/`customSubject` و`goTo` و`loadingBatch`).
- وصولية: `progressbar` للأسئلة مع `aria-valuenow`، و`aria-pressed` للخيارات والتحديد وأزرار الحجم والدكتور داخل `role="group"` معنونة، و`role="alert"` لتحذير الدفعات الناقصة.

**إصلاحات محاكاة الامتحان**
- `760958d`: زر «إنهاء الامتحان» في آخر سؤال يستدعي `handleSubmit` فعلياً بعد أن كان يستدعي `next` فلا يحدث شيء (كان التسليم ممكناً فقط بانتهاء المؤقت). تظهر شاشة «تحضير الامتحان...» أثناء مرحلة التوليد بدل شاشة فارغة. المؤقت صار مؤثراً منفصلاً يستدعي أحدث نسخة من التسليم عبر ref، فتُحتسب كل الإجابات عند انتهاء الوقت بدل إجابات الدفعة الأولى، وبلا استدعاء للتسليم داخل مُحدِّث الحالة.

**الاختبارات والتحقق**
- `tests/examUi.test.js` جديد (5 اختبارات: المنسّق، والـhook، والمساعدات النقية، وإعلانات الوصولية، وتسليم آخر سؤال والمؤقت) مع تحديث `tests/examCenter.test.js` و`tests/a11y.test.js` و`tests/loadingStates.test.js` و`tests/friendlyError.test.js` و`tests/errorCopy.test.js` و`tests/funnel.test.js`.
- `npm test`: 433/433 · `npm run build`: ناجح · `npm run size`: 121.0 / 11.2 / 125.5 / 647.8 KB gzip (51 حزمة) · `npm run snapshots`: 11/11.

## 2026-12-19 — الموجة 6: تقسيم الملفات الأربعة الكبيرة (`AdminDashboard` · `ChallengeHub` · `ChatCoach` · `App`)

**تقسيم بلا تغيير سلوكي مع تحسينات وصولية صغيرة**
- `ad0e1ee`: `src/components/AdminDashboard.jsx` (918 سطراً) صار منسّقاً رفيعاً (231 سطراً). الجلب والعمليات في `src/features/admin/useAdminData.js`، والتبويبات في `AdminOverview`/`AdminStudents`/`AdminSubjects`/`AdminFiles`/`AdminProfessors`/`AdminReview`، والنوافذ في `AdminModals.jsx`. التبويبات صارت `tablist`/`tab`/`tabpanel` بأسهم وHome/End وroving tabIndex و`aria-controls`. أُضيف خطأ تحميل `role="alert"` مع «إعادة المحاولة» و`aria-live` للتحديث، وكل العمليات تُرجع نجاحاً صريحاً وتغلق النافذة عند النجاح فقط مع منع الإرسال المزدوج.
- `59df6f6`: `src/features/challenge/ChallengeHub.jsx` (524 سطراً) صار 107 أسطر. المنطق في `useChallengeHub.js` (الجلسات، المراجعة الذكية SRS، إعادة محاولة الأخطاء، النشاطات، طلب المدرّب)، واللوحات في `ReviewTodayPanel` و`WeakSubjectsPanel` و`DailyChallengePanel` و`SubjectChallenges` و`PracticePanel`.
- `db8296c`: `src/components/ChatCoach.jsx` (520 سطراً) صار 84 سطراً. المنطق في `src/features/chat/useChatCoach.js`، والواجهة في `ChatSidebar` و`ChatHeader` و`ChatMessages` و`ChatComposer`. صفوف المحادثات أزرار حقيقية مع `focus-visible` و`aria-current`، والدرج الجوال يحتفظ بحوار `useDialogA11y`.
- `4653e6a`: `src/App.jsx` (800 سطر) صار 303 أسطر. المصادقة في `src/features/app/useAppAuth.js`، وشاشة الدخول في `AuthScreen.jsx`، والهيكل في `AppLayout.jsx`، وهيكل الانتظار في `ScreenFallback.jsx`. `FloatingCoachPro` بقي كسولاً داخل `AppLayout`، و`addToast` يمرّ عبر ناقل الإشعارات الموحّد بدل حالة محلية بلا عارض.
- `ab522ce`: إزالة حالة `waitlistName` الميتة من `App.jsx` (كانت تُضبط عند نجاح قائمة الانتظار ولا تُقرأ).

**الاختبارات والتحقق**
- اختبارات جديدة: `tests/adminUi.test.js` (6)، `tests/challengeUi.test.js` (4)، `tests/chatUi.test.js` (5)، `tests/appShell.test.js` (5)، مع تحديث اختبارات `a11y`/`errorCopy`/`loadingStates`/`friendlyError`/`motionPref`/`wave3Ui`/`insightsUi`/`emptyStates`/`funnel`/`authLazy`/`desktopRail`.
- `npm test`: 428/428 · `npm run build`: ناجح · `npm run size`: 121.0 / 11.2 / 125.5 / 646.9 KB gzip (51 حزمة) · `npm run snapshots`: 11/11 · CI أخضر عند `4653e6a` (`verify` + `visual` + `lighthouse`).

## 2026-12-19 — الموجة 5: تلميع «حسابي» وتقسيم `Profile.jsx`

**حسابي — مركز حساب بثلاثة أقسام**
- `272cbb6`: `src/components/Profile.jsx` (755 سطراً) صار منسّقاً رفيعاً: `PageHeader` + بطاقة هوية ثابتة في الأعلى + `SegmentedTabs` بثلاثة تبويبات («السجل الأكاديمي» / «الإعدادات» / «بياناتي») مع `aria-label` لمجموعة التبويبات و`aria-controls`/`role="tabpanel"`/`aria-labelledby` حقيقية. بدلاً من إخفاء كل الإعدادات والبيانات خلف `Disclosure` واحدة طويلة، كل قسم الآن بطاقات قصيرة مستقلة قابلة للوصول مباشرة.
- `src/features/profile/ProfileIdentity.jsx`: بطاقة الهوية والصورة الرمزية وتعديل البيانات عبر `<form>` حقيقي (Enter يُرسل)، تحقق من الاسم، نجاح عبر toast، وخطأ محلي `role="alert"`.
- `src/features/profile/AcademicRecords.jsx`: جلب العلامات وحالته المحلية (`role="status"` + هياكل تحميل)، خطأ تحميل مع زر «إعادة المحاولة»، حالة فارغة، نموذج إضافة بتحقق 0–100 وحماية من `NaN` في السنة، وقائمة حذف بتأكيد. لم يعد الحفظ/الإضافة يستبدل الصفحة كلها بهيكل تحميل.
- `src/features/profile/ProfileSettings.jsx`: بطاقات مستقلة للصوت والحركة، الخصوصية والإشعارات (`PushToggle`)، الأمان (نموذج كلمة المرور داخل `<form id="profile-password-form">` مع `aria-expanded`/`aria-controls`، `aria-pressed` لزر الإظهار، وتلميح الحد الأدنى 6 أحرف)، والتطبيق (تثبيت/مثبّت/iOS).
- `src/features/profile/ProfileData.jsx`: المزامنة (عدّاد الطابور عبر أحداث المتصفح + إرسال الآن)، حزم المحتوى دون اتصال، تنزيل/استعادة النسخة الاحتياطية JSON، وإعادة ضبط التقدّم المحلي بتأكيد.
- `src/components/ui/SegmentedTabs.jsx`: دعم اختياري لـ`ariaLabel` و`it.panelId` → `aria-controls` دون كسر استخدام `LearnPath` الحالي (لا يُصدر `aria-controls` إن لم يُمرَّر `panelId`).

**الاختبارات واللقطات**
- `tests/profileUi.test.js` جديد (5 اختبارات) يثبّت التبويبات و`tabpanel`، نموذج الهوية، التحقق من العلامات، صلاحيات كلمة المرور، وأدوات البيانات. تحديث `tests/errorCopy.test.js` و`tests/a11y.test.js` لتغطية الملفات المفصولة، وتحديث `tests/qualityGates.test.js` إلى 11 لقطة.
- `scripts/visual-snapshots.mjs`: 3 لقطات جديدة (`profile-mobile-light`، `profile-settings-mobile-light`، `profile-desktop-light`).
- **التحقق:** 408/408 اختباراً · بناء أخضر · الميزانية 121.0 / 11.2 / 125.5 / 644.4 KB gzip (51 حزمة) · 11/11 لقطة مرجعية · Lighthouse محلياً بلا أخطاء إلزامية.

## 2026-12-19 — الموجة 4: تخطيط سطح المكتب + التهيئة الأولى الموسّعة

**سطح المكتب — شريط جانبي دائم وشبكة رئيسية**
- `e6a8a58`: `Navigation.jsx` أعيد بناؤه كشريط `aside#desktop-rail` دائم بدل الرأس العلوي والدرج المخفي: عرض 76px مضغوط / 248px موسّع، `data-rail`، `aria-controls`/`aria-expanded` على زر الطيّ، أسماء الروابط تبقى مقروءة لقارئ الشاشة عند الطيّ (`sr-only` + `title`)، مجموعتا «الرئيسية» و«الدراسة» مع `aria-current="page"`، وأدوات سفلية للثيم وتسجيل الخروج. `App.jsx`: يُخفى الرأس القديم ويُحسب الشريط تلقائياً (`76px` تحت 1280px، موسّع من 1280px مع إمكانية الطيّ)، ويُحجز `paddingRight` ديناميكياً للمحتوى. `Dashboard.jsx`: شبكة `lg:grid-cols-[minmax(0,1fr)_320px]` — العمود الرئيسي للبطل ونبض اليوم والإنجازات والنشاط، وجانب لاصق (`lg:sticky lg:top-6`) يضم عدّاد الامتحان وخطة الأسبوع وشريط الأرقام وروابط رؤى التعلّم/محاكاة الامتحان/بنك الأخطاء. تحديث `tests/a11y.test.js` و`tests/dashboardFocus.test.js` وإضافة `tests/desktopRail.test.js` وتحديث خط أساس `dashboard-desktop-light`.

**التهيئة الأولى الموسّعة وتفضيلات موحّدة**
- `c1a6ae3`: `src/lib/setupPrefs.js` مصدر واحد لتفضيلات الجهاز (`meddy_exam_date`، `meddy_daily_minutes_v1`، `meddy_reminder_hour_v1`) مع دوال نقية للتحقق من التاريخ وحساب الأيام وتحويل الدقائق إلى XP (10/15/25/40 ↔ 20/30/50/100) وصياغة الساعة العربية. `Onboarding.jsx` صار خمس خطوات: تعريفان + موعد امتحان اختياري + دقائق يومية + وقت تذكير (18–22) ثم «ابدأ أول جلسة» يضبط `setDailyGoal` ويحفظ التفضيلات، دون طلب إذن إشعارات. `ExamCountdown.jsx` يعيد استخدام `setupPrefs`. `resetLocal` يمسح دقائق المذاكرة مع هدف XP ويعيده للافتراضي، ويُبقي موعد الامتحان وساعة التذكير كتفضيلات شخصية. اختبارات `setupPrefs` و`onboardingSetup` وتحديث `resetLocal`.

**التذكير بعد أول إنجاز**
- `35624a9`: `lib/push.js` أضاف `PUSH_ASK_KEY` و`hasAskedPush`/`markPushAsked` و`isIOSNotInstalled`، و`enableDailyPush` يقرأ الساعة المحفوظة افتراضياً. `PushToggle.jsx` يعرض وقت التذكير ويسمح بتغييره (وتحديث الاشتراك عند التفعيل). `ReminderPrompt.jsx` جديد: يظهر مرة واحدة فقط بعد أول نجاح (نتيجة جلسة ناجحة أو محاكاة ≥60%) وعند توفر الإشعارات ومفتاح VAPID وإذن `default` وخارج iOS غير المثبّت، مع زرّي «فعّل التذكير» و«ليس الآن» وتسجيل النتيجة. رُبط `userId` في `SessionPlayer`/`SessionResult` و`Exam`/`ExamResults`. اختبارات `reminderPrompt`.

**الاختبارات:** 403/403 + البناء أخضر + الميزانية ضمن الحدود (121.0 / 11.2 / 125.5 / 642.9 KB · 50 حزمة) + 8/8 لقطات مطابقة (مع تحديث لقطة سطح المكتب) + Lighthouse محلياً بلا أخطاء إلزامية (تحذير `unused-javascript` وتحذير أداء فقط).

## 2026-12-18 — الموجة 3: التحفيز الهادئ + تلميع الهوية + تقسيم الملفات

**تنظيف الاعتماديات الميتة**
- `4f175f9`: حذف `gsap` (بلا أي استخدام في الشيفرة) و`lenis` (غلاف `ReactLenis` حول التطبيق + `data-lenis-prevent` في ثلاثة مواضع + قاعدة `vendor-lenis` في `vite.config.js`). الحزمة الأولية هبطت من 125.6 إلى 119.3 KB gzip (‏-6.3 KB).

**تحفيز هادئ وبطاقة مشاركة**
- `dae1b71`: `src/lib/achievements.js` — معالم السلسلة من مصدر واحد، `buildShareText` (نص عربي + توقيع MEDDY BUDDY + رابط الموقع بلا بيانات شخصية)، `copyText`، و`shareText` (Web Share ثم النسخ كبديل). `src/components/ui/ShareCard.jsx` — بطاقة إنجاز بتدرّج الهوية داخل حوار `useDialogA11y` (`role="dialog"` و`aria-modal` و`aria-labelledby` وإغلاق بـ Escape/اللمس خارجها)، مشاركة/نسخ/حفظ PNG مع تحميل `html2canvas` عند الطلب فقط. أزرار «شارك إنجازك» في نتيجة الجلسة، «شارك نتيجتك» في نتيجة المحاكاة، و«شارك إنجاز السلسلة» عند بلوغ معلَم داخل بطاقة السلسلة. الاحتفال (confetti + صوت/اهتزاز) صار في أول اجتياز أو مراجعة اليوم فقط بدل كل إعادة. اختبارات `achievements` و`wave3Ui`.

**تقسيم الملفات الكبيرة**
- `2091740`: شاشة نتيجة الجلسة إلى `src/features/learn/SessionResult.jsx` مع نقل `answerLabel`/`correctLabel` إلى `sessionCopy.js`، وشاشة نتيجة الامتحان إلى `src/components/ExamResults.jsx` مع `src/lib/formatClock.js`. `SessionPlayer.jsx` من 36 إلى 27.5 KB و`Exam.jsx` من 41 إلى 35.5 KB بلا تغيير سلوك أو لقطات.

**استقرار بوابات الجودة**
- `f44f999`: سكربت اللقطات ينتظر رد خادم `dist` قبل إقلاع Chrome، ويعيد محاولة `Page.navigate` عند `net::ERR_ABORTED`/أخطاء الشبكة العابرة (حتى 3 محاولات بعنوان جديد) بعد فشل وظيفة `visual` في CI من أول تنقّل. تشغيل CI أخضر (`verify` + `visual` + `lighthouse`) عند `f44f999`.

**الاختبارات:** 393/393 + البناء أخضر + الميزانية ضمن الحدود (119.4 / 11.0 / 125.5 / 639.2 KB · 48 حزمة) + 8/8 لقطات + Lighthouse محلياً بلا أخطاء.

## 2026-12-17 — الموجة 2: مركز الامتحان + رؤى التعلّم + المراجعة الذكية

**طبقة البيانات المحلية**
- `1a0b158`: `insights.js` دوال نقية من التخزين المحلي: خريطة نشاط 12 أسبوعاً، اتجاه أسبوعي (دقة + XP)، طابور المراجعة (مستحق/متأخر/توقّع 7 أيام/نضج)، أداء المواد مع الاتجاه، وجاهزية الامتحان بأوزان تُعاد معايرتها عند غياب مكوّن (دقة 30 يوماً 55% + آخر 3 محاكاة 30% + صحة المراجعة 15%). `examHistory.js` سجل محلي لآخر 20 محاكاة يُمسح مع «ابدأ من جديد» (`resetLocal`).

**رؤى التعلّم + المراجعة الذكية**
- `5ea7df1`: تبويب `#/insights` محمّل كسولاً (قائمة الدراسة على سطح المكتب + روابط سريعة في «خطتك وتقدّمك» بالرئيسية لرؤى التعلّم ومركز الامتحان وبنك الأخطاء) يعرض خريطة النشاط (12 أسبوعاً، `role="img"` موصوف)، اتجاه آخر 8 أسابيع، توقّع المراجعة 7 أيام مع النضج (جديدة/قيد التعلّم/راسخة)، والمواد الأضعف. بطاقة «مراجعة اليوم» في «تدرّب» تشرح لماذا هذه الأسئلة وتُظهر المستحق والمتأخر والنضج وأعمدة 7 أيام.

**مركز الامتحان**
- `1346f7d`: بطاقة «جاهزيتك للامتحان» قبل البدء مع الأسباب والمكوّنات، حفظ كل محاكاة محلياً، «سجل المحاكاة» (عدد/متوسط/أفضل/زمن آخر محاكاة) مع «تقرير المواد والزمن»، ومراجعة الأخطاء بعد الامتحان بالإجابة الصحيحة والشرح وزر «أعد المحاولة على الأخطاء» بمؤقت جديد.

**الاختبارات:** 376/376 + البناء أخضر + الميزانية ضمن الحدود (125.6 / 11.0 / 125.5 / 642.4 KB · 48 حزمة) + 8/8 لقطات + Lighthouse محلي أخضر.

## 2026-12-17 — الموجة 1: تجربة التعلّم والسؤال والرئيسية + بوابات جودة

**الرئيسية — خطوة تالية واحدة**
- `1c35b91`: بطل الصفحة صار «الخطوة التالية» بزر أساسي واحد، يليه شريط «نبض اليوم» بثلاث خلايا (هدف XP بحلقة تقدّم وتعديل مباشر، واجب المراجعة، التحدي اليومي)، ثم أقسام تفصيلية مطويّة: «خطتك وتقدّمك» (عدّاد الامتحان + الخطة الأسبوعية + الأرقام)، «الإنجازات والمكافآت»، «نشاطك وتفاصيلك». حُذف `DailyPlan.jsx` غير المستخدم.

**تعلّم — المسار مباشرة**
- `30dbb07`: تبويب «تعلّم» يهبط مباشرة على مسار الوحدة النشطة عبر `activeUnitFor()` وشريط شرائح `UnitSwitcher` مضغوط (بدل المستوى L0 ومربّع `UnitCarousel` الذي حُذف)، ويُخفى الشريط عند وجود وحدة واحدة. `onBack` صار اختيارياً في `UnitPath`.

**شاشة السؤال**
- `014da38`: شارات حروف عربية للخيارات (أ/ب/ج/د) مع `aria-keyshortcuts` ومفاتيح 1–4/Enter، شريط تقدّم مقسّم، زر «لا أعرف — اعرض الإجابة» يُحتسب خطأً بلا خسارة قلب، ولوحة شرح تظهر دائماً للصحيح والخطأ مع سطر الإجابة الصحيحة، وسطر هدف واحد للجلسة، و`h1` لقارئ الشاشة أثناء الاختبار وللنتيجة. منطق النصوص في `sessionCopy.js`.

**الإصلاحات**
- `e3e1c59`: إصلاح وحدة الظل المرتفع (`boxShadow` كانت بلا `px` في `index.css` و`tailwind.config.js`) + اختبار رموز التصميم.

**بوابات الجودة**
- `9f4e4ac`: لقطات مرجعية بصرية (`npm run snapshots` / `snapshots:update`) بـ Chrome بلا رأس + CDP: بيانات Supabase وهمية ثابتة، تاريخ ثابت 2026-03-01 10:00 UTC، تعطيل الحركات، 8 لقطات (هبوط/رئيسية فاتح/داكن/مكتب/تعلّم/تدرّب/سؤال/بعد «لا أعرف») ومقارنة `pixelmatch` بتسامح 1% محلياً و2% في CI. خادم ثابت لـ `dist` (`serve-dist.mjs`).
- `lighthouserc.json` + `npm run audit:lighthouse` بحدود إلزامية: إتاحة ≥ 95، أفضل الممارسات ≥ 90، SEO ≥ 90، وهدف أداء ≥ 80 (تحذيري في CI لأن العدّاءات المشتركة متغيّرة؛ البوابة الصلبة للأداء هي ميزانية الحزمة). النتيجة المحلية: 90 / 100 / 100 / 100.
- امتداد CI: وظيفة `visual` على `windows-latest` مع Chrome مثبّت، ووظيفة `lighthouse` على `ubuntu-latest` (ترفع تقاريرها من `lhci-reports/`).
- `2f4d7b3`: تثبيت بوابات CI بعد أول تشغيل — الوظائف الثلاث تبني ببيانات Supabase وهمية كي تعمل الجلسة التجريبية في اللقطات، وسكربت اللقطات ينتظر جاهزية الصفحة بشرط (`waitFor`) بدل مدد ثابتة. تشغيل أخضر: `verify` + `visual` + `lighthouse`.
- اختبارات جديدة: `designTokens`، `learningPath`، `sessionQuestion`، `dashboardFocus`، `qualityGates`.

**الاختبارات:** 355/355 + البناء أخضر + الميزانية ضمن الحدود (125.3 / 10.8 / 125.5 / 632.6 KB · 44 حزمة) + 8/8 لقطات مطابقة + CI أخضر (verify + visual + lighthouse).

## 2026-12-16 — h1 لكل مراحل الامتحان

- تدقيق axe على عرض 320px كشف أن مراحل الامتحان (التحضير، التشغيل، الإيقاف المؤقت، النتيجة)
  كانت بلا `h1` (عناوينها `h2` فقط). صارت عناوين المراحل `h1`، وأُضيف عنوان `h1` مخفي
  لقارئ الشاشة أثناء الامتحان («محاكاة الامتحان») يبقى السؤال `h2` تحته.
- اختبار مصدري يثبّت وجود `h1` في المراحل الأربع.

**الاختبارات:** 338/338 + ميزانية الأداء ضمن الحدود.

## 2026-12-16 — فتح الإعدادات لم يعد يُسقط «حسابي»

- `Profile` كان يمرّر `icon={Download}` (مكوّن أيقونة خام) إلى `Button`، و`MotionButton`
  يرسم `icon` كطفل مباشر. النتيجة خطأ React #31 وإسقاط شاشة «حسابي» كاملة عند فتح
  «الإعدادات» في متصفح يدعم التثبيت. صار يُمرَّر عنصر جاهز، وصار `MotionButton` يحوّل
  أي مكوّن أيقونة إلى عنصر تلقائياً كحماية إضافية.
- اختبار جديد يمنع تمرير مكوّن خام في `icon=` على أي زر.

**الاختبارات:** 337/337 + ميزانية الأداء ضمن الحدود.

## 2026-12-16 — ترتيب العناوين بعد تدقيق axe

**العناوين**
- تدقيق axe-core آلي على شاشات الزائر والطالب كشف مخالفتين: شاشة المدرّب بلا `h1`،
  وقفز من `h1` إلى `h3` في مجموعات المحادثات. صار اسم المدرّب `h1`، ومجموعات
  اليوم/الأمس `h2`.
- الحالة الفارغة وحالة الخطأ كانتا تبدأان بـ`h3` دائماً تحت عنوان الصفحة `h1`؛ صار
  لكلٍّ منهما `level` افتراضيه 2 (ويمكن تمرير 3 داخل قسم `h2`).
- عناوين أقسام الرئيسية والإنجازات والإدارة صارت `h2`، وعناوين ردود المدرّب في
  `MarkdownLite` صارت `h2` دائماً كي لا يقفز الترتيب مهما كان عمق `#` في الرد.
- فحص مصدري يمنع عودة `h3` تحت `h1` في هذه الشاشات.

**الاختبارات:** 335/335 + ميزانية الأداء ضمن الحدود.

## 2026-12-16 — خطأ الامتحان وتبويبات لوحة المفاتيح

**الامتحان**
- بعد أي إخفاق في توليد الأسئلة كان `Exam` يمرّر كائن الخطأ نفسه إلى `SubjectSelect`
  الذي يتوقع نصاً، فينهار عرض القائمة. وفي مسار آخر كان يمرّر نصاً إلى `ErrorState`
  الذي يقرأ `.message` و`.title`، فيظهر خطأ عام بلا سبب. صار لخطأ القائمة `setupError`
  (كائن) ولخطأ حقل المادة `subjectError` (نص) وحالة `error` للتوليد فقط.
- `handleStart` يتحقق من المادة محلياً قبل إرسال أي طلب، فيظهر «اختر مادة أو اكتب اسمها أولاً»
  تحت الحقل مباشرة.
- أخطاء Supabase المعادة في `{ error }` عند تحميل المواد والأساتذة لم تكن تُفحص؛ صارت
  تُردّ كاستثناء. وفشل تحميل القوائم لم يعد يعرض زر إعادة محاولة يشغّل الامتحان.
- الدردشة: أُسقطت عبارة «فشل تحميل المحادثة» القديمة من مسار الخطأ.
- `pdfExport.js` كان يصدّر ثلاثة بناة PDF لا يستوردها أي ملف (`exportConversationPDF`،
  `exportQuizPDF` التي كانت تسمّي الامتحان «اختبار»، `exportExamPDF`). حُذفت وبقي
  `exportWrongAnswersPDF` المستخدم فعلاً؛ إجمالي JS انخفض 1.1 KB gzip.

**لوحة المفاتيح**
- `SegmentedTabs` كان يحمل `role="tablist"`/`role="tab"` بلا سلوك لوحة مفاتيح: لا أسهم،
  ولا `tabIndex` متحرّك، ولا حلقة تركيز. صار التبويب النشط وحده داخل ترتيب Tab، والأسهم
  تتنقل معكوسةً في RTL، وHome/End يقفزان للطرفين، والتركيز ينتقل مع الاختيار.

**أسماء الحقول**
- حقول كانت تعتمد على placeholder وحده: مربّع كتابة الدردشة، بحث المحادثات ومربّع
  تحديدها، وحقل «مادة مخصصة» في قائمة المواد. صار لكلٍّ `aria-label`.
- نموذج قائمة الانتظار: الملصقات لم تكن مرتبطة بالحقول؛ أُضيف `htmlFor`/`id` للخمسة.
- الاستبيان: `Field` يمرّر اسمه إلى عنصر التحكم (`aria-label` للنص، و`role="radiogroup"`
  و`role="group"` لمجموعات الاختيار)، والخطأ صار `role="alert"`.
- نماذج الإدارة: كل الحقول بلا ملصق مرتبط صار لها اسم برمجي أو `htmlFor`/`id`.

**الاختبارات:** 333/333 + ميزانية الأداء ضمن الحدود.

## 2026-12-15 — تقليل الحركة يغطّي كل شيء

**الحركة**
- كان مفتاح «تقليل الحركة» في الإعدادات يغيّر CSS و`MotionConfig` فقط. ثلاثة مواضع كانت
  تمرّر بـ`smooth` صراحةً فتتجاوز CSS: الانتقال بين التبويبات، تمرير نافذة الدردشة،
  وتنقّل شرائح SwipeDeck. صار الجميع يستخدم `scrollBehavior()` التي تقرأ اختيار
  الطالب وإعداد النظام معاً.
- `Disclosure` كان يعتمد على `useReducedMotion` من framer-motion، وهو يقرأ إعداد النظام
  فقط ويتجاهل المفتاح الداخلي. صار يستخدم `useMotionReduced` الجديد (خطّاف واحد
  يستمع لحدث التفضيل ولتغيّر النظام).
- `main.jsx` لم يبقَ فيه نسخة ثانية من حالة التفضيل: `MotionConfig reducedMotion` يأخذ
  قيمته من الخطّاف نفسه.
- حُذف تكرار قاعدة `prefers-reduced-motion` في `index.css` (كانت مكتوبة مرتين).

**الاختبارات:** 328/328 + ميزانية الأداء ضمن الحدود.

## 2026-12-14 — نشر مستقر وميزانية أداء

**النشر**
- الانتقال إلى **Cloudflare Pages** بعد أن فشلت كل نشرات Vercel منذ `1edb5de` دون سجل متاح.
- دوال الحافة في `functions/api/*` (`chat`، `langgraph`، `generate-quiz`، `analytics`، `health`)
  مع منطق مشترك في `server/ai.js`، وشبكة `/api/health` للتحقق بعد كل نشر.
- `_routes.json` يحصر الدوال في `/api/*`، و`_headers` يستبدل سياسة الكاش، و`wrangler.toml` يعلن المشروع.
- النشر من GitHub Actions (`deploy-pages.yml`) بسجل مرئي، ويتخطى نفسه قبل إضافة الأسرار.
- حُذف مجلد `api/` القديم (14 ملفاً) و**42 حزمة** غير مستخدمة (langchain، neo4j، groq، gemini، js-tiktoken).
- `check-server-imports.mjs` يفحص الاستيراد الثابت والديناميكي في `functions/` و`server/`.

**الأداء**
- **ميزانية أداء يفشل البناء عند تجاوزها**: JS أولي ≤ 140 KB gzip، CSS أولي ≤ 20 KB،
  أكبر حزمة ≤ 150 KB، إجمالي JS ≤ 750 KB. الحالة: 123 KB / 11 KB / 126 KB / 629 KB.
- منع `jspdf` و`html2canvas` وRive وSupabase من العودة إلى التحميل الأول.

**الصلابة**
- مراقبة أخطاء إنتاجية بلا خدمة خارجية: أخطاء النافذة والوعود المرفوضة وحدود React،
  مع تنظيف الروابط والبريد والمسارات والمعرّفات، وتجميع التكرار، وإرسال فوري للخطأ القاتل.

**المساعد الذكي**
- حدود طلبات قبل أي اتصال بالمزوّد: المحادثة 40/10 دقائق، المدرب 20/10 دقائق،
  توليد التمارين 8/15 دقيقة؛ تخزين KV إن وُجد وإلا ذاكرة الحافة، والفشل يمرّر الطلب.
- رسائل أخطاء موجّهة للطالب بلا تفاصيل تقنية: انقطاع، مهلة، انشغال، جلسة منتهية،
  خطأ خادم، شبكة؛ مع إعادة محاولة حقيقية في المحادثة والاختبار وتنبيه فقدان الدفعة.

**التحديثات**
- لم يعد الـService Worker يُفعّل نسخة جديدة خلف ظهر الطالب. شريط «إصدار جديد جاهز»
  ينتظر موافقته، ثم يعيد التحميل مرة واحدة بعد تفعيل النسخة، فلا تُقطع جلسة حل أسئلة
  ولا تُطلب حزمة حُذفت من الخادم. يُفحص التحديث عند الإقلاع، كل 30 دقيقة، وعند العودة للتبويب.

**الوصولية**
- حالة انتظار واحدة لكل التطبيق: `role="status"` + `aria-live="polite"`، ونص موحّد
  بصيغة «جارٍ …» بعد أن كانت الشاشات تتضارب بين «جارٍ» و«جاري» وبين دوّار بلا نص بديل.
- هيكل تحميل الصفحات المؤجّلة يُعلن الانتظار لقارئ الشاشة ويترك الأشكال للبصر فقط.
- حالة فارغة واحدة: نسخة مصغّرة `compact` تُستخدم في المسار والجلسات وبنك الأخطاء
  والتحديات والمحادثات، وتحترم `imageSize` الذي كان يُمرَّر ويُتجاهَل.
- «بانتظار المحتوى» لم يبقَ حالة فارغة زائفة: انتظار أسئلة المادة صار حالة تحميل حقيقية.
- مكتبة الملفات تستخدم الحالة الفارغة المشتركة (فراغ حقيقي مقابل «لا نتائج»)،
  وحُذف استيراد غير مستخدم من شاشة الامتحان.

**لوحة المفاتيح والتركيز**
- حامل شرائح الوحدات كان يزيل إطار التركيز بلا بديل، فلا يعرف مستخدم لوحة المفاتيح أين هو.
  صار له إطار `focus-visible`، ويقبل `Home`/`End` إضافة إلى السهمين، واتجاه RTL موثّق صحيحاً.
- نقاط التنقّل كانت تُعلن نفسها تبويبات (`tablist`/`tab`/`aria-selected`) بلا لوحات ولا
  أسهم، فينتظر قارئ الشاشة سلوكاً غير موجود. صارت أزراراً عادية مع `aria-current`.
- كل `outline-none` في التطبيق صار مقترناً بمؤشّر مرئي (`ring`/`border` أو حاوية
  `focus-within`)، وحقل نص الخيار في لوحة التغطية صار له إطار تركيز وتسمية.
- `Pressable` المعطّل لم يعد يربط `onClick`، فالبطاقة المقفلة لا تُفتح بالنقر.
- صف المحادثة كان يُفتح بالنقر وحده؛ صار عنوانه زراً حقيقياً يظهر التركيز ويُفتح بـEnter،
  وتعديل العنوان انتقل من `prompt()` الأصلي إلى حوار مخصّص يعيد التركيز ويُغلق بـEscape.

**رسائل الأخطاء**
- صيغة واحدة لكل إخفاق: «تعذّر <العملية> — <ما تفعله الآن>»، فلا يرى الطالب نص Supabase
  الإنجليزي ولا رمز الحالة. كل الشاشات تستخدم `friendlyAction`.
- اختفت حوارات `alert`/`confirm` المتزامنة: نجاح عبر toast، وتأكيد عبر الحوار المخصص
  القابل للوصول، ونص الخطأ المضمّن يُعلَن بـ`role="alert"`.
- أخطاء Supabase التي تعود في `{ error }` لم تعد تُبتلع بصمت في الملف الشخصي والدردشة،
  فلا يُعلن حفظ أو حذف لم يحدث.

**اللغة والمصطلحات**
- اسم واحد لكل تبويب: عنوان المستند صار يُقرأ من قاموس التنقل نفسه، فاختفت خريطة
  عناوين ثانية كانت تسمّي المحادثة «الدردشة» بينما الشريط يسميها «المدرّب».
- «الدردشة الذكية» استُبدلت بـ«محادثة مع المدرّب» في واجهة المحادثات.

**روابط الموقع**
- الرابط المطلق للموقع (canonical، `og:url`، صورة المشاركة، خريطة الموقع، `robots.txt`)
  صار يُحقن وقت البناء من `SITE_URL`، بدل نطاق Vercel مكتوب يدوياً في خمسة ملفات.
  المصدر يحمل نطاقاً محجوزاً واحداً (`site-url.invalid`) يُستبدل كاملاً، فلا يبقى رابط ميت
  عند نقل النطاق. `build` و`verify` وCI و`deploy-pages.yml` تستدعي الحقن.
- الرمز `%SITE_URL%` رُفض لأنه يوقف Vite («URI malformed»)؛ نطاق صالح البنية يحقق
  الغاية نفسها دون كسر البناء.

**النمو والقياس**
- قمع قابل للقياس من أول زيارة: `landing_view`، `auth_signup`/`auth_login`/`auth_signout`،
  `exam_start`/`exam_complete` (الدرجة والوقت والإجابات)، `waitlist_join`، شراء القلوب والتجميد.
  لا نص سؤال ولا إجابة ولا بريد في أي حدث.
- الخادم لم يعد يثق بالعميل: `server/analyticsPayload.js` يبني صفاً ثابت الشكل، يسمح
  بالبدائيات فقط، ويقصّ النصوص إلى 80 حرفاً و12 خاصية و50 حدثاً. قبل ذلك كان تمرير
  كائنات متداخلة أو نصوص طويلة إلى الجدول ممكناً بطلب مباشر.
- سياسة الخصوصية تذكر Cloudflare بدل Vercel (بقايا ما قبل الانتقال) وتسمّي ما يُقاس صراحةً.

**الاختبارات:** 323/323 + CI أخضر (فحص الخادم، الاختبارات، البناء، الميزانية).
تشغيل الاختبارات محصور بأربعة ملفات متوازية كي لا يستنزف الجهاز ذاكرته.

## 2026-12-13 — موثوقية البيانات والوصولية

- تقدّم محلي أولاً مع تصدير JSON، استعادة من نسخة، إعادة ضبط آمنة، وتنبيه امتلاء التخزين.
- SRS كامل: 10 دقائق → 1 → 3 → 7 → 16 → 35 → 70 يوماً، مراجعة يومية بلا قلوب، ومرآة Supabase.
- صندوق صادر للجلسات الفاشلة (حد 200) يُفرَّغ عند الدخول وعند عودة الاتصال.
- حوارات حقيقية: focus trap بمكدس، Escape للطبقة العليا فقط، وترتيب تركيز صحيح.
- شاشة إقلاع قبل أول سكربت، Vendor chunk لـReact، و`lazyWithRetry` يتعافى من حذف الحزم.
- إعدادات الطالب: تغيير كلمة المرور، حزم المحرّف المحمّلة، تقليل الحركة داخل التطبيق.
- وصولية: تباين AA، ترتيب التبويب للشريط المطوي، حدود 44px، دعم `forced-colors`، وإدخالات 16px على iOS.
- PWA: لقطات تثبيت، احترام الحواف (safe areas)، وطلب تخزين دائم للحزم.

## 2026-12-12 — نموذج التعلّم

- أربعة تبويبات (الرئيسية، تعلّم، تدرّب، حسابي) وخطة يومية.
- بطاقات الدوري (برونزي/فضي/ذهبي/زمردي/ماسي) وتقدّم أسبوعي شخصي.
- الخطة الأسبوعية، التركيز على أضعف مادة، والمدرب السياقي، والحزم دون اتصال.
- استكمال الجلسة المقطوعة، وعدّ كل محاولة في دقة الضعف، وحفظ السؤال في بنك الأخطاء.
- القياس: قمع التعلّم (زيارة → أول جلسة → نجاح → عودة).

## 2026-12-09 → 2026-12-10 — التمريرة الأولى

- تبسيط الشاشات الأساسية: لوحة رئيسية، تعلّم، تحدّي، حسابي.
- إصلاح الشاشة البيضاء عند عرض حالات فارغة بأيقونات Lucide.
- تحميل Rive كسولاً وإزالة الحركات الخاملة.
- سؤال «الدكتور» وأسلوبه، وتوليد تمارين من الملفات، مع شرح فوري.

## قاعدة الإصدارات القادمة

1. يُضاف قسم بتاريخ اليوم عند كل دفعة ناجحة إلى `main`.
2. تُنقل البنود من رسائل الكوميت بصيغة مفهومة للطالب، لا أسماء ملفات.
3. يُذكر رقم الاختبارات ونتيجة CI في نهاية كل قسم.
