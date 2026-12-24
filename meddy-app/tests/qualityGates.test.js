import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(safeRead(join(root, 'package.json')));

test('أوامر اللقطات المرجعية وLighthouse CI موثّقة وقابلة للتشغيل', () => {
  assert.equal(pkg.scripts.snapshots, 'node scripts/visual-snapshots.mjs');
  assert.equal(pkg.scripts['snapshots:update'], 'node scripts/visual-snapshots.mjs --update');
  assert.equal(pkg.scripts['audit:lighthouse'], 'lhci autorun');
  assert.equal(pkg.scripts['audit:a11y'], 'node scripts/a11y-audit.mjs');
  assert.equal(pkg.scripts.e2e, 'node scripts/e2e-journeys.mjs');
  assert.ok(pkg.devDependencies['@lhci/cli'], '@lhci/cli ضمن devDependencies');
  assert.ok(pkg.devDependencies['axe-core'], 'axe-core ضمن devDependencies');
  assert.ok(pkg.devDependencies.pixelmatch && pkg.devDependencies.pngjs, 'أدوات مقارنة الصور');
});

test('سكربت فحص الوصولية حتمي: axe WCAG 2.2، اعتراض الشبكة، وتاريخ ثابت', () => {
  const src = safeRead(join(root, 'scripts', 'a11y-audit.mjs'));
  assert.match(src, /require\.resolve\('axe-core\/axe\.min\.js'\)/, 'يحمّل axe-core المحلي');
  for (const tag of ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa']) {
    assert.ok(src.includes(`'${tag}'`), `معيار ${tag}`);
  }
  assert.match(src, /Date\.UTC\(2026, 2, 1, 10, 0, 0\)/, 'تاريخ ثابت');
  assert.match(src, /urlPattern: '\*supabase\.co\*'/, 'اعتراض Supabase');
  assert.match(src, /urlPattern: '\*api\/generate-quiz\*'/, 'اعتراض توليد الأسئلة');
  assert.match(src, /getAnimations\(\{ subtree: true \}\)/, 'انتظار انتهاء حركات Framer قبل القياس');
  assert.match(src, /a11y-report\.json/, 'تقرير مفصّل');
});

test('لقطات مرجعية محفوظة: 11 شاشة أساسية', () => {
  const baseline = join(root, 'tests', 'visual', 'baseline');
  const files = readdirSync(baseline).filter((f) => f.endsWith('.png'));
  const expected = [
    'landing-mobile-light', 'dashboard-mobile-light', 'dashboard-mobile-dark',
    'dashboard-desktop-light', 'learn-mobile-light', 'practice-mobile-light',
    'question-mobile-light', 'question-feedback-mobile-light',
    'profile-mobile-light', 'profile-settings-mobile-light', 'profile-desktop-light',
  ];
  for (const name of expected) assert.ok(files.includes(`${name}.png`), `خط الأساس: ${name}`);
  assert.equal(files.length, expected.length, 'لا لقطات يتيمة');
});

