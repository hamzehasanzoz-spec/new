import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const css = readFileSync(join(root, 'src/index.css'), 'utf8');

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
  const page = readFileSync(join(root, 'src/components/ui/Page.jsx'), 'utf8');
  const badge = page.slice(page.indexOf('export function Badge'), page.indexOf('export function ProgressBar'));
  for (const tone of ['brand', 'success', 'warn', 'danger']) {
    assert.ok(badge.includes(`text-${tone}-ink`), `Badge ${tone} tone must use text-${tone}-ink`);
  }
});

test('القائمة الجانبية المطوية تخرج من ترتيب التركيز', () => {
  const nav = readFileSync(join(root, 'src/components/ui/Navigation.jsx'), 'utf8');
  assert.match(nav, /aria-hidden=\{collapsed \|\| undefined\}/, 'تُخفى من شجرة الإتاحة عند الطيّ');
  assert.match(nav, /visibility: collapsed \? 'hidden' : 'visible'/, 'visibility يمنع Tab إلى عناصر خارج الشاشة');
  assert.match(nav, /transition: 'transform[^']*visibility/, 'الانتقال يشمل visibility كي لا تقفز القائمة');
  assert.match(nav, /reopenRef\.current\?\.focus/, 'ينتقل التركيز إلى زر التوسيع بعد الطيّ');
  assert.match(nav, /aria-controls="desktop-sidebar"/);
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
  const landing = readFileSync(join(root, 'src/components/Landing.jsx'), 'utf8');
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
  const page = readFileSync(join(root, 'src/components/ui/Page.jsx'), 'utf8');
  const bar = page.slice(page.indexOf('export function ProgressBar'), page.indexOf('export function ProgressBar') + 520);
  assert.ok(bar.includes('data-progress-track'));
  assert.ok(bar.includes('data-progress-fill'));
  const weekly = readFileSync(join(root, 'src/components/WeeklyPlan.jsx'), 'utf8');
  assert.ok(weekly.includes('data-progress-track'));
  assert.ok(weekly.includes('data-progress-fill'));
  const ring = readFileSync(join(root, 'src/components/ui/ProgressRing.jsx'), 'utf8');
  assert.ok(ring.includes('data-progress-ring'), 'الحلقة تُستثنى من إطار الشريط المربّع');
});

test('شاشة الدخول فيها عنوان وزر عودة للرئيسية (خصوصاً على الجوال)', () => {
  const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
  const login = app.slice(app.indexOf("// ═══ Login Page ═══"));
  assert.match(login, /setShowLanding\(true\)/, 'زر العودة يرجع إلى صفحة الترحيب');
  assert.match(login, /<ArrowRight size=\{15\}/, 'سهم الرجوع بصري');
  assert.match(login, /العودة|الرئيسية/, 'نص الزر واضح');
  const mobile = login.slice(0, login.indexOf('lg:hidden') + 1200);
  assert.match(mobile, /isSignUp \? 'إنشاء حساب' : 'تسجيل الدخول'/, 'عنوان الشاشة ظاهر على الجوال');
});
