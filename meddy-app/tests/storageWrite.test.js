import { test } from 'node:test';
import assert from 'node:assert/strict';

const { createStorageWriter, isQuotaError } = await import('../src/lib/storageWrite.js');

function memoryStore() {
  const data = new Map();
  return {
    data,
    setItem: (key, value) => { data.set(key, String(value)); },
  };
}

function quotaError(name = 'QuotaExceededError') {
  const error = new Error('full');
  error.name = name;
  return error;
}

test('يُحفظ بنجاح ويعيد true', () => {
  const store = memoryStore();
  const write = createStorageWriter({ getStorage: () => store });
  assert.equal(write('k', 'v'), true);
  assert.equal(store.data.get('k'), 'v');
});

test('فشل المساحة ينبّه مرة واحدة فقط حتى تنجح كتابة', () => {
  const messages = [];
  let fail = true;
  const write = createStorageWriter({
    getStorage: () => ({
      setItem: () => { if (fail) throw quotaError(); },
    }),
    notify: (message) => messages.push(message),
  });

  assert.equal(write('k', '1'), false);
  assert.equal(write('k', '2'), false);
  assert.equal(messages.length, 1, 'تنبيه واحد لا يتكرر');
  assert.match(messages[0], /مساحة/);

  fail = false;
  assert.equal(write('k', '3'), true);
  fail = true;
  assert.equal(write('k', '4'), false);
  assert.equal(messages.length, 2, 'يعود التنبيه بعد نجاح ثم فشل جديد');
});

test('الخطأ غير المتعلق بالمساحة لا يُنبّه', () => {
  const messages = [];
  const write = createStorageWriter({
    getStorage: () => ({ setItem: () => { throw new Error('blocked'); } }),
    notify: (message) => messages.push(message),
  });
  assert.equal(write('k', 'v'), false);
  assert.equal(messages.length, 0);
});

test('بيئة بلا localStorage أو بنظام ممنوع لا تكسر التطبيق', () => {
  assert.equal(createStorageWriter({ getStorage: () => null })('k', 'v'), false);
  assert.equal(createStorageWriter({
    getStorage: () => { throw new Error('security'); },
  })('k', 'v'), false);
  // notify الذي يرمي لا يجب أن يتحول إلى استثناء
  assert.doesNotThrow(() => createStorageWriter({
    getStorage: () => ({ setItem: () => { throw quotaError(); } }),
    notify: () => { throw new Error('toast down'); },
  })('k', 'v'));
});

test('isQuotaError يتعرف على أسماء وأكواد المتصفحات', () => {
  assert.equal(isQuotaError(quotaError()), true);
  assert.equal(isQuotaError(quotaError('NS_ERROR_DOM_QUOTA_REACHED')), true);
  assert.equal(isQuotaError({ code: 22 }), true);
  assert.equal(isQuotaError({ code: 1014 }), true);
  assert.equal(isQuotaError({ name: 'SecurityError' }), false);
  assert.equal(isQuotaError(null), false);
});
