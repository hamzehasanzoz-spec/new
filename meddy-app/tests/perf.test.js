import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const { shouldPrefetch, runWhenIdle, warmModules } = await import('../src/lib/prefetch.js');

test('التحميل المسبق يُمنع على الشبكات البطيئة أو عند توفير البيانات', () => {
  assert.equal(shouldPrefetch(null), true);
  assert.equal(shouldPrefetch(undefined), true);
  assert.equal(shouldPrefetch({ effectiveType: '4g' }), true);
  assert.equal(shouldPrefetch({ effectiveType: '3g' }), true);
  assert.equal(shouldPrefetch({ effectiveType: '2g' }), false);
  assert.equal(shouldPrefetch({ effectiveType: 'slow-2g' }), false);
  assert.equal(shouldPrefetch({ effectiveType: '4g', saveData: true }), false);
});

test('runWhenIdle يستخدم requestIdleCallback ويُلغي عند التنظيف', () => {
  const calls = [];
  let cancelled = null;
  globalThis.window = {
    requestIdleCallback: (fn) => { calls.push(fn); return 42; },
    cancelIdleCallback: (id) => { cancelled = id; },
  };
  const cleanup = runWhenIdle(() => calls.push('ran'));
  assert.equal(calls.length, 1);
  assert.equal(typeof cleanup, 'function');
  cleanup();
  assert.equal(cancelled, 42);
  delete globalThis.window;
});

test('runWhenIdle يعود إلى setTimeout عند غياب requestIdleCallback', async () => {
  globalThis.window = { setTimeout, clearTimeout };
  let ran = false;
  const cleanup = runWhenIdle(() => { ran = true; }, { timeout: 5 });
  assert.equal(typeof cleanup, 'function');
  cleanup();
  assert.equal(ran, false);
  delete globalThis.window;
});

test('warmModules لا يرمي عند فشل أحد الوحدات', () => {
  assert.doesNotThrow(() => warmModules([
    () => { throw new Error('boom'); },
    () => Promise.reject(new Error('nope')),
    () => Promise.resolve({ ok: true }),
  ]));
});

test('أصول ومكوّنات الماسكوت القديم محذوفة بالكامل', () => {
  assert.equal(existsSync(join(root, 'public/assets')), false, 'public/assets القديم ما زال موجوداً');
  assert.equal(existsSync(join(root, 'src/components/CoachMascotPro.jsx')), false, 'CoachMascotPro القديم ما زال موجوداً');
  assert.equal(existsSync(join(root, 'src/components/RiveMascotPro.jsx')), false, 'RiveMascotPro القديم ما زال موجوداً');
  assert.equal(existsSync(join(root, 'src/lib/rive/meddyPoster.js')), false, 'ملصقات WebP القديمة ما زالت موجودة');
  const src = readFileSync(join(root, 'src/components/FloatingCoachPro.jsx'), 'utf8');
  assert.ok(!/\.webp/.test(src), 'غلاف الماسكوت لا يستخدم صور WebP قديمة');
});

test('بيان PWA يعرض لقطتين حقيقيتين للهاتف وسطح المكتب', () => {
  const manifest = JSON.parse(readFileSync(join(root, 'public/manifest.webmanifest'), 'utf8'));
  const shots = manifest.screenshots || [];
  const narrow = shots.find((s) => s.form_factor === 'narrow');
  const wide = shots.find((s) => s.form_factor === 'wide');
  assert.ok(narrow, 'لقطة الهاتف موجودة');
  assert.ok(wide, 'لقطة سطح المكتب موجودة');
  for (const shot of [narrow, wide]) {
    assert.equal(shot.type, 'image/png');
    assert.match(shot.sizes, /^\d+x\d+$/);
    assert.ok(shot.label && shot.label.length >= 4, 'لكل لقطة وصف');
    assert.ok(existsSync(join(root, 'public', shot.src)), `${shot.src} موجود فعلاً`);
  }
  assert.equal(narrow.sizes, '780x1688');
  assert.equal(wide.sizes, '1280x800');
});

function walk(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(jsx?|mjs)$/.test(entry.name)) out.push(full);
  }
  return out;
}

test('framer-motion يُحمَّل كسولاً عبر LazyMotion وm', () => {
  const main = readFileSync(join(root, 'src/main.jsx'), 'utf8');
  assert.ok(main.includes('<LazyMotion'), 'LazyMotion موجود');
  assert.ok(main.includes('domAnimation'), 'الميزات محدودة بـ domAnimation');
  assert.ok(!main.includes('domMax'), 'لا نحمّل ميزات السحب والتخطيط');

  const offenders = walk(join(root, 'src')).filter((file) => {
    const src = readFileSync(file, 'utf8');
    return /import\s*\{[^}]*\bmotion\b[^}]*\}\s*from\s*'framer-motion'/.test(src);
  });
  assert.deepEqual(offenders, [], 'لا مكوّن motion كامل بعد الانتقال إلى m');
});

test('أبطال صفحة الترحيب يبدأ ظاهراً (بلا opacity: 0) حتى لا يتأخر LCP', () => {
  const landing = readFileSync(join(root, 'src/components/Landing.jsx'), 'utf8');
  const hero = landing.slice(landing.indexOf('<section className="relative overflow-hidden">'), landing.indexOf('<h1'));
  assert.equal(/initial=\{\{[^}]*opacity:\s*0/.test(hero), false, 'حركة البطل لا تخفي العنوان عن LCP');
  const trust = landing.slice(landing.indexOf('mx-auto mt-14'), landing.indexOf('inline-flex items-center gap-1.5'));
  assert.equal(/initial=\{\{[^}]*opacity:\s*0/.test(trust), false, 'شريط الثقة ظاهر فوراً');
});

test('الأصول المجزّأة تُخزَّن طويلاً وsw.js لا يُخزَّن', () => {
  const headers = readFileSync(join(root, 'public/_headers'), 'utf8');
  const rule = (path) => {
    const start = headers.indexOf(path);
    assert.ok(start >= 0, `قاعدة مفقودة: ${path}`);
    return headers.slice(start, headers.indexOf('\n\n', start) + 1);
  };
  assert.match(rule('/assets/*'), /immutable/);
  assert.match(rule('/fonts/*'), /immutable/);
  assert.match(rule('/content/subjects/*'), /immutable/);
  assert.match(rule('/sw.js'), /must-revalidate/);
  assert.match(rule('/sw.js'), /Service-Worker-Allowed: \//);
});
