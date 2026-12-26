# MEDDY BUDDY — مذكّرة تسليم واستكمال (Handoff)

> آخر تحديث: 27 ديسمبر 2026، 04:40 UTC+3 تقريباً.
> الغرض من هذا الملف: توثيق كل ما أُنجز وحالة المستودع والبيئة والخطوات المتبقية
> كي نستكمل العمل لاحقاً دون فقدان أي سياق. راجع أيضاً `docs/MOBILE_ANDROID.md`.

## 1) نبضة الحالة الحالية

| العنصر | الحالة |
| --- | --- |
| الفرع | `main` |
| آخر كوميت | `a471bc9` — `feat(content): smart offline content bundle and R2 media packs (Phase 3)` |
| كوميتات المراحل السابقة | `dc4d24c` (المرحلة 1+2)، `2cba57f` |
| GitHub Actions لـ `a471bc9` | CI: success ✅ — Deploy (Cloudflare Pages): success ✅ |
| شجرة العمل | نظيفة (لا تغييرات غير محفوظة وقت كتابة هذا الملف) |
| الاختبارات | 654/654 ناجحة (`npm test`) — 101 ملف اختبار |
| الفحوص | build ✅ · size ✅ · audit:a11y 26/26 ✅ · snapshots 11/11 (0.00%) ✅ · e2e 5/5 ✅ |
| الميزانيات | JS أولي 104.4/140 KB · CSS 11.4/20 KB · أكبر حزمة 140.3/150 KB (`pdf.min`) · إجمالي JS 776.0/830 KB (114 حزمة) |
| بناء أندرويد | `assembleDebug` نجح (BUILD SUCCESSFUL in 31m، 316 مهمة) — لكن الـ APK بُني قبل دمج أصول المرحلة 3 (انظر §4) |
| المرحلة 5 | لم تبدأ بعد (تفاصيل التنفيذ المقترح في §5) |
| عوائق خارجية | لم تصل بعد (تفاصيل §6) |

## 2) ما أُنجز بالتفصيل

### المرحلة 1+2 — أساس Capacitor والإصلاحات الحرجة (`dc4d24c`)

- **Capacitor 9.2.1** مع `appId = com.meddybuddy.app`، `webDir = dist`، بلا `server.url`،
  `versionName 1.0.0`، `minSdk 26`، `compileSdk/targetSdk 37`، AGP 9.4.1، Gradle 9.8.2.
- **Node 24** (`engines.node = ">=24 <25"`، `.nvmrc`، وسير عمل CI والنشر على Node 24).
- حزم Capacitor الأصلية مثبّتة: `app`, `browser`, `filesystem`, `haptics`, `keyboard`,
  `local-notifications`, `share`, `splash-screen`, `status-bar` + `core`.
  **قاعدة ثابتة:** لا تُستورد أي حزمة `@capacitor/*` استيراداً ثابتاً في `src/`؛ كل تكامل
  أصلي يُحمَّل ديناميكياً داخل وحدات أصلية فقط (يحمي حزمة الويب من تضخّم). يوجد اختبار
  `tests/nativeShell.test.js` يفرض ذلك.
- `src/lib/nativeRuntime.js` (يُحمَّل ديناميكياً من `main.jsx` عند `isNativePlatform()`):
  - مزامنة `SystemBars` مع السمة (`SystemBarsStyle.Light` = محتوى داكن على خلفية فاتحة).
  - إخفاء شاشة البداية بعد أول رسم.
  - تمرير الحقل النشط عند ظهور لوحة المفاتيح.
  - زر الرجوع: إغلاق أعلى حوار عبر `Escape` (يستمع له `useDialogA11y`)، ثم `history.back()`
    عند `canGoBack`، ثم `App.minimizeApp()`.
- **الويب/الأصلي**: `src/lib/platform.js` (`isNativePlatform`, `getSiteOrigin`, `siteUrl`)،
  `src/lib/api.js` (`apiUrl`, `resolveApiBase`)، `server/cors.js` + `withCors`/`preflight`
  في كل دوال `functions/api/*` الست، إصلاح `sendBeacon` عبر الأصول إلى `fetch keepalive`،
  إصلاح `useExamTimer` بموعد مطلق، تعطيل SW/PWA داخل التطبيق.
