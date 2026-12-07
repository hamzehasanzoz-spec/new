import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  initInstallPrompt, subscribeInstall, getInstallVersion, canInstall,
  isStandalone, isInstalled, promptInstall,
} from '../src/lib/installPrompt.js';

test('مخزن التثبيت آمن خارج المتصفح', async () => {
  initInstallPrompt(); // لا يفعل شيئاً بلا window
  assert.equal(canInstall(), false);
  assert.equal(isStandalone(), false);
  assert.equal(isInstalled(), false);
  assert.equal(await promptInstall(), 'unavailable');
});

test('الاشتراك يعيد دالة إلغاء صالحة', () => {
  const unsubscribe = subscribeInstall(() => {});
  assert.equal(typeof unsubscribe, 'function');
  assert.equal(typeof getInstallVersion(), 'number');
  unsubscribe();
});
