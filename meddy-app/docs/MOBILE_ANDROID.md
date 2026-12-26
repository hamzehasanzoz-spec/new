# تطبيق MEDDY BUDDY لأندرويد (Capacitor 9)

هذا المستند يوضّح البنية الفعلية لتطبيق أندرويد المبني من تطبيق الويب نفسه عبر Capacitor،
وكيفية بناءه واختباره، والمتغيّرات المطلوبة. الويب وPWA يبقيان يعملان من نفس الشيفرة.

## البنية

- **Capacitor 9.2.1** مع `appId = com.meddybuddy.app` و`webDir = dist` وبلا `server.url`
  (كل الأصول تُضمَّن داخل التطبيق؛ لا تحميل عن بُعد لصفحة التطبيق).
- **Android**: `minSdk 26`، `compileSdk/targetSdk 37`، AGP 9.4.1، Gradle 9.8.2،
  `versionName 1.0.0`. لا FCM في v1 (إشعارات محلية فقط لاحقاً).
- **Node 24** (`engines.node = ">=24 <25"`, `.nvmrc = 24`، وسير عمل CI/النشر على Node 24).
- **الحزم الأصلية المثبّتة**: `app`, `browser`, `filesystem`, `haptics`, `keyboard`,
  `local-notifications`, `share`, `splash-screen`, `status-bar`, إضافة إلى `core`.
  لا تُستورد أي حزمة `@capacitor/*` ثابتاً في حزمة الويب الأولية؛ التكامل الأصلي كله
  داخل `src/lib/nativeRuntime.js` ويُحمَّل ديناميكياً من `src/main.jsx` عند
  `Capacitor.isNativePlatform() === true` فقط.

## ما يعمل داخل التطبيق الأصلي

- **كشف البيئة**: `src/lib/platform.js` (`isNativePlatform`, `getSiteOrigin`, `siteUrl`)
  و`src/lib/api.js` (`apiUrl`, `resolveApiBase`). داخل WebView يكون أصل الصفحة
  `https://localhost`، لذلك:
  - روابط المشاركة/البريد تستخدم `VITE_SITE_URL` أو النطاق العام المؤقت
    `https://meddy-buddy.pages.dev`.
  - طلبات `/api/*` تُوجَّه إلى `VITE_API_BASE_URL` إن ضُبط، وإلا إلى الموقع العام.
- **nativeRuntime.js**:
  - يزامن أسلوب أشرطة النظام (`SystemBars`) مع سمة التطبيق (فاتح/داكن) عند التغيير.
  - يخفي شاشة البداية بعد أول رسم (مع إبقاء `autoHide` شبكة أمان).
  - عند ظهور لوحة المفاتيح يُمرِّر الحقل النشط إلى وسط الشاشة.
  - زر الرجوع: يغلق أعلى حوار مفتوح (عبر حدث `Escape` الذي تلتقطه
    `useDialogA11y`)؛ وإلا يرجع في السجل إن أمكن؛ وإلا يُصغّر التطبيق
    (`App.minimizeApp`) بدل إغلاقه القسري.
- **PWA**: لا يُسجَّل Service Worker ولا يُهيّأ `beforeinstallprompt` داخل التطبيق
  الأصلي؛ الاثنان للمتصفح فقط.
- **مؤقّت الامتحان**: `useExamTimer` يعتمد موعداً مطلقاً (`Deadline`) بدل خصم ثانية
  لكل tick، فيعوّض توقّف المؤقتات عند تبديل التطبيق أو قفل الشاشة.
- **التحليلات**: `sendBeacon` يُستخدم للطلبات same-origin فقط؛ عبر الأصول يُستخدم
  `fetch` مع `keepalive` (لأن `sendBeacon` لا يدعم JSON عبر CORS preflight).

## CORS ودوال `/api`

`server/cors.js` يطبّق سياسة موحّدة على الدوال الست في `functions/api/`:

