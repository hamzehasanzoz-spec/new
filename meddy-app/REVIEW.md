# 🩺 MEDDY BUDDY — المراجعة الشاملة للمشروع

> ملف واحد يجمع مراجعة كاملة لتطوير منصة **MEDDY BUDDY** (منصة تعليم طب عربية ذكية) إلى تطبيق محمول احترافي بمسار تعلّم متدرّج خاص بها — ضمن نفس التقنية (React 18 + Vite + Tailwind) وبنفس البنية الخلفية (Supabase + LangGraph/Groq).

---

## 1. النظرة العامة

- **الاسم المستخدم:** MEDDY BUDDY
- **الهدف:** رفع مستوى المنصة الحالية إلى تطبيق محمول احترافي للطالب الطبي.
- **النطاق الحالي:** USMLE Step 1 & 2 كأساس، لاحقاً مكتبة كاملة حسب التخصص (طب/أسنان/صيدلة) + AI/RAG.
- **التقنيات:** React 18 + Vite + Tailwind CSS + Framer Motion + Lenis + Supabase + LangGraph API (`/api/langgraph`) + Capacitor (PWA/Web) + Rive (ماسوك).
- **المنصة:** Vercel (جانب ويب) ← GitHub `hamzehasanzoz-spec/new`.

---

## 2. حالة المراحل (M0 → M8)

| المرحلة | الهدف | الحالة |
|---|---|---|
| M0 | دمج المشروع في `meddy-app/` (إزالة الازدواجية) | ✅ مكتمل |
| الهوية v2 | بنفسجي `#7C3AED` + أكسنت `#0F766E` + ذهبي `#F5B301` + خطر `#DC2626` + تحذير `#B45309` — تباين WCAG AA | ✅ مكتمل |
| M1 | فحص الموبايل (عرض Toast، مدخلات/اختيارات/مستندات بـ 44px) | ✅ مكتمل |
| M2 | سجل المحتوى (3 كليات: طب/أسنان/صيدلة + medicine/dentistry/pharmacy) | ✅ مكتمل |
| M3 | مسار تعلّم متدرّج (LearnPath + جلسات 8–12 سؤالاً + progress) | ✅ مكتمل |
| M4 | التحفيز (دوريات/مهام يومية/قلوب/جواهر) + `supabase-learn.sql` | ✅ مكتمل |
| M5 | الصفحات المتحركة (AnimatePresence + motion) + Onboarding متحرك + micro-interactions | ✅ مكتمل |
| M6 | Offline PWA (Service Worker + manifest + install prompt + offline banner + push handlers) + i18n (البنية موجودة، الترجمة الكاملة لاحقاً) | ✅ مكتمل |
| M7 | بناء تطبيقي (Capacitor): scaffold Android + `capacitor.config.ts` + scripts `cap:*` | ✅ scaffold مكتمل (البناء الكامل يحتاج JDK) |
| M8 | QA نهائي: build + tests + فحص حي (صفر أخطاء + بلا زحام أفقي) | ✅ مكتمل |

## 3. محتوى وتوسيعات
- **+10 دروس** (GI / renal / heme / MSK / micro / preventive، أسنان perio/endo، صيدلة PK/safety).
- **ألعاب مدمجة:** التحدي اليومي، Rapid Fire، مطابقة المصطلحات (حُذف أرشيف GamesHub/MedWordle/Triage).
- **محاكاة امتحان:** 3 presets (30/45د، 50/75د، 100/150د) عبر `/api/generate-quiz`; تم حذف `ExamCountdown`.
- **الدردشة:** depth simple/medium/deep + `depthConfig` في backend + textarea auto-grow + typing indicator + AbortController 45s.

## 4. ميزات التطبيق الحالية
- **Learn:** مسار متدرّج (وحدات/مراحل/جلسات)، تصحيح فوري، بنك أخطاء، تدريب حر، **مراجعة متباعدة (SRS)** تلقائية كل خطأ + «مراجعة اليوم» بلا قلوب، **ومكتبة محتوى تُحمَّل لكل مادة على حدة** (خارج حزمة JS) مع استيراد CSV/JSON.
- **Gamification:** XP/Levels, Hearts (5→8), Gems, Streaks + Streak Freeze, Leagues, DailyQuests, HeartsShop, **هدف XP يومي قابل للتعديل (20/30/50/100)**.
- **Games:** لوحة + نماذج + نتائج (saveGameResult) + GameStats.
- **Exam:** محاكاة كاملة + results + أخطاء محفوظة.
- **Chat:** مساعد MEDDY BUDDY (LangGraph) + أزرار عمق.
- **Profile:** إحصائيات، subject_levels، target_subjects.
- **PWA:** offline-first (Cache-first للأصول، network-first للتنقل).
- **i18n:** مفتاح `meddy_lang` (localStorage) + events `meddy-lang-change` — البنية جاهزة، الترجمة الكاملة قيد العمل.
- **Mascot:** `FloatingCoachPro` + `CoachMascotPro` + `RiveMascotPro` + `coachMascotAPI` (events: happy/sad/thinking/talking/success/error/welcome/idle/celebrate/hide/show).

