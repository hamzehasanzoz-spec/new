# 🩺 MEDDY BUDDY — المراجعة الشاملة للمشروع

> ملف واحد يجمع مراجعة كاملة لتطوير منصة **MEDDY BUDDY** (منصة تعليم طب عربية ذكية) إلى مسودة تطبيق محمول احترافي على منوّل **Duolingo** — ضمن نفس التقنية (React 18 + Vite + Tailwind) وبنفس البنية الخلفية (Supabase + LangGraph/Groq).

---

## 1. النظرة العامة

- **الاسم المستخدم:** MEDDY BUDDY
- **الهدف:** تحويل المنصة القديمة (COASH_AI / MEDBUDDY) إلى تطبيق محمول احترافي للمعلم/الطالب الطبي.
- **النطاق الحالي:** USMLE Step 1 & 2 كأساس، لاحقاً مكتبة كاملة حسب التخصص (طب/أسنان/صيدلة) + AI/RAG.
- **التقنيات:** React 18 + Vite + Tailwind CSS + Framer Motion + Lenis + Supabase + LangGraph API (`/api/langgraph`) + Capacitor (PWA/Web) + Rive (ماسوك).
- **المنصة:** Vercel (جانب ويب) ← GitHub `hamzehasanzoz-spec/new`.

---

## 2. حالة المراحل (M0 → M8)

| المرحلة | الهدف | الحالة |
|---|---|---|
| M0 | دمج المشروع في `meddy-app/` (إزالة الازدواجية) | ✅ مكتمل |
| الهوية v2 | بنفسجي `#8B5CF6` + indigo `#6366F1` + teal `#14B8A6` + gold `#F5B301` + utilities (`bg-brand-gradient`, `text-gradient`, `shadow-elevated`, `badge-gradient`) | ✅ مكتمل |
| M1 | فحص الموبايل (عرض Toast، مدخلات/اختيارات/مستندات بـ 44px) | ✅ مكتمل |
| M2 | سجل المحتوى (3 كليات: طب/أسنان/صيدلة + medicine/dentistry/pharmacy) | ✅ مكتمل |
| M3 | مسار تعلم Duolingo (LearnPath + LessonPlayer + progress) | ✅ مكتمل |
| M4 | التحفيز (دوريات/مهام يومية/قلوب/جواهر) + `supabase-learn.sql` | ✅ مكتمل |
| M5 | الصفحات المتحركة (AnimatePresence + motion) + Onboarding متحرك + micro-interactions | ✅ مكتمل |
| M6 | Offline PWA (Service Worker `sw.js` + manifest) + i18n (عربي/إنجليزي) + LanguageToggle + ترجمة nav/onboarding/learn | ✅ مكتمل |
| M7 | بناء تطبيقي (Capacitor): scaffold Android + `capacitor.config.ts` + scripts `cap:*` | ✅ scaffold مكتمل (البناء الكامل يحتاج JDK) |
| M8 | QA نهائي: build + tests + فحص حي (صفر أخطاء + بلا زحام أفقي) | ✅ مكتمل |

## 3. محتوى وتوسيعات
- **+10 دروس** (GI / renal / heme / MSK / micro / preventive، أسنان perio/endo، صيدلة PK/safety).
- **ألعاب مدمجة:** التحدي اليومي، Rapid Fire، Clinical Cases، MedWordle، Triage (QuizGame + DailyChallenge + MedWordle + TriageGame).
- **محاكاة امتحان:** 3 presets (30/45د، 50/75د، 100/150د) عبر `/api/generate-quiz`; تم حذف `ExamCountdown`.
- **الدردشة:** depth simple/medium/deep + `depthConfig` في backend + textarea auto-grow + typing indicator + AbortController 45s.

