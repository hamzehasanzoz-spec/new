import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

function apiFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) apiFiles(path, out);
    else if (path.endsWith('.js')) out.push(path);
  }
  return out;
}

test('كل حزمة يستوردها api مثبّتة — وإلا فشل بناء Vercel', () => {
  const deps = new Set([
    ...Object.keys(pkg.dependencies || {}),
    ...Object.keys(pkg.devDependencies || {}),
  ]);
  const missing = [];
  for (const file of apiFiles(join(root, 'api'))) {
    const text = readFileSync(file, 'utf8');
    const re = /(?:from|require\()\s*['"]([^'"]+)['"]/g;
    let match;
    while ((match = re.exec(text))) {
      const spec = match[1];
      if (spec.startsWith('.') || spec.startsWith('node:')) continue;
      const name = spec.startsWith('@')
        ? spec.split('/').slice(0, 2).join('/')
        : spec.split('/')[0];
      if (!deps.has(name)) missing.push(`${name} ← ${relative(root, file)}`);
    }
  }
  assert.deepEqual(missing, [], `dependencies ناقصة: ${missing.join(' | ')}`);
});

test('البناء يفحص حزم api قبل البناء كي لا يتكرر فشل النشر', () => {
  assert.match(pkg.scripts.build, /check-api-imports/);
  assert.match(pkg.scripts.verify, /npm test/);
  assert.match(pkg.engines.node, /^22\.x$/);
  assert.match(readFileSync(join(root, 'scripts/check-api-imports.mjs'), 'utf8'), /process\.exit\(1\)/);
  const workflow = readFileSync(join(root, '..', '.github/workflows/ci.yml'), 'utf8');
  assert.match(workflow, /npm test/);
  assert.match(workflow, /vite build/);
});

test('إعادة التوجيه تحفظ مسارات api ولا تبتلعها', () => {
  const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  const rewrite = vercel.rewrites.find((r) => r.destination === '/index.html');
  assert.ok(rewrite, 'يوجد تحويل SPA');
  assert.equal(rewrite.source, '/((?!api/).*)');
  assert.ok(rewrite.source.includes('api/'));
});

test('سياسات الكاش لملفات الأصول والحزم تبقى immutable', () => {
  const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
  const assets = vercel.headers.find((h) => h.source === '/assets/(.*)');
  const cache = assets.headers.find((h) => h.key === 'Cache-Control').value;
  assert.match(cache, /immutable/);
  const sw = vercel.headers.find((h) => h.source === '/sw.js');
  assert.ok(sw.headers.some((h) => h.key === 'Service-Worker-Allowed' && h.value === '/'));
});