- **هوية أندرويد**: `scripts/generate-android-brand-assets.ps1` ولّد الأيقونات (adaptive/legacy/round)
  و11 شاشة بداية؛ `colors.xml` بخلفية `#EAF3FF`؛ أيقونة إشعار أحادية `ic_stat_meddy`.
- **تشديد أندرويد** في `AndroidManifest.xml`: `allowBackup=false`، `dataExtractionRules`،
  `usesCleartextTraffic=false`، إزالة `SCHEDULE_EXACT_ALARM` عبر `tools:node="remove"`،
  FileProvider محصور بمجلدات التطبيق الخاصة. (هذا مهم لإشعارات محلية غير دقيقة في المرحلة 5.)
- روابط خارجية في WebView تُفتح في المتصفح عبر `launchIntent` (Capacitor App plugin).

### المرحلة 3 — المكتبة الذكية والوسائط دون اتصال (`a471bc9`)

خط البناء: `scripts/content-bundles.mjs` (منطق نقي) + `scripts/build-content.mjs` (CLI + export):

- **مدخل الأسئلة**: `public/content/manifest.json` القديم إن احتوى مواد، وإلا فحص
  `public/content/subjects/*.json`. الأسئلة غير الصالحة تُستبعد ويُعدّها التقرير.
- **مخرج مضمّن**: `public/content/bundle/manifest.json` (schemaVersion 2، `kind: "core"`)
  + `subjects/<subjectId>/<unit>.json` — تقسيم حسب الموضوع بأسماء آمنة حتمية، وكل وحدة
  تحمل `sha256`/`bytes`/`count`. الرابط في العميل يحمل `?v=<sha[:16]>`.
- **حد النصوص**: 100 MiB افتراضياً (`--text-limit-mb=<رقم>`)؛ يُفحص قبل أي حذف/كتابة ويرمي
  خطأً يذكر الحجم والحد والعدد إن تجاوز، دون لمس المخارج. (المخرجان مُستثنيان من Git.)
- **مخرج R2**: `content-dist/remote/manifest.json` (schemaVersion 2، `kind: "media"`) +
  `media/<subjectId>/...` من `library-media/<subjectId>/...` مع `media-meta.json` اختياري
  للعناوين. كل ملف يحمل `path`, `kind` (image/pdf/book/file), `bytes`, `sha256`, `title`.
- **أوامر**: `npm run content:build`، ويعمل `build-content.mjs` تلقائياً داخل `npm run build`
  و`npm run verify`. `public/content/bundle/` و`content-dist/` و`library-media/` في `.gitignore`.
- **العميل**:
  - `src/content/library.js`: يفضّل `bundle/manifest.json`، ثم fallback إلى `manifest.json`
    القديم (schemaVersion 1). يجمع وحدات المادة، ينقّي الأسئلة، يخزّنها في Cache Storage
    (`meddy-content-v1`)، يصدّر `getContentBase`, `getContentVersion`, `subscribeContent`,
    `loadManifest`, `loadSubject`, `getSubjectQuestions`, `getLoadedSubjectIds`,
    `getSubjectPack`, `downloadSubjectPack`, `listSubjectPacks`, `removeSubjectPack`,
    `clearContentCache` + إعادة تصدير وسائط.
  - `src/content/media.js`: `getMediaBase`/`setMediaBase` (من `VITE_MEDIA_BASE` أو override)،
    `loadMediaManifest`, `getMediaPack`, `downloadSubjectMedia`, `removeSubjectMedia`,
    `resolveMediaUrl`, `clearMediaCache`. السلوك:
    - يتخطّى الملفات غير المتغيّرة (نفس sha/bytes + موجودة محلياً) بلا طلب شبكة؛
    - يحذف محلياً ما أُزيل من manifest الجديد؛
    - يفحص `navigator.storage.estimate()` قبل البدء (`reason: "storage"`)؛
    - ينزّل متدفقاً، يحفظ الجزء عند الانقطاع ويكمل بـ`Range: bytes=n-` (مع معالجة 416
      وإعادة محاولة ثانية)، ويتحقق من الحجم وSHA-256 (`reason: "integrity"`)؛
    - التقدّم عبر `onProgress({ loaded, totalBytes, file, fileIndex, totalFiles })`؛
    - التخزين: Cache Storage (`meddy-media-v1`) على الويب/WebView مع بديل ذاكرة، أو
      نظام ملفات التطبيق (`Directory.Data/meddy-media/...`) على المنصة الأصلية.
  - `src/content/mediaStore.js`: مخزن الويب + `mimeFromPath`.
  - `src/content/nativeMediaStore.js`: يُستورد ديناميكياً على المنصة الأصلية فقط، ويستورد
    `@capacitor/filesystem` ديناميكياً بداخله (بلا استيراد ثابت). **ملاحظة أداء**: يقرأ/يكتب
    base64 كاملاً للـBlob؛ مناسب للملفات المتوسطة، ويحتاج مراقبة إن وُجدت كتب ضخمة جداً.
  - `src/lib/sha256.js`: SHA-256 تزايدي نقي JS (مُتحقق منه ضد Node crypto).
  - `src/lib/pdfOptionalStub.js` + `vite.config.js` (alias لـ`canvg` و`dompurify`): استبدال
    تبعيتي jsPDF الاختياريتين غير المستخدمتين ببديل صغير → وفّر ~51 KB gzip من إجمالي JS
    (827.4 ← 776.0 KB) وأعطانا هامشاً آمناً ضمن حد 830 KB.
