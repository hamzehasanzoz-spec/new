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