## 5. طبقة الحركة (Animations) — آخر الإضافات
- **Confetti** عند إكمال الدرس (`src/components/ui/Confetti.jsx`).
- **AnimatedNumber** (Count-up via framer-motion) — `src/components/ui/AnimatedNumber.jsx` (لم يعد مستخدماً في الرئيسية بعد التبسيط).
- **LearnPath:** نابضة حلقة الحالة الحالية، node scale، hero blobs.
- **Dashboard:** بطاقة «التالي في مسارك» + شريط أرقام هادئ بدل شبكة StatCards.
- **StreakCard:** زر ثابت بلا نبض/دوران لا نهائي (تحسين أداء 9 ديسمبر).
- **Disclosure/ShowMore:** انتقالات قصيرة تحترم `prefers-reduced-motion`.

## 6. الربط مع Supabase (best-effort)
- `src/features/learn/sync.js`: `syncLesson`, `fetchCloudProgress`, `mergeCloudIntoLocal`.
- مزامنة تلقائية عند دخول المستخدم (merge local + cloud).

## 7. حالة النشر
- **Vercel:** `https://new-theta-five-73.vercel.app/`
- **آخر commit:** `d08403b` — `feat: add scalable lazy content library with CSV/JSON import`.
- **حالة البناء:** أخضر (~30s).
- **الاختبارات:** 91/91 pass (منها 28 اختباراً لبنية المحتوى والمكتبة الكسولة).
- **الحزمة:** `index-*.js` ≈ 258 KB خام / 84.9 KB gzip؛ `LearnPath` 30 KB؛ `FloatingCoachPro` 4.7 KB؛ Rive (407 KB) حزمة كسولة لا تُحمّل بلا ملف `.riv`. أسئلة المواد تُخزَّن في `public/content/subjects/*.json` ولا تدخل الحزمة.
- **فحص حي:** 0 console errors، overflowX = 0 على 390px و1280px (فاتح/داكن)، Lighthouse a11y/BP/SEO = 100.
- **التقييم الاستراتيجي الكامل:** راجع `UX_STRATEGY.md` (بطاقة تقييم، فجوات، بنية محتوى قابلة للتوسّع، وخطة Now/Next/Later).

## 8. ما تبقى (Next steps)
1. تعبئة `ACADEMIC_SUBJECTS` بأسماء المواد الحقيقية، ثم استيراد مكتبة الأسئلة عبر `npm run content:import` (البنية والتحقق جاهزان — دليل: `docs/CONTENT_IMPORT_GUIDE.md`).
2. ربط Supabase الحقيقي (`.env.local` ما زال placeholder) + تنفيذ SQL والتحقق من RLS.
3. إنشاء ملف `.riv` لـ MEDDY BUDDY + ضبط `VITE_RIVE_MASCOT_URL`.
4. بناء APK: `npm run build:cap` بعد تثبيت JDK. بناء iOS: macOS.
5. مزامنة بطاقات SRS سحابياً + إشعار «مراجعتك جاهزة» (Web Push).
6. إكمال i18n قبل إعادة مبدّل اللغة.

---

## 9. قائمة التعديلات الكبرى (مرحلة → ملفات/ميزات)

- **M0:** دمج `meddy app` → `meddy-app`.
- **الهوية:** `src/index.css`.
- **M1:** Toast + inputs 44px.
- **M2/M3:** `src/content/*`, `src/features/learn/*`, Navigation learn.
- **M4:** `src/features/learn/Gamification.jsx`, `supabase-learn.sql`.
- **M5:** App transitions, Onboarding, Button.
- **M6:** `public/sw.js`, `src/main.jsx`, `src/lib/installPrompt.js`, `src/lib/i18n.js`, Navigation/Onboarding/LearnPath via `t()`.
- **M7:** `@capacitor/*` ^6، `capacitor.config.ts`, package scripts, `android/`.
- **M8:** QA.
- **Motion:** Confetti/AnimatedNumber/LearnPath/GamesHub/LessonPlayer/Dashboard/Streak.
- **Sync:** `src/features/learn/sync.js`.
- **Rive:** `src/components/RiveMascotPro.jsx`, FloatingCoachPro switch, App mount, ChatCoach/QuizGame/Exam/LessonPlayer reactions, gate fix.

---

## 10. المتغيرات البيئية (الجديدة)
- `VITE_RIVE_MASCOT_URL=` (رابط ملف الـ Rive — يفعّل الماسوك).

---

*آخر تحديث: 10 ديسمبر 2026.*
