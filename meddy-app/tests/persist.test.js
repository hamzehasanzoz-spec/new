import { test } from 'node:test';
import assert from 'node:assert/strict';

const { requestPersistentStorage } = await import('../src/lib/persist.js');

test('نطلب تخزيناً دائماً عندما يدعمه المتصفح', async () => {
  let called = 0;
  const granted = await requestPersistentStorage({
    navigator: { storage: { persist: async () => { called += 1; return true; } } },
  });
  assert.equal(granted, true);
  assert.equal(called, 1);
});

test('رفض المتصفح لا يكسر التنزيل', async () => {
  assert.equal(await requestPersistentStorage({ navigator: { storage: { persist: async () => false } } }), false);
  assert.equal(await requestPersistentStorage({
    navigator: { storage: { persist: async () => { throw new Error('denied'); } } },
  }), false);
});

test('المتصفحات بلا StorageManager تُتجاهل بهدوء', async () => {
  assert.equal(await requestPersistentStorage({}), false);
  assert.equal(await requestPersistentStorage({ navigator: {} }), false);
  assert.equal(await requestPersistentStorage({ navigator: { storage: {} } }), false);
});