- **رؤوس وCI**: `public/_headers` يضيف قواعد كاش immutable لـ`/content/bundle/subjects/*`
  و`no-cache` لـ`bundle/manifest.json`؛ `deploy-pages.yml` يمرّر `VITE_MEDIA_BASE` من
  `vars.VITE_MEDIA_BASE`؛ `.env.example` يوثّق `VITE_MEDIA_BASE`؛ `docs/MOBILE_ANDROID.md`
  فيه قسم كامل للمرحلة 3.
- **اختبارات جديدة**: `tests/buildContent.test.js` (9 اختبارات) و
  `tests/contentBundleClient.test.js` (6 اختبارات)، وتحديث `tests/contentLibrary.test.js`
  (توقّع طلبَي manifest عند غياب المادة) — المجموع 654 اختباراً.

## 3) البيئة والأوامر (Windows PowerShell)

```powershell
# Node 24 المحمول (النظام فيه Node 23 ولا يكفي لـ engines)
$env:Path = 'C:\Users\Dell\.local\node24\node-v24.24.0-win-x64;' + $env:Path

# تشغيل الاختبارات والبوابات
cd 'C:\Users\Dell\Desktop\COASH_AI - Copy\meddy-app'
npm test
npm run build          # server-imports → build-content → vite build → inject-site-url
npm run size
npm run audit:a11y
npm run snapshots
npm run e2e
npm run audit:lighthouse   # تحذير أداء سابق 0.68 (غير حاجز)

# بناء أندرويد (JDK 21 إلزامي؛ JDK 25/Android Studio JBR لا يكفي)
$env:JAVA_HOME = 'C:\Users\Dell\.local\jdk21\jdk-21.0.13.1+2'
$env:ANDROID_HOME = 'C:\Users\Dell\AppData\Local\Android\Sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug --no-daemon --console=plain
```

ملاحظات بيئة مهمة:

- `node` الافتراضي على الجهاز 23.11.1؛ استخدم مسار Node 24 أعلاه دائماً.
- JDK 21 في `C:\Users\Dell\.local\jdk21\jdk-21.0.13.1+2` (Temurin 21.0.13.1+2).
- Android SDK في `C:\Users\Dell\AppData\Local\Android\Sdk`.
- أول بناء Gradle استغرق ~31 دقيقة (تحميل تبعيات من الشبكة)؛ البناء التزايدي التالي بعد
  `cap sync` يجب أن يكون أسرع بكثير لأن التبعيات صارت في `~/.gradle/caches`.
- PowerShell 5 يشوّه طباعة UTF-8 العربية في الطرفية؛ استخدم ملفات UTF-8 مع `-Encoding UTF8`
  أو أداة القراءة في المحرر. سكربتات `.ps1` تحتاج ASCII أو BOM.
- `npm install` تحت npm 11 أبلغ عن حجب lifecycle scripts لـ`core-js` و`esbuild` لكن
  `node_modules` الحالي يعمل والبناء والاختبارات ناجحة. عند إعادة تثبيت نظيفة قد تحتاج
  `npm ci --ignore-scripts` أو السماح للسكربتات ثم التحقق من `vite`.