## 4. ميزات التطبيق الحالية
- **Learn:** مسار Duolingo (مراحل/وحدات/دروس/إنجازات)، مشغّل دروس (MCQ/مصطلحات/متلقي).
- **Gamification:** XP/Levels, Hearts (5), Gems, Streaks, Leagues, DailyQuests, HeartsShop.
- **Games:** لوحة + نماذج + نتائج (saveGameResult) + GameStats.
- **Exam:** محاكاة كاملة + results + أخطاء محفوظة.
- **Chat:** مساعد MEDDY BUDDY (LangGraph) + أزرار عمق.
- **Profile:** إحصائيات، subject_levels، target_subjects.
- **PWA:** offline-first (Cache-first للأصول، network-first للتنقل).
- **i18n:** مفتاح `meddy_lang` (localStorage) + events `meddy-lang-change`.
- **Mascot:** `FloatingCoachPro` + `CoachMascotPro` + `RiveMascotPro` + `coachMascotAPI` (events: happy/sad/thinking/talking/success/error/welcome/idle/celebrate/hide/show).

## 5. طبقة الحركة (Animations) — آخر الإضافات
- **Confetti** عند إكمال الدرس (`src/components/ui/Confetti.jsx`).
- **AnimatedNumber** (Count-up via framer-motion) — `src/components/ui/AnimatedNumber.jsx`.
- **LearnPath:** نابضة حلقة الحالة الحالية، سهم Play متحرك، node scale، hero blobs.
- **Dashboard:** StatCard مكوّن motion + AnimatedNumber + hover/tap.
- **StreakCard:** نبضة لنار (flame) + scale pulse.
- **GamesHub:** motion hover/tap.

## 6. الربط مع Supabase (best-effort)
- `src/features/learn/sync.js`: `syncLesson`, `fetchCloudProgress`, `mergeCloudIntoLocal`.
- مزامنة تلقائية عند دخول المستخدم (merge local + cloud).

## 7. حالة النشر
- **Vercel:** `https://new-theta-five-73.vercel.app/`
- **آخر commit:** `eb24801` — `fix(mascot): render mascot only when Rive asset is configured (no fallback image)`.
- **آخر hash متصدر:** `index-DoGQc7fg.js` / CSS `index-BcX2W7-B.css`.
- **حالة البناء:** أخضر (~21–33s) — ~3047 modules.
- **الاختبارات:** 5/5 pass.
- **فحص حي:** 0 console errors، overflowX = 0، sw 200، manifest 200.

## 8. ما تبقى (Next steps)
1. إنشاء ملف `.riv` لـ MEDDY BUDDY + ضبط `VITE_RIVE_MASCOT_URL`.
2. بناء APK: `npm run build:cap` بعد تثبيت JDK.
3. بناء iOS: macOS.
4. تنفيذ SQL في Supabase (game_results, user_progress, gamification tables).
5. اختبار صفحة Learn بعد تسجيل الدخول.

---

## 9. قائمة التعديلات الكبرى (مرحلة → ملفات/ميزات)

- **M0:** دمج `meddy app` → `meddy-app`.
- **الهوية:** `src/index.css`.
- **M1:** Toast + inputs 44px.
- **M2/M3:** `src/content/*`, `src/features/learn/*`, Navigation learn.
- **M4:** `src/features/learn/Gamification.jsx`, `supabase-learn.sql`.
- **M5:** App transitions, Onboarding, Button.
- **M6:** `public/sw.js`, `src/main.jsx`, `src/lib/i18n.js`, `src/components/ui/LanguageToggle.jsx`, Navigation/Onboarding/LearnPath via `t()`.
- **M7:** `@capacitor/*` ^6، `capacitor.config.ts`, package scripts, `android/`.
- **M8:** QA.
- **Motion:** Confetti/AnimatedNumber/LearnPath/GamesHub/LessonPlayer/Dashboard/Streak.
- **Sync:** `src/features/learn/sync.js`.
- **Rive:** `src/components/RiveMascotPro.jsx`, FloatingCoachPro switch, App mount, ChatCoach/QuizGame/Exam/LessonPlayer reactions, gate fix.

---

## 10. المتغيرات البيئية (الجديدة)
- `VITE_RIVE_MASCOT_URL=` (رابط ملف الـ Rive — يفعّل الماسوك).

---

*آخر تحديث: 4 ديسمبر 2026.*
