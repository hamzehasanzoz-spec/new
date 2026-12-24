import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead, walkSources } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = safeRead(join(root, 'src/index.css'));

/** يستخرج كتلة متغيّرات CSS لِمُحدِّد معيّن. */
function vars(selector) {
  const re = new RegExp(`${selector.replace(/[[\]"]/g, '\\$&')}\\s*\\{([\\s\\S]*?)\\n\\}`);
  const m = css.match(re);
  assert.ok(m, `missing CSS block for ${selector}`);
  const out = {};
  for (const line of m[1].split('\n')) {
    const hit = line.match(/--([\w-]+)\s*:\s*([^;]+);/);
    if (hit) out[hit[1]] = hit[2].trim();
  }
  return out;
}

function luminance(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(fg, bg) {
  const a = luminance(fg);
  const b = luminance(bg);
  const [hi, lo] = a > b ? [a, b] : [b, a];
  return (hi + 0.05) / (lo + 0.05);
}

const light = vars(':root');
const dark = vars('[data-theme="dark"]');

test('ألوان النص الأساسية تحقق تباين AA 4.5:1 على بطاقات الوضع الفاتح', () => {
  const card = light['surface-card'];
  for (const name of ['content-default', 'content-muted', 'content-subtle']) {
    assert.ok(contrast(light[name], card) >= 4.5, `${name} contrast on light card`);
  }
});

test('ألوان النص الأساسية تحقق تباين AA 4.5:1 على بطاقات الوضع الليلي', () => {
  const card = dark['surface-card'];
  for (const name of ['content-default', 'content-muted', 'content-subtle']) {
    assert.ok(contrast(dark[name], card) >= 4.5, `${name} contrast on dark card`);
  }
});

test('ألوان الحبر الدلالية تحقق AA في الوضعين', () => {
  for (const theme of [light, dark]) {
    const card = theme['surface-card'];
    for (const name of ['brand-ink', 'accent-ink', 'warn-ink', 'danger-ink', 'gold-ink']) {
      assert.ok(theme[name], `missing --${name}`);
      const ratio = contrast(theme[name], card);
      assert.ok(ratio >= 4.5, `${name} contrast ${ratio.toFixed(2)}`);
    }
  }
});

test('حبر الوضع الليلي أفتح من الوضع الفاتح (لأن الخلفية أغمق)', () => {
  assert.notEqual(light['brand-ink'], dark['brand-ink']);
  assert.notEqual(light['accent-ink'], dark['accent-ink']);
  assert.ok(luminance(dark['brand-ink']) > luminance(light['brand-ink']));
  assert.ok(luminance(dark['accent-ink']) > luminance(light['accent-ink']));
});

test('شارات الواجهة تستخدم ألوان الحبر لا الألوان الصلبة', () => {
  const page = safeRead(join(root, 'src/components/ui/Page.jsx'));
  const badge = page.slice(page.indexOf('export function Badge'), page.indexOf('export function ProgressBar'));
  for (const tone of ['brand', 'success', 'warn', 'danger']) {
    assert.ok(badge.includes(`text-${tone}-ink`), `Badge ${tone} tone must use text-${tone}-ink`);
  }
});

test('الشريط الجانبي الدائم: متاح عند الطيّ ويُعلن حالته ويُطوى بلا فقدان التركيز', () => {
  const nav = safeRead(join(root, 'src/components/ui/Navigation.jsx'));
  assert.match(nav, /id="desktop-rail"/, 'معرّف الشريط');
  assert.match(nav, /aria-label="التنقل الرئيسي"/);
  assert.match(nav, /data-rail=\{collapsed \? 'compact' : 'expanded'\}/, 'حالة الشريط معلنة');
  assert.match(nav, /width: collapsed \? '76px' : '248px'/, 'عرض ثابت في الحالتين');
  assert.match(nav, /aria-controls="desktop-rail"/, 'زر الطيّ يتحكم بالشريط');
  assert.match(nav, /aria-expanded=\{!collapsed\}/, 'زر الطيّ يعلن الحالة');
  assert.match(nav, /collapsed \? 'sr-only' : 'truncate text-sm font-semibold'/, 'الاسم يبقى مقروءاً عند الطيّ');
  assert.match(nav, /title=\{collapsed \? label : undefined\}/, 'تلميح للفأرة عند الطيّ');
  assert.equal(/aria-hidden=\{collapsed/.test(nav), false, 'الشريط لا يخرج من شجرة الإتاحة عند الطيّ');
});

test('حقول النموذج 16px على الجوال لمنع تكبير iOS التلقائي', () => {
  const start = css.indexOf('iOS يكبّر الصفحة');
  assert.ok(start > 0, 'قاعدة منع التكبير موجودة');
  const chunk = css.slice(start, start + 420);
  assert.ok(chunk.includes('font-size: 16px;'));
  for (const sel of ['input:not(', 'select,', 'textarea,', '.input,', '.form-control']) {
    assert.ok(chunk.includes(sel), `القاعدة تشمل ${sel}`);
  }
});

test('شريط الترحيب يحترم شقّ الشاشة العلوي في تطبيق iOS', () => {
  const landing = safeRead(join(root, 'src/components/Landing.jsx'));
  const nav = landing.slice(landing.indexOf('<nav'), landing.indexOf('</nav>'));
  assert.ok(nav.includes('safe-area-inset-top'), 'الشريط الثابت يترك مساحة للشق');
});

test('وضع التباين العالي يحافظ على التركيز والتقدّم والحالات المختارة', () => {
  const start = css.indexOf('@media (forced-colors: active)');
  assert.ok(start > 0, 'كتلة forced-colors موجودة');
  const block = css.slice(start, css.indexOf('\n}\n', start));
  assert.ok(block.includes('Highlight'), 'يستخدم ألوان النظام');
  for (const sel of [
    ':focus-visible',
    "[aria-current='page']",
    "[aria-selected='true']",
    "[aria-pressed='true']",
    "[role='switch']",
    "[data-progress-track]",
    '[data-progress-fill]',
    '.text-gradient',
  ]) {
    assert.ok(block.includes(sel), `القاعدة تشمل ${sel}`);
  }
  assert.ok(!/background-color:\s*Highlight;\s*\n\s*color:/.test(block), 'لا تفرض نصاً على تعبئة Highlight');
});

test('شريط التقدّم يحمل علامتَي المسار والتعبئة لوضع التباين العالي', () => {
  const page = safeRead(join(root, 'src/components/ui/Page.jsx'));
  const bar = page.slice(page.indexOf('export function ProgressBar'), page.indexOf('export function ProgressBar') + 520);
  assert.ok(bar.includes('data-progress-track'));
  assert.ok(bar.includes('data-progress-fill'));
  const weekly = safeRead(join(root, 'src/components/WeeklyPlan.jsx'));
  assert.ok(weekly.includes('data-progress-track'));
  assert.ok(weekly.includes('data-progress-fill'));
  const ring = safeRead(join(root, 'src/components/ui/ProgressRing.jsx'));
  assert.ok(ring.includes('data-progress-ring'), 'الحلقة تُستثنى من إطار الشريط المربّع');
});

test('شاشة الدخول فيها عنوان وزر عودة للرئيسية (خصوصاً على الجوال)', () => {
  const app = safeRead(join(root, 'src/App.jsx'));
  assert.match(app, /setShowLanding\(true\)/, 'زر العودة يرجع إلى صفحة الترحيب');
  const login = safeRead(join(root, 'src/features/app/AuthScreen.jsx'));
  assert.match(login, /onBackToLanding/, 'زر العودة مربوط بمعالج الرئيسية');
  assert.match(login, /<ArrowRight size=\{15\}/, 'سهم الرجوع بصري');
  assert.match(login, /العودة|الرئيسية/, 'نص الزر واضح');
  const mobile = login.slice(login.indexOf('lg:hidden'), login.indexOf('lg:hidden') + 1200);
  assert.match(mobile, /isSignUp \? 'إنشاء حساب' : 'تسجيل الدخول'/, 'عنوان الشاشة ظاهر على الجوال');
});

test('لا عنصر يزيل مؤشّر التركيز دون بديل مرئي', () => {
  const offenders = [];
  for (const file of walkSources(join(root, 'src'))) {
    const text = safeRead(file);
    // حقل شفاف داخل حاوية ترسم الحلقة بـfocus-within مقبول (مثل صندوق كتابة المدرّب).
    const shellHasRing = /focus-within:ring/.test(text);
    const re = /className=(?:"([^"]*)"|\{`([^`]*)`\}|`([^`]*)`)/g;
    let m;
    while ((m = re.exec(text))) {
      const cls = m[1] || m[2] || m[3] || '';
      if (!/(^|\s)(focus:)?outline-none/.test(cls)) continue;
      if (/focus(-visible|-within)?:(ring|border)/.test(cls)) continue;
      if (shellHasRing && /bg-transparent/.test(cls)) continue;
      const line = text.slice(0, m.index).split('\n').length;
      offenders.push(`${file.slice(root.length + 1)}:${line}`);
    }
  }
  assert.deepEqual(offenders, [], 'أضف focus-visible:ring أو focus:ring مع أي outline-none');
});

test('حامل الشرائح يقبل الأسهم وHome/End ويُظهر التركيز', () => {
  const deck = safeRead(join(root, 'src/components/ui/SwipeDeck.jsx'));
  assert.match(deck, /ArrowLeft/);
  assert.match(deck, /ArrowRight/);
  assert.match(deck, /'Home'/);
  assert.match(deck, /'End'/);
  assert.match(deck, /focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/, 'التركيز مرئي على الحامل');
  assert.match(deck, /aria-current=\{on \? 'true' : undefined\}/, 'النقطة النشطة معلومة لقارئ الشاشة');
  assert.equal(/role="tab"|role="tablist"/.test(deck), false, 'لا تبويبات مزيفة بلا لوحات');
});

test('حقول الطالب لها أسماء برمجية لا مجرد placeholder', () => {
  const chat = safeRead(join(root, 'src/features/chat/ChatComposer.jsx'));
  assert.match(chat, /aria-label="اكتب سؤالك للمدرّب"/);

  const conv = safeRead(join(root, 'src/components/MyConversations.jsx'));
  assert.match(conv, /aria-label="ابحث في المحادثات"/);

  const group = safeRead(join(root, 'src/features/chat/ConversationGroup.jsx'));
  assert.match(group, /aria-label=\{`تحديد المحادثة: \$\{conv\.title\}`\}/);

  const subject = safeRead(join(root, 'src/components/ui/SubjectSelect.jsx'));
  assert.match(subject, /aria-label="اسم المادة"/);

  const waitlist = safeRead(join(root, 'src/components/Waitlist.jsx'));
  for (const id of ['name', 'faculty', 'year', 'email', 'password']) {
    assert.match(waitlist, new RegExp(`htmlFor="waitlist-${id}"`), `ملصق waitlist-${id}`);
    assert.match(waitlist, new RegExp(`id="waitlist-${id}"`), `حقل waitlist-${id}`);
  }

  const q = safeRead(join(root, 'src/components/Questionnaire.jsx'));
  assert.match(q, /cloneElement\(children, \{ 'aria-label': label \}\)/);
  assert.match(q, /role="radiogroup"/);
  assert.match(q, /role="group"/);
  assert.match(q, /role="alert"/);

  const admin = safeRead(join(root, 'src/features/admin/AdminProfessors.jsx'));
  for (const label of ['اسم الدكتور', 'الكلية', 'المادة', 'الدكتور', 'طريقة الشرح', 'نمط الأسئلة', 'نقاط التركيز']) {
    assert.ok(admin.includes(`aria-label="${label}"`), `حقل الإدارة: ${label}`);
  }
  const adminModals = safeRead(join(root, 'src/features/admin/AdminModals.jsx'));
  for (const id of ['role', 'year', 'subject-name', 'subject-year', 'prof-name', 'prof-subject']) {
    assert.ok(adminModals.includes(`htmlFor="admin-edit-${id}"`), `ملصق admin-edit-${id}`);
    assert.ok(adminModals.includes(`id="admin-edit-${id}"`), `حقل admin-edit-${id}`);
  }
  const files = safeRead(join(root, 'src/features/admin/FilesForm.jsx'));
  assert.match(files, /aria-label="ملف المكتبة"/);
});

test('ترتيب العناوين لا يقفز من h1 إلى h3 في الشاشات الرئيسية', () => {
  for (const file of [
    'src/components/Dashboard.jsx',
    'src/components/DashboardHero.jsx',
    'src/components/DashboardPulse.jsx',
    'src/components/DashboardSidebar.jsx',
    'src/components/DashboardDetails.jsx',
    'src/components/MyConversations.jsx',
    'src/features/chat/ConversationGroup.jsx',
    'src/features/chat/RenameConversationDialog.jsx',
    'src/features/learn/Gamification.jsx',
    'src/features/admin/AdminOverview.jsx',
    'src/features/admin/AdminFunnel.jsx',
    'src/features/admin/AdminStudents.jsx',
    'src/features/admin/AdminSubjects.jsx',
    'src/features/admin/AdminFiles.jsx',
    'src/features/admin/AdminProfessors.jsx',
    'src/features/admin/AdminReview.jsx',
    'src/features/admin/AdminModals.jsx',
    'src/components/AdminDashboard.jsx',
    'src/features/admin/FilesLibrary.jsx',
    'src/features/admin/FilesForm.jsx',
    'src/features/admin/FilesFilters.jsx',
    'src/features/admin/CoverageDashboard.jsx',
    'src/features/admin/CoverageForm.jsx',
    'src/features/admin/CoverageSubjectDetails.jsx',
    'src/features/profile/ProfileIdentity.jsx',
    'src/features/profile/AcademicRecords.jsx',
    'src/features/profile/ProfileSettings.jsx',
    'src/features/profile/ProfileData.jsx',
  ]) {
    assert.equal(/<h3\b/.test(safeRead(join(root, file))), false, `${file} بلا h3 تحت h1`);
  }

  const empty = safeRead(join(root, 'src/components/ui/EmptyState.jsx'));
  assert.match(empty, /level = 2/, 'الحالة الفارغة تبدأ بـ h2');
  assert.match(empty, /const Heading = `h\$\{level\}`/);

  const error = safeRead(join(root, 'src/components/ui/ErrorState.jsx'));
  assert.match(error, /level = 2/, 'حالة الخطأ تبدأ بـ h2');
  assert.match(error, /const Heading = `h\$\{level\}`/);

  const markdown = safeRead(join(root, 'src/components/ui/MarkdownLite.jsx'));
  assert.equal(/<h[34]\b/.test(markdown), false, 'عناوين ردود المدرّب h2 فقط');
});

test('كل مراحل الامتحان تحمل h1', () => {
  const loading = safeRead(join(root, 'src/features/exam/ExamLoading.jsx'));
  assert.match(loading, /<h1[^>]*>تحضير الامتحان\.\.\.<\/h1>/, 'مرحلة التحميل');

  const running = safeRead(join(root, 'src/features/exam/ExamRunning.jsx'));
  assert.match(running, /<h1 className="sr-only">محاكاة الامتحان<\/h1>/, 'أثناء الامتحان');

  const paused = safeRead(join(root, 'src/features/exam/ExamPaused.jsx'));
  assert.match(paused, /<h1[^>]*>الامتحان متوقف<\/h1>/, 'الامتحان المتوقف');

  const results = safeRead(join(root, 'src/components/ExamResults.jsx'));
  assert.match(results, /<h1[^>]*>انتهى الامتحان!<\/h1>/, 'شاشة النتيجة');
});

test('شاشة المدرّب لها h1، ومجموعات المحادثات h2 لا h3', () => {
  const chat = safeRead(join(root, 'src/features/chat/ChatHeader.jsx'));
  assert.match(chat, /<h1[^>]*>MEDDY BUDDY<\/h1>/, 'عنوان الصفحة الرئيسي في رأس المدرّب');

  const conv = safeRead(join(root, 'src/features/chat/ConversationGroup.jsx'));
  assert.match(conv, /<h2 className="mb-2 flex items-center gap-2 px-1/, 'مجموعات اليوم/الأمس عنوانها h2');
  assert.equal(/<h3\b/.test(conv), false, 'لا قفز من h1 إلى h3');
});

test('SegmentedTabs لوحة تبويبات حقيقية: أسهم وroving tabIndex وتركيز مرئي', () => {
  const tabs = safeRead(join(root, 'src/components/ui/SegmentedTabs.jsx'));
  assert.match(tabs, /role="tablist"/);
  assert.match(tabs, /role="tab"/);
  assert.match(tabs, /tabIndex=\{active \? 0 : -1\}/, 'التبويب النشط وحده في ترتيب Tab');
  assert.match(tabs, /'ArrowRight'/);
  assert.match(tabs, /'ArrowLeft'/);
  assert.match(tabs, /'Home'/);
  assert.match(tabs, /'End'/);
  assert.match(tabs, /rtl \? -1 : 1/, 'اتجاه الأسهم معكوس في RTL');
  assert.match(tabs, /\.focus\(\)/, 'التركيز ينتقل مع الاختيار');
  assert.match(tabs, /focus-visible:ring-2 focus-visible:ring-brand\/60/);
  assert.match(tabs, /aria-selected=\{active\}/);
});

test('حوارات التطبيق تستخدم الفخ الموحّد الذي يعيد التركيز', () => {
  const hook = safeRead(join(root, 'src/hooks/useDialogA11y.js'));
  assert.match(hook, /previouslyFocused/, 'يحفظ العنصر الذي فُتح الحوار منه');
  assert.match(hook, /dialogStack/, 'مكدس الحوارات يمنع الطبقات السفلية من التقاط Escape');
  assert.match(hook, /previouslyFocused\.focus\(\)/, 'يعيد التركيز عند الإغلاق');
  for (const rel of [
    'src/components/Onboarding.jsx',
    'src/features/learn/MistakesBank.jsx',
    'src/features/chat/ChatSidebar.jsx',
    'src/components/ui/GlobalToastHost.jsx',
    'src/features/admin/AdminModals.jsx',
    'src/features/chat/RenameConversationDialog.jsx',
    'src/components/ui/ShareCard.jsx',
  ]) {
    assert.match(safeRead(join(root, rel)), /useDialogA11y/, `${rel} يستخدم الفخ الموحّد`);
  }
});

test('صف المحادثة يُفتح بلوحة المفاتيح لا بالنقر وحده', () => {
  const list = safeRead(join(root, 'src/features/chat/ConversationGroup.jsx'));
  assert.match(list, /onClick=\{\(e\) => \{ e\.stopPropagation\(\); onOpen\(conv\.id\); \}\}/);
  assert.match(list, /focus-visible:outline-none focus-visible:ring-2/, 'العنوان يظهر التركيز');
  assert.equal(/prompt\(/.test(list), false, 'لا نافذة prompt أصلية');
});

test('شريط العمل الجاري وشارات دفعات الامتحان تستخدم رموز التباين الدلالية', () => {
  const layout = safeRead(join(root, 'src/features/app/AppLayout.jsx'));
  const banner = layout.slice(layout.indexOf('function ActiveWorkBanner'), layout.indexOf('function MainContent'));
  assert.equal(/#d97706/i.test(banner), false, 'لا لون كهرماني ثابت على خلفية شفافة');
  assert.match(banner, /bg-warn\/10/, 'خلفية تحذيرية شفافة');
  assert.match(banner, /text-warn\b/, 'نص التحذير يستخدم حبر الوضعين');

  const exam = safeRead(join(root, 'src/features/exam/ExamRunning.jsx'));
  assert.equal(/emerald-600|emerald-50/.test(exam), false, 'لا أخضر Tailwind ثابت منخفض التباين');
  const ready = exam.slice(exam.indexOf("batch.status === 'ready'"), exam.indexOf("batch.status === 'loading'"));
  assert.match(ready, /text-success/, 'الدفعة الجاهزة تستخدم رمز النجاح');
  assert.match(ready, /border-success\//, 'إطار ناجح دلالي');
});

test('حقل Input ينقل سمة required الأصلية إلى العنصر مع إعلان aria-required', () => {
  const input = safeRead(join(root, 'src/components/ui/Input.jsx'));
  assert.match(input, /required=\{required \|\| undefined\}/, 'التحقق الأصلي للمتصفح مفعّل');
  assert.match(input, /aria-required=\{required \|\| undefined\}/, 'القارئ يعرف أن الحقل إلزامي');
});