- `git push` يطبع تقدّمه على stderr فيظهر كخطأ PowerShell الأحمر رغم نجاحه. الريموت:
  `https://github.com/hamzehasanzoz-spec/new.git`. لا يوجد `gh` على PATH؛ فحص Actions عبر
  `Invoke-RestMethod 'https://api.github.com/repos/hamzehasanzoz-spec/new/actions/runs?per_page=5'`
  مع ترويسة `User-Agent`.

## 4) حالة بناء أندرويد (APK) والخطوة التالية

- آخر بناء ناجح: `BUILD SUCCESSFUL in 31m`، 316 مهمة، الناتج:
  `android/app/build/outputs/apk/debug/app-debug.apk` (≈ 8.77 MB).
- **مهم**: هذا الـAPK بُني من أصول `dist/` التي تعود لما قبل المرحلة 3 (داخله
  `assets/public/assets/index-Cn0UZvh4.js` و`content/manifest.json` القديم فقط، ولا يوجد
  `content/bundle/manifest.json`). بعد `a471bc9` صار `dist/assets/index-BYF14YfG.js`
  و`dist/content/bundle/manifest.json` موجودين، لكن `android/app/src/main/assets/public`
  لم يُحدَّث بعد.
- **أول خطوة في الجلسة القادمة لبناء أندرويد**:
  ```powershell
  $env:Path = 'C:\Users\Dell\.local\node24\node-v24.24.0-win-x64;' + $env:Path
  npm run build
  npx cap sync android
  $env:JAVA_HOME = 'C:\Users\Dell\.local\jdk21\jdk-21.0.13.1+2'
  $env:ANDROID_HOME = 'C:\Users\Dell\AppData\Local\Android\Sdk'
  $env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
  $env:Path = "$env:JAVA_HOME\bin;$env:Path"
  Set-Location android; .\gradlew.bat assembleDebug --no-daemon --console=plain
  ```
  ثم تحقّق من وجود `assets/public/content/bundle/manifest.json` داخل الـAPK.
- `.kotlin/` أُضيف إلى `android/.gitignore` بعد أول بناء. ملفات البناء والـAPK متجاهلة في Git.

## 5) المتبقي — المرحلة 5 (خطة تنفيذ مقترحة)

### 5.1 OTP من 6 أرقام داخل التطبيق (تأكيد البريد + استعادة كلمة المرور)

المطلوب: بدل الاعتماد على الروابط فقط، إدخال رمز 6 أرقام داخل التطبيق.

- **إعداد Supabase (خارجي/يدوي)**: قوالب البريد في Supabase Auth (Confirm signup و Reset
  password) يجب أن تتضمّن `{{ .Token }}` (رمز 6 أرقام)؛ يمكن الإبقاء على `{{ .ConfirmationURL }}`
  كخيار احتياطي. وثّق ذلك في `docs/DEPLOY_CLOUDFLARE.md` أو ملف إعداد مخصّص.
- **وحدة نقية جديدة** `src/lib/otp.js`: `normalizeOtp` (أرقام فقط، 6 خانات)،
  `isCompleteOtp`، `otpErrorMessage(err)` (رمز منتهٍ/غير صحيح، محاولات كثيرة، شبكة...)،
  ثابت مهلة إعادة الإرسال (`OTP_RESEND_COOLDOWN_SEC = 60`)، ودالة عدّاد.
- **`src/features/app/useAppAuth.js`**:
  - حالات جديدة: `otpStep` (`null | 'signup' | 'recovery'`)، `otpEmail`, `otpCode`,
    `otpBusy`, `otpError`, `resendAt`.
  - عند `signUp` بلا `session` (تأكيد البريد مطلوب): انتقل إلى خطوة `signup` بدل toast فقط.
  - عند `signInWithPassword` بخطأ `email not confirmed`: اقترح/افتح خطوة `signup` وأعد إرسال
    الرمز عبر `signInWithOtp` أو `resend` (تحقق من API Supabase المناسب).
  - `handleForgotPassword`: أبقِ `resetPasswordForEmail` (مع `redirectTo` للتوافق مع رابط
    الاستعادة) وانتقل إلى خطوة `recovery`.
  - `verifyOtp({ email, token, type })` ثم:
    - `signup` → جلسة مؤكدة (applySession)؛
    - `recovery` → جلسة استعادة → `setRecovery(true)` لعرض `PasswordRecovery` (المسار الحالي
      `if (recovery && session)` في `App.jsx` يعمل كما هو).
  - إعادة الإرسال مع عدّاد تنازلي؛ رسائل عامة لا تكشف وجود البريد؛ أبقِ مسار رابط الاستعادة
    (`hasRecoveryLink` + `PASSWORD_RECOVERY`) كـfallback.
