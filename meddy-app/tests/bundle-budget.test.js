import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(root, 'scripts/check-bundle-size.mjs');

/** يبني dist وهمياً صغيراً: index.html + أصوله. */
function makeDist({ jsKB = 1, cssKB = 1, extraAssets = [], initialNames = ['app-abc.js'] } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'meddy-budget-'));
  mkdirSync(join(dir, 'assets'), { recursive: true });

  for (const name of initialNames) {
    writeFileSync(join(dir, 'assets', name), randomBytes(jsKB * 1024));
  }
  writeFileSync(join(dir, 'assets', 'style-abc.css'), randomBytes(cssKB * 1024));
  for (const name of extraAssets) {
    writeFileSync(join(dir, 'assets', name), randomBytes(1024));
  }

  const scripts = initialNames.map((n) => `<script type="module" src="/assets/${n}"></script>`).join('\n');
  writeFileSync(
    join(dir, 'index.html'),
    `<html><head>${scripts}<link rel="stylesheet" href="/assets/style-abc.css"></head><body></body></html>`,
  );
  return dir;
}

function run(dir) {
  try {
    const stdout = execFileSync(process.execPath, [script, dir], { encoding: 'utf8', stdio: 'pipe' });
    return { code: 0, out: stdout };
  } catch (error) {
    return { code: error.status ?? 1, out: `${error.stdout || ''}${error.stderr || ''}` };
  }
}

test('ميزانية الأداء تنجح لبناء صغير', () => {
  const result = run(makeDist());
  assert.equal(result.code, 0, result.out);
  assert.match(result.out, /JS أولي/);
  assert.match(result.out, /ضمن الحدود/);
});

test('ميزانية الأداء تفشل عند تجاوز JS الأولي 140 KB', () => {
  const result = run(makeDist({ jsKB: 200, initialNames: ['index-big.js'] }));
  assert.equal(result.code, 1);
  assert.match(result.out, /تجاوز الميزانية/);
  assert.match(result.out, /140/);
});

test('ميزانية الأداء تفشل إذا ظهرت مكتبة ثقيلة في التحميل الأول', () => {
  const result = run(makeDist({ initialNames: ['jspdf.es.min-x.js'] }));
  assert.equal(result.code, 1);
  assert.match(result.out, /jspdf/);
  assert.match(result.out, /كسولة/);
});

test('ميزانية الأداء تفشل إذا لم يوجد بناء', () => {
  const empty = mkdtempSync(join(tmpdir(), 'meddy-empty-'));
  const result = run(empty);
  assert.equal(result.code, 1);
  assert.match(result.out, /شغّل البناء/);
});

test('البناء والتحقق وCI يشغّلون فحص الميزانية', () => {
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.match(pkg.scripts.size, /check-bundle-size/);
  assert.match(pkg.scripts.verify, /npm run size/);

  const ci = readFileSync(join(root, '..', '.github/workflows/ci.yml'), 'utf8');
  assert.match(ci, /npm run size/);
  const deploy = readFileSync(join(root, '..', '.github/workflows/deploy-pages.yml'), 'utf8');
  assert.match(deploy, /npm run size/);
});
