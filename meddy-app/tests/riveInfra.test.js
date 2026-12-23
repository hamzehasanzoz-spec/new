import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  RIVE_RUNTIME_VERSION,
  RIVE_WASM_URL,
  isRiveEnabled,
} from '../src/lib/rive/riveAssets.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

test('نسخة WASM المستضافة تطابق إصدار runtime المثبّت', () => {
  const canvasPkg = JSON.parse(read('node_modules/@rive-app/canvas/package.json'));
  const reactPkg = JSON.parse(read('node_modules/@rive-app/react-canvas/package.json'));
  assert.equal(canvasPkg.version, RIVE_RUNTIME_VERSION);
  assert.equal(reactPkg.dependencies['@rive-app/canvas'], RIVE_RUNTIME_VERSION);

  const hosted = join(root, 'public', RIVE_WASM_URL.replace(/^\//, ''));
  assert.ok(existsSync(hosted), `WASM المستضاف موجود: ${RIVE_WASM_URL}`);
  const source = readFileSync(join(root, 'node_modules/@rive-app/canvas/rive.wasm'));
  const copy = readFileSync(hosted);
  assert.equal(sha256(copy), sha256(source), 'نسخة WASM المحلية مطابقة لحزمة @rive-app/canvas');
  assert.ok(copy.length > 1_000_000, 'WASM هو الملف الكامل لا نسخة مبتورة');
});

test('ملف .riv المعتمد يطابق البيان (الحجم والبصمة والإصدارات)', () => {
  const manifest = JSON.parse(read('src/assets/rive/meddy.riv.manifest.json'));
  const riv = readFileSync(join(root, 'src/assets/rive/meddy.riv'));
  assert.equal(riv.length, manifest.bytes);
  assert.equal(sha256(riv), manifest.sha256);
  assert.equal(manifest.artboard, 'Meddy');
  assert.equal(manifest.stateMachine, 'Meddy Machine');
  assert.equal(manifest.viewModel, 'Meddy');
  assert.match(manifest.watermark, /free-plan-splash/);
  const reactPkg = JSON.parse(read('node_modules/@rive-app/react-canvas/package.json'));
  const canvasPkg = JSON.parse(read('node_modules/@rive-app/canvas/package.json'));
  assert.equal(manifest.runtime['@rive-app/react-canvas'], reactPkg.version);
  assert.equal(manifest.runtime['@rive-app/canvas'], canvasPkg.version);
});

test('WASM و.riv يُخدمان بكاش طويل وMIME صحيح ولا يدخلان PRECACHE', () => {
  const headers = read('public/_headers');
  const start = headers.indexOf('/rive/*');
  assert.ok(start >= 0, 'قاعدة /rive/* موجودة في _headers');
  const rule = headers.slice(start, headers.indexOf('\n\n', start) + 1);
  assert.match(rule, /immutable/);
  assert.match(rule, /Content-Type: application\/wasm/);

  const sw = read('public/sw.js');
  const precache = sw.slice(sw.indexOf('const PRECACHE'), sw.indexOf('];', sw.indexOf('const PRECACHE')));
  assert.doesNotMatch(precache, /\.wasm|\/rive\//, 'WASM لا يُحمَّل مسبقاً مع التثبيت');
  assert.match(sw, /VERSION = 'v5'/);
  assert.match(sw, /Rive WASM/);

  for (const file of ['scripts/a11y-audit.mjs', 'scripts/visual-snapshots.mjs']) {
    assert.match(read(file), /'\.wasm':\s*'application\/wasm'/, `${file} يخدم WASM بنوع صحيح`);
  }
});

test('إشعار ترخيص Rive محفوظ مع إشعارات الطرف الثالث', () => {
  const notices = read('public/third-party-notices.txt');
  assert.match(notices, /@rive-app\/canvas/);
  assert.match(notices, /@rive-app\/react-canvas/);
  assert.match(notices, /MIT/);
});

test('مفتاح Rive مفعّل افتراضياً', () => {
  assert.equal(isRiveEnabled(), true);
});