- **`src/features/app/AuthScreen.jsx`**: خطوة OTP (حقل `inputMode="numeric"`,
  `autoComplete="one-time-code"`, `dir="ltr"`, `maxLength=6`, تسمية واضحة، زر «تحقق»، زر
  «إعادة إرسال الرمز» مع العدّاد، زر «تغيير البريد/رجوع»، `role="alert"` للأخطاء، تباين AA).
- **`src/components/Waitlist.jsx`**: يستخدم `supabase.auth.signUp` مباشرة أيضاً — راجع ما إذا
  يجب تحويله لنفس مسار OTP أو تركه (موثّق أنه تسجيل قائمة انتظار).
- **اختبارات**: `tests/otp.test.js` (الدوال النقية)، توسيع `tests/authFlow.test.js` /
  `tests/authLazy.test.js` (محاكاة عميل Supabase: signUp → needs OTP → verifyOtp → session;
  recovery → verifyOtp → recovery=true)، وتأكد أن `App.jsx` ما زال يعرض `PasswordRecovery`.
  شغّل `npm run audit:a11y` و`npm run snapshots` بعد أي تغيير واجهة (الشاشات الـ26 الحالية).

### 5.2 إشعارات محلية فقط (بلا FCM) على أندرويد

- حزم `@capacitor/local-notifications` مثبّتة ومُهيّأة في `capacitor.config.ts` (`smallIcon:
  'ic_stat_meddy'`)، و`SCHEDULE_EXACT_ALARM` مُزالة من الـmanifest (المكتبة ترجع إلى
  `setAndAllowWhileIdle`، أي تسليم غير دقيق وقد يتأخر قليلاً في Doze).
- وحدة جديدة (تُستورد ديناميكياً فقط على المنصة الأصلية): `src/lib/nativeReminders.js`
  - دوال نقية قابلة للاختبار: `buildDailyReminderSchedule({ hour, minute = 0, id = 1001 })`
    (راجع أنواع `@capacitor/local-notifications` في `node_modules` لضبط أسماء الخيارات:
    `schedule.on = { hour, minute }`, `allowWhileIdle`, `repeats`/التكرار اليومي)،
    `isReminderEnabled`/حفظ التفضيل في localStorage.
  - طلب الإذن على Android 13+ عبر `checkPermissions`/`requestPermissions`، إنشاء قناة
    `reminders` (importance عالٍ)، جدولة/إلغاء عبر `schedule`/`cancel`، وإعادة الجدولة عند
    تغيير الساعة. **لا استيراد ثابت لـ`@capacitor/local-notifications`** (اختبار
    `tests/nativeShell.test.js` يفحص ذلك).
- **الواجهة**: `src/components/PushToggle.jsx` حالياً يعيد `null` إن لم يُضبط VAPID. أضف
  فرعاً أصلياً (أو مكوّن `ReminderToggle` منفصل في `ProfileSettings.jsx`) يظهر على المنصة
  الأصلية دائماً: مفتاح «تذكير مسائي» + اختيار الوقت من
  `REMINDER_HOUR_OPTIONS`/`getReminderHour`/`setReminderHour` في `src/lib/setupPrefs.js`،
  وليعمل معه نفس منطق الويب عند `VITE_PUSH_ENABLED=true`.
- **الحياة والدخول**: فكّر في إلغاء/تحديث التذكير عند تسجيل الخروج (`auth.handleSignOut`)
  أو عند تغيير الساعة؛ وسجّل التفضيل محلياً. `ReminderBanner.jsx` يبقى التذكير داخل التطبيق.
- **اختبارات**: `tests/localNotifications.test.js` (بناء الجدول، الحالات: ساعة/دقيقة/حدود،
  تفعيل/تعطيل بمحاكاة plugin)، وفحص عدم وجود استيراد ثابت. لا يكسر الميزانية (ديناميكي).