test('سكربت اللقطات حتمي: تاريخ ثابت، تعطيل حركات، اعتراض Supabase، وتسامح محدود', () => {
  const src = safeRead(join(root, 'scripts', 'visual-snapshots.mjs'));
  assert.match(src, /Date\.UTC\(2026, 2, 1, 10, 0, 0\)/, 'تاريخ ثابت للقطات');
  assert.match(src, /animation:none!important;transition:none!important/, 'تعطيل الحركات');
  assert.match(src, /urlPattern: '\*supabase\.co\*'/, 'اعتراض طلبات Supabase');
  assert.match(src, /timezoneId: 'UTC'/, 'منطقة زمنية ثابتة');
  assert.match(src, /pixelmatch\(/, 'مقارنة بكسلية');
  assert.match(src, /SNAPSHOT_TOLERANCE/, 'حد التسامح قابل للضبط');
  assert.match(src, /--update/, 'وضع تحديث خط الأساس');
  // الانتظار بشرط جاهزية الصفحة (لا مدد ثابتة) وتنقّل كامل بلا reload — ضروري على عدّاءات CI البطيئة.
  assert.match(src, /const waitFor = async/, 'مساعد انتظار الشرط');
  assert.match(src, /SHELL_READY = `!!document\.querySelector\('main h1'\) && !!document\.querySelector\('\.skip-link'\)`/, 'انتظار هيكل الجلسة');
  assert.match(src, /LANDING_READY/, 'انتظار شاشة الترحيب');
  assert.ok(!src.includes('Page.reload'), 'لا reload بعد navigate');
});

test('Lighthouse CI: خادم محلي ثابت + حدود صريحة', () => {
  const cfg = JSON.parse(safeRead(join(root, 'lighthouserc.json')));
  assert.equal(cfg.ci.collect.startServerCommand, 'node scripts/serve-dist.mjs');
  assert.equal(cfg.ci.collect.startServerReadyPattern, 'meddy-preview-ready');
  assert.deepEqual(cfg.ci.collect.url, ['http://127.0.0.1:4173/']);
  const a = cfg.ci.assert.assertions;
  assert.ok(a['categories:performance'][1].minScore >= 0.8, 'هدف الأداء');
  assert.equal(a['categories:performance'][0], 'warn', 'أداء Lighthouse تحذيري (البوابة الصلبة ميزانية الحزمة)');
  assert.ok(a['categories:accessibility'][1].minScore >= 0.95, 'حد الإتاحة');
  assert.ok(a['categories:best-practices'][1].minScore >= 0.9, 'حد أفضل الممارسات');
  assert.ok(a['categories:seo'][1].minScore >= 0.9, 'حد SEO');
  assert.equal(cfg.ci.upload.outputDir, './lhci-reports', 'مجلد تقارير غير مخفي كي يرفعه CI');
  assert.ok(existsSync(join(root, 'scripts', 'serve-dist.mjs')));
});

test('خط CI يشغّل Lighthouse ويساري اللقطات على Windows مع Chrome مثبّت', () => {
  const ci = safeRead(join(root, '..', '.github', 'workflows', 'ci.yml'));
  assert.match(ci, /^  lighthouse:/m, 'وظيفة lighthouse');
  assert.match(ci, /run: npm run audit:lighthouse/, 'تشغيل Lighthouse CI');
  assert.match(ci, /^  visual:/m, 'وظيفة اللقطات');
  assert.match(ci, /runs-on: windows-latest/, 'لقطات متسقة مع خط الأساس');
  assert.match(ci, /uses: browser-actions\/setup-chrome@v1/, 'تثبيت نسخة Chrome');
  assert.match(ci, /run: npm run snapshots/, 'تشغيل اللقطات');
  assert.match(ci, /run: npm run audit:a11y/, 'تشغيل فحص axe-core التفاعلي');
  assert.match(ci, /run: npm run e2e/, 'تشغيل رحلات E2E الحرجة');
  assert.match(ci, /SNAPSHOT_TOLERANCE: '0\.02'/, 'تسامح CI');
  // كل وظيفة تبني dist يجب أن تمرّر قيم Supabase الوهمية وإلا سقطت الجلسة التجريبية إلى صفحة الزائر.
  const placeholderCount = (ci.match(/VITE_SUPABASE_URL: https:\/\/placeholder\.supabase\.co/g) || []).length;
  assert.ok(placeholderCount >= 3, 'قيم Supabase وهمية لبناء CI (verify/lighthouse/visual)');
  assert.match(ci, /path: meddy-app\/lhci-reports/, 'رفع تقارير Lighthouse من مجلد غير مخفي');
});

test('تقارير Lighthouse واللقطات الفاشلة لا تُرفع إلى Git', () => {
  const ignore = readFileSync(join(root, '.gitignore'), 'utf8');
  for (const entry of ['.lighthouseci/', 'lhci-reports/', 'tests/visual/diff/', 'a11y-report.json', 'e2e-report.json']) {
    assert.ok(ignore.includes(entry), `.gitignore يتضمن ${entry}`);
  }
});