- الأصول المسموحة: أصل الطلب نفسه، و`SITE_URL`، و`CORS_ORIGINS` (قائمة مفصولة بفواصل)،
  إضافة إلى أصلي تطبيق Capacitor تلقائياً: `https://localhost` و`capacitor://localhost`.
- كل دالة تصدّر `onRequestOptions` وتعيد `preflight`:
  - أصل مسموح ← `204` مع `Access-Control-Allow-Origin/Methods/Headers/Max-Age`.
  - أصل مرفوض ← `403` بلا `Access-Control-Allow-Origin`.
- الاستجابات العادية (بما فيها الأخطاء والبث SSE) تُغلَّف بـ`withCors` وتتضمن
  `Vary: Origin` دائماً. لا تُستخدم كوكيز اعتماد؛ المصادقة عبر `Authorization: Bearer`.

## متغيّرات البيئة

| المتغيّر | أين | الغرض |
| --- | --- | --- |
| `VITE_SITE_URL` | بناء الويب/التطبيق | النطاق العام للمشاركة وروابط البريد داخل التطبيق |
| `VITE_API_BASE_URL` | بناء الويب/التطبيق | خادم `/api` منفصل (اختياري؛ افتراضياً مسار نسبي على الويب والموقع العام داخل التطبيق) |
| `SITE_URL` | Cloudflare Pages (خادم) | أصل مسموح في CORS + عنوان المرجع للذكاء الاصطناعي + حقن canonical/OG |
| `CORS_ORIGINS` | Cloudflare Pages (خادم) | أصول إضافية مسموحة لـ CORS (مثل نطاق معاينة) |

`deploy-pages.yml` يمرّر `VITE_SITE_URL` أثناء البناء من `vars.SITE_URL` (أو النطاق المؤقت).
لبناء APK يتصل بخادم مختلف، مرّر `VITE_SITE_URL` و`VITE_API_BASE_URL` قبل `npm run build`.

> ملاحظة: النطاق الرسمي لم يُؤكَّد بعد؛ الافتراضي المؤقت هو `https://meddy-buddy.pages.dev`.
> عند اعتماد النطاق النهائي، حدّث `vars.SITE_URL` في Cloudflare و`VITE_SITE_URL` في بناء
> الإصدار، وأضف النطاق إلى Supabase Auth (Redirect URLs) وإلى CORS الخاص بـ R2.

## الأصول والهوية

- أيقونات التطبيق (adaptive + legacy + round) وشاشات البداية (11 مقاساً) مولّدة من أصول
  العلامة عبر `scripts/generate-android-brand-assets.ps1` (يتطلب Windows + Chrome/Edge +
  `System.Drawing`). المصادر: `public/icons/icon-512.png`,
  `public/icons/icon-512-maskable.png`، وشعار SVG من حزمة العلامة.
- خلفية الأيقونة التكيّفية `#EAF3FF`، وألوان الثيم في
  `android/app/src/main/res/values/colors.xml` تطابق ألوان الويب.
- أيقونة الإشعارات الأحادية `ic_stat_meddy` مضبوطة في إعداد `LocalNotifications`.
- **تشديد الأمان في `AndroidManifest.xml`**:
  - `allowBackup=false` و`fullBackupContent=false` و`dataExtractionRules` تستثني كل
    المجلدات من النسخ الاحتياطي والنقل بين الأجهزة.
  - `usesCleartextTraffic=false` (HTTPS فقط).
  - إزالة صلاحية `SCHEDULE_EXACT_ALARM` التي تضيفها مكتبة الإشعارات المحلية (التذكيرات
    لا تحتاج منبّهاً دقيقاً؛ المكتبة ترجع تلقائياً إلى `setAndAllowWhileIdle`).
  - `FileProvider` يقتصر على مجلدات التطبيق الخاصة (لا `external-path` عام).
  - `supportsRtl=true`، اسم التطبيق `MEDDY BUDDY`، حزمة `com.meddybuddy.app`.

## البناء والتحقق