### 5.3 حذف الحساب داخل التطبيق + صفحة عامة

- **دالة خادم جديدة** `functions/api/delete-account.js` (حذف ذاتي):
  - `POST` فقط + `onRequestOptions = preflight` + `onRequest = methodNotAllowed('POST')`،
    وكلها مغلّفة بـ`withCors`.
  - تحقّق من الهوية عبر `verifyAccessToken({ env, token: bearerToken(request) })` من
    `server/auth.js`؛ لا تأخذ `userId` من الـbody إطلاقاً (احذف صاحب التوكن فقط).
  - تحتاج `SUPABASE_SERVICE_ROLE_KEY` + `SUPABASE_URL`/`VITE_SUPABASE_URL` (503 برسالة
    عربية عامة عند النقص).
  - احذف حساب Auth: `DELETE ${url}/auth/v1/admin/users/${auth.user.id}` بترويسات
    `apikey`/`Authorization: Bearer <serviceKey>`؛ اعتبر 404 نجاحاً؛ ثم احذف صف `profiles`
    (مثل `admin-delete-user.js`). أعد `{ ok: true }` أو أخطاء عربية عامة.
  - **حدّث الاختبارات المرتبطة**: `tests/deploy.test.js` (قائمة الدوال/التصديرات)،
    `tests/cors.test.js` (اختبار OPTIONS لكل دالة)، `tests/pages-functions.test.js` (أضف
    حالات: 405, 401, نجاح، فشل 502، إعداد ناقص 503)، `tests/securityAudit.test.js` (قائمة
    ملفات API إن لزم)، وأي اختبار يعدّ الدوال.
- **العميل**: في `src/features/profile/ProfileData.jsx` (أو `ProfileSettings.jsx`) قسم خطر:
  «حذف الحساب نهائياً» مع `confirmDialog` (تأكيد مزدوج/كتابة كلمة تأكيد إن أمكن)، ثم
  `fetch(apiUrl('/api/delete-account'), { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token } })`
  مع `getAccessToken`/`session` الحديثة؛ عند النجاح: امسح المحلي (`resetLocalProgress`،
  `clearContentCache`، وحزم الوسائط)، ثم `signOut`، ثم أعد التحميل/الواجهة الرئيسية.
  أخطاء الشبكة/الصلاحية برسائل عربية واضحة. أضف اختبار وحدة للمسار (mock fetch).
- **صفحة عامة**: `public/delete-account.html` بنفس أسلوب `public/privacy.html` (عربي RTL،
  خط Tajawal المحلي، بلا سكربتات): تشرح الحذف من داخل التطبيق (الإعدادات → بياناتي → حذف
  الحساب) والبديل عبر البريد، وما يُحذف (الحساب، الملف الشخصي، التقدم، البلاغات...) والمدة.
  اربطها من `privacy.html` (قسم حذف البيانات) ومن تذييل `Profile.jsx` بجانب «الخصوصية».
  تحقّق من نشرها ضمن `dist` و`capacitor` تلقائياً.

### 5.4 الإبلاغ عن محتوى الذكاء الاصطناعي

- **موجود فعلاً** لإجابات المدرّب: `src/lib/reportModel.js` (حدود 500/1000/500 مطابقة
  لجدول `answer_reports`)، `src/lib/chatStorage.js` (`reportAnswer` → insert في
  `answer_reports`)، `src/features/chat/ReportAnswerDialog.jsx` مستخدم في
  `ChatMessages.jsx`، والجدول في `supabase-answer-reports.sql`، واختبارات
  `tests/reportAnswer.test.js`.
- المتبقي الممكن: التحقق من سياسات RLS في `supabase-answer-reports.sql` عند تنفيذ SQL على
  مشروع حقيقي، وتقييم إضافة زر إبلاغ على مخرجات AI الأخرى إن لزم (مولّد الاختبارات/AskCoach)،
  وتوثيق ذلك في سياسة الاستخدام/الخصوصية.

### 5.5 حساب مراجع تجريبي (Demo reviewer account)

