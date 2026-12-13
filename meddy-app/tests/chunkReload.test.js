import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const { reloadOnce, clearChunkReload } = await import('../src/lib/chunkReload.js');

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (Object.hasOwn(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    removeItem: (k) => { delete data[k]; },
    get size() { return Object.keys(data).length; },
  };
}

test('نعيد التحميل مرة واحدة فقط عند فقدان حزمة بعد نشر جديد', () => {
  const store = memoryStorage();
  let reloads = 0;
  assert.equal(reloadOnce(store, () => { reloads += 1; }), true);
  assert.equal(reloads, 1);
  // المحاولة الثانية في نفس الجلسة لا تعيد التحميل → لا حلقة لا نهائية
  assert.equal(reloadOnce(store, () => { reloads += 1; }), false);
  assert.equal(reloads, 1);

  // بعد نجاح تحميل لاحق يُصفَّر العلم فتتاح الحماية للنشر التالي
  clearChunkReload(store);
  assert.equal(reloadOnce(store, () => { reloads += 1; }), true);
  assert.equal(reloads, 2);
});

test('فشل التخزين لا يمنع محاولة التعافي', () => {
  const broken = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
    removeItem: () => { throw new Error('blocked'); },
  };
  let reloads = 0;
  assert.equal(reloadOnce(broken, () => { reloads += 1; }), true);
  assert.equal(reloads, 1);
  assert.doesNotThrow(() => clearChunkReload(broken));
});

test('كل شاشات App الكسولة تستخدم lazyWithRetry', () => {
  const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
  assert.ok(/import \{ lazyWithRetry \}/.test(app));
  assert.ok(!/\blazy\(/.test(app), 'لا نستخدم lazy العادي بعد الآن');
  assert.equal((app.match(/lazyWithRetry\(/g) || []).length >= 12, true);
});