```powershell
# Node 24 (مثال بمسار محمول)
$env:Path = 'C:\Users\Dell\.local\node24\node-v24.24.0-win-x64;' + $env:Path

npm test
npm run build
npm run size            # الميزانيات: JS أولي 140KB، CSS 20KB، أكبر حزمة 150KB، الإجمالي 830KB
npm run cap:sync        # ينسخ dist + الإعداد إلى android/

# بناء APK للتطوير — يتطلب JDK 21 (حزم Capacitor 9 تُصرّح jvmToolchain(21))
# Android Studio JBR 25 لا يكفي وحده لأن Gradle لا يجد toolchain 21.
$env:JAVA_HOME = 'C:\Users\<user>\.local\jdk21\jdk-21.0.13.1+2'
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
Set-Location android
.\gradlew.bat assembleDebug
```

- **JDK 21 إلزامي لبناء أندرويد**: `@capacitor/android` و`@capacitor/filesystem` (وبقية
  الإضافات) تستهدف Java 21 وتعرض `kotlin { jvmToolchain(21) }`؛ على جهاز فيه JDK 25 فقط
  يفشل Gradle بـ `Cannot find a Java installation ... languageVersion=21`. ثبّت Temurin 21
  (أو أي JDK 21) واضبط `JAVA_HOME` عليه قبل أمر Gradle. ويبقي JDK 25 مقبولاً لتشغيل
  Gradle نفسه إذا وُجد toolchain 21 عبر `org.gradle.java.installations.paths`.
- توقيع الإصدار (`keystore`) لم يُضبط بعد؛ يجب إنشاؤه محلياً/في CI دون إدخاله في Git.
- `npx cap doctor` يتحقق من توافق حزم Capacitor.

## حالة المراحل

- **المرحلة 1 (الأساس)**: Capacitor 9 + Node 24 + هوية أندرويد + تشديد manifest + CI/نشر
  على Node 24 — منجزة.
- **المرحلة 2 (الإصلاحات الحرجة)**: platform/api helpers، CORS للدوال الست، إصلاح
  `sendBeacon` عبر الأصول، `siteUrl` للمشاركة/البريد، تعطيل SW/PWA داخل التطبيق، مؤقّت
  الامتحان بالموعد المطلق، تكامل أصلي كسول — منجزة ومغطّاة باختبارات.
- **المرحلة 3 (المكتبة الذكية)**: لم تبدأ بعد — المطلوب خط بناء يفصل نصوص الأسئلة إلى
  `bundle/` داخل الحزمة والوسائط/الكتب/PDF إلى `remote/` على R2 مع manifest إصدارات
  وتحميل لكل مادة وتخزين محلي دائم وتحقّق SHA-256 واستئناف التحميل. عند تجاوز نصوص
  الأسئلة ~100MB يجب الإبلاغ قبل التجاوز.
- **المرحلة 5 (الحسابات والإشعارات)**: OTP من 6 أرقام داخل التطبيق لتأكيد البريد
  والاستعادة، إشعارات محلية فقط، حذف الحساب داخل التطبيق + صفحة عامة، الإبلاغ عن محتوى
  الذكاء الاصطناعي، وحساب مراجع تجريبي — لاحقاً.

## عوائق خارجية مطلوبة للنشر

1. تأكيد النطاق الرسمي وربط Cloudflare Pages/R2 بمفاتيح حقيقية.
2. قيم Supabase الحقيقية (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`) وSMTP مخصّص وبريد الدعم.
3. ملفات مكتبة 30% وصلاحيات R2، وحساب مراجع تجريبي.
4. مفتاح توقيع الإصدار (keystore) وسياسة الخصوصية المنشورة.
5. مسار حساب Google Play: التحقق أولاً من الحساب الشخصي القديم؛ أو حساب مؤسسة عبر
   ترخيص Oneplace (يتطلب D-U-N-S/تحقق المؤسسة)؛ الحساب الشخصي الجديد يتطلب 12 مختبِراً
   لمدة 14 يوماً.