- للمطلوب في Google Play: حساب تجريبي جاهز + تعليمات «App access» في Play Console.
- مقترح: ملف SQL/سكربت seed (`supabase-demo-reviewer.sql` أو سكربت Node يستخدم
  `SUPABASE_SERVICE_ROLE_KEY` من البيئة، **بلا كلمات مرور حقيقية في Git**) ينشئ مستخدم
  Auth مؤكداً + صف `profiles` (`questionnaire_completed = true`, دور طالب) + بيانات تقدّم
  نموذجية، ثم وثّق خطوات إنشاء كلمة مرور قوية وتسجيلها في Play Console فقط.
- أبقِ في الحسبان: الفئة العمرية 13+، الإبلاغ عن محتوى AI، روابط الخصوصية/حذف الحساب.

## 6) عوائق ومتطلبات خارجية (لا تُحل من الكود وحده)

1. **النطاق الرسمي**: غير مؤكد؛ المؤقت `https://meddy-buddy.pages.dev` (في `inject-site-url`
   و`deploy-pages.yml` و`platform.js`). اعتماد النطاق يتطلب تحديث `vars.SITE_URL`، Supabase
   Redirect URLs، CORS الخاص بـ R2، وروابط المشاركة/الخصوصية/حذف الحساب.
2. **Cloudflare**: ربط حساب/توكن Pages وR2 (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`)،
   إنشاء حاوية R2 ورفع `content-dist/remote/`، وضبط `vars.VITE_MEDIA_BASE` و`CORS_ORIGINS`.
   - **CORS لـ R2**: اسمح بـ GET/HEAD + `Range` من `https://localhost`،
     `capacitor://localhost`، والنطاق الرسمي.
   - **CSP في `public/_headers`**: حالياً `connect-src` يسمح 'self' و`*.supabase.co` فقط،
     و`img-src`/`media-src` بلا نطاق R2. إن اختلف نطاق الوسائط عن نطاق التطبيق أضف أصله
     إلى `connect-src` و`img-src` و`media-src` (عدّل الاختبار `tests/securityHeaders.test.js`
     إن لزم).
3. **Supabase حقيقي**: قيم `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` و
   `SUPABASE_SERVICE_ROLE_KEY`، تنفيذ ملفات SQL (`supabase-core.sql` أولاً ثم البقية بما فيها
   `supabase-answer-reports.sql`)، قوالب البريد مع `{{ .Token }}`، وإعداد SMTP مخصّص لبريد
   التأكيد/الاستعادة.
4. **المحتوى**: ملفات 30% من المكتبة (أسئلة + وسائط/كتب/PDF) وطريقة الوصول إليها؛ ثم
   `npm run content:validate`/`content:build` ورفع `content-dist/remote` إلى R2. تأكد من
   مراقبة حد الـ100 MiB للنصوص.
5. **بريد الدعم** (مطلوب لصفحة الحذف والخصوصية وPlay).
6. **التوقيع**: keystore إصدار (`keystore` + `key.properties` غير مُتتبّعة) لـAAB النهائي؛
   لا يوجد بعد.
7. **مسار Google Play**: تحقّق أولاً من الحساب الشخصي القديم؛ البديل حساب مؤسسة عبر ترخيص
   Oneplace (يتطلب D-U-N-S/تحقق المؤسسة)؛ الحساب الشخصي الجديد يتطلب 12 مختبِراً × 14 يوماً.
8. **`.env.local`** الحالي قيم وهمية فقط؛ لا اختبار حقيقي متصل بـSupabase/Cloudflare من
   الجهاز.

## 7) خريطة ملفات مهمة

- Capacitor/أندرويد: `capacitor.config.ts`, `android/`, `src/lib/nativeRuntime.js`,
  `src/main.jsx`, `scripts/generate-android-brand-assets.ps1`, `docs/MOBILE_ANDROID.md`.
- المحتوى/الوسائط: `scripts/content-bundles.mjs`, `scripts/build-content.mjs`,
  `src/content/library.js`, `src/content/media.js`, `src/content/mediaStore.js`,
  `src/content/nativeMediaStore.js`, `src/lib/sha256.js`, `src/lib/pdfOptionalStub.js`,
  `public/content/manifest.json`, `public/_headers`, `vite.config.js`.
- المصادقة: `src/features/app/useAppAuth.js`, `src/features/app/AuthScreen.jsx`,
  `src/components/PasswordRecovery.jsx`, `src/components/Waitlist.jsx`,
  `src/lib/supabaseLazy.js`, `src/lib/authErrors.js`, `src/lib/passwords.js`,
  `src/App.jsx`.
- الملف الشخصي/الإعدادات: `src/components/Profile.jsx`,
  `src/features/profile/ProfileSettings.jsx`, `src/features/profile/ProfileData.jsx`,
  `src/components/PushToggle.jsx`, `src/lib/push.js`, `src/lib/setupPrefs.js`,
  `src/lib/resetLocal.js`.
- الخادم: `functions/api/*.js` (6 دوال)، `server/ai.js`, `server/auth.js`, `server/cors.js`.
- الإبلاغ: `src/lib/reportModel.js`, `src/lib/chatStorage.js`,
  `src/features/chat/ReportAnswerDialog.jsx`, `supabase-answer-reports.sql`.
- الاختبارات ذات الصلة: `tests/nativeShell.test.js`, `tests/contentLibrary.test.js`,
  `tests/offlinePacks.test.js`, `tests/buildContent.test.js`,
  `tests/contentBundleClient.test.js`, `tests/authFlow.test.js`, `tests/auth.test.js`,
  `tests/authLazy.test.js`, `tests/profileUi.test.js`, `tests/reportAnswer.test.js`,
  `tests/pages-functions.test.js`, `tests/cors.test.js`, `tests/deploy.test.js`,
  `tests/securityAudit.test.js`.

## 8) خطوات البدء للجلسة القادمة (Checklist)

1. اضبط `PATH` على Node 24 وتأكد من نظافة `git status` (آخر كوميت `a471bc9` أو أحدث).
2. `npm ci`/`npm install` فقط إن لزم؛ ثم `npm test` كخط أساس (يجب 654+ ناجحة).
3. تحديث أصول أندرويد: `npm run build && npx cap sync android`، ثم بناء APK بـJDK 21
   وتأكيد وجود `content/bundle/manifest.json` داخله.
4. ابدأ المرحلة 5 بالترتيب المقترح: OTP (5.1) → الإشعارات المحلية (5.2) → حذف الحساب
   (5.3) → مراجعة الإبلاغ (5.4) → حساب المراجع (5.5).
5. بعد كل تغيير حقيقي: `npm test`, `npm run build`, `npm run size`, `npm run audit:a11y`,
   `npm run snapshots`, `npm run e2e` ثم commit/push والتحقق من CI.
   (شغّل `snapshots:update` فقط إن كان التغيير البصري مقصوداً ومراجَعاً.)
6. عند ورود المدخلات الخارجية (§6): اربط R2 وSupabase، أضف CSP/CORS، ولّد keystore،
   وابنِ AAB للإصدار.

## 9) ملاحظات ومخاطر معروفة

- **حجم ميزانية الويب**: هامش إجمالي JS ~54 KB gzip بعد استبدال canvg/dompurify. أي إضافة
  ثابتة كبيرة (مثل حزم Capacitor) تكسر الحد؛ التزم بالاستيراد الديناميكي.
- **`nativeMediaStore`**: تحويل Blob↔base64 كامل في الذاكرة؛ راقب الكتب الكبيرة جداً
  (المتوقع في مكتبة 4–5 GB) وفكّر لاحقاً في قراءة/كتابة مجزّأة عبر `appendFile`/`readFile`
  بمواضع، أو حدّ أقصى لحجم الملف الواحد.
- **Service Worker**: `public/sw.js` يخزّن مسارات same-origin (ومنها `/content/bundle/*`)
  بكاش stale-while-revalidate، أما وسائط R2 فتُدار بالكامل عبر Cache Storage في
  `src/content/mediaStore.js` (الـSW يتجاهل الأصول الأخرى). عند تغيير استراتيجية الكاش
  ارفع `VERSION` في `sw.js` وحدّث الاختبارات التي تثبّت `'v7'`.
- **`manifest.json` القديم** في `public/content/manifest.json` فارغ حالياً
  (`subjects: {}`)، لذا مخرج `bundle/manifest.json` في CI حالياً فارغ أيضاً حتى تُضاف
  ملفات مواد حقيقية.
- **حد النصوص 100 MiB**: يُحسب على الحجم الخام للمخرج (manifest + وحدات) قبل الكتابة.
- **لا فروع/عمل متوازٍ**: git remote هو `origin` فقط، والفرع الرئيسي `main`.
