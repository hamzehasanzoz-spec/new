import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('رؤى التعلّم: مسار محمّل كسولاً وتبويب مسجّل في التنقّل والقاموس', () => {
  const app = read('src/App.jsx');
  assert.match(app, /const Insights = lazyWithRetry\(\(\) => import\('\.\/features\/insights\/Insights'\)\)/, 'استيراد كسول');
  assert.match(app, /'insights',[\s\S]{0,80}profile/, 'المفتاح ضمن TAB_KEYS');
  assert.match(app, /\{activeTab === 'insights' && <Insights profile=\{profile\} switchTab=\{switchTab\} \/>\}/);

  const nav = read('src/components/ui/Navigation.jsx');
  assert.match(nav, /id: 'insights'/, 'رابط رؤى التعلّم في قائمة الدراسة');
  assert.match(nav, /Activity/, 'أيقونة Activity مستوردة');

  const i18n = read('src/lib/i18n.js');
  assert.match(i18n, /'nav\.insights': 'رؤى التعلّم'/);
});

test('رؤى التعلّم: خريطة نشاط واتجاه وتوقّع مراجعة ومواد أضعف بلا h3', () => {
  const src = read('src/features/insights/Insights.jsx');
  assert.match(src, /<PageHeader[\s\S]*?title="رؤى التعلّم"/, 'عنوان الصفحة h1 عبر PageHeader');
  assert.equal(/<h3\b/.test(src), false, 'لا h3 تحت h1');
  for (const label of ['خريطة النشاط', 'اتجاه آخر 8 أسابيع', 'توقّع المراجعة', 'المواد الأضعف']) {
    assert.ok(src.includes(label), `قسم ${label}`);
  }
  assert.match(src, /buildActivityHeatmap/, 'خريطة النشاط');
  assert.match(src, /buildWeeklyTrend/, 'اتجاه الأسابيع');
  assert.match(src, /buildReviewQueue/, 'توقّع المراجعة');
  assert.match(src, /buildSubjectPerformance/, 'أداء المواد');
  assert.match(src, /role="img"[\s\S]{0,200}aria-label=/, 'خريطة النشاط موصوفة لقارئ الشاشة');
  assert.match(src, /aria-label="الأسئلة المستحقة خلال الأيام السبعة القادمة"/, 'أعمدة التوقّع مُعلنة');
  assert.match(src, /switchTab\?\.\('exam'\)/, 'رابط إلى مركز الامتحان');
  assert.match(src, /meddy-srs-change/, 'يتحدّث مع تغيّر المراجعة');
  assert.match(src, /const hasInsightData = progress\.attempts\.length > 0 \|\| cards\.length > 0 \|\| exams\.length > 0/);
  assert.match(src, /!hasInsightData \? \([\s\S]{0,300}<EmptyState/);
  assert.match(src, /variant="compact"[\s\S]{0,160}title="لا توجد رؤى بعد"/, 'حالة فارغة هادئة قبل أول جلسة');
  assert.match(src, /actionLabel="تدرّب الآن"[\s\S]{0,100}switchTab\?\.\('practice'\)/);
});

test('الرئيسية تعرض روابط سريعة لرؤى التعلّم ومركز الامتحان وبنك الأخطاء', () => {
  const src = read('src/components/DashboardSidebar.jsx');
  assert.match(src, /\{ id: 'insights', label: 'رؤى التعلّم', icon: Activity \}/);
  assert.match(src, /\{ id: 'exam', label: 'محاكاة الامتحان', icon: Clock \}/);
  assert.match(src, /switchTab\?\.\(id\)/, 'الروابط تستخدم switchTab');
  assert.equal(/<h3\b/.test(src), false, 'لا h3 تحت h1');
});

test('المراجعة الذكية: شرح الطابور والاستحقاق والنضج وتوقّع 7 أيام', () => {
  const challenge = read('src/features/challenge/ChallengeHub.jsx');
  const hook = read('src/features/challenge/useChallengeHub.js');
  const review = read('src/features/challenge/ReviewTodayPanel.jsx');
  assert.match(hook, /buildReviewQueue\(getReviewCards\(\)\)/, 'طابور المراجعة من بطاقات SRS');
  assert.match(hook, /meddy-srs-change/, 'يتحدّث عند تغيّر بطاقات المراجعة');
  assert.match(challenge, /<ReviewTodayPanel/);
  assert.match(challenge, /<SubjectChallenges/);
  assert.match(challenge, /<DailyChallengePanel/);
  assert.match(challenge, /<PracticePanel/);
  assert.match(review, /لماذا هذه الأسئلة؟/, 'شرح سبب ظهور الأسئلة');
  assert.match(review, /مستحق الآن/, 'عدّاد المستحق');
  assert.match(review, /متأخر/, 'عدّاد المتأخر');
  for (const label of ['جديدة', 'قيد التعلّم', 'راسخة']) {
    assert.ok(review.includes(label), `نضج البطاقات: ${label}`);
  }
  assert.match(review, /aria-label="الأسئلة المستحقة خلال الأيام السبعة القادمة"/, 'توقّع 7 أيام مُعلن');
});
