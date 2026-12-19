import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const { hasStoredSession, hasRecoveryLink } = await import('../src/lib/supabaseLazy.js');

function fakeStorage(entries) {
  const keys = Object.keys(entries);
  return {
    length: keys.length,
    key: (i) => keys[i] ?? null,
    getItem: (k) => (Object.hasOwn(entries, k) ? entries[k] : null),
  };
}

test('نكتشف جلسة Supabase المحفوظة دون تحميل SDK', () => {
  const session = JSON.stringify({ access_token: 'x', refresh_token: 'y' });
  assert.equal(hasStoredSession(fakeStorage({})), false);
  assert.equal(hasStoredSession(fakeStorage({ 'meddy_xp': '12' })), false);
  assert.equal(hasStoredSession(fakeStorage({ 'sb-abcdefgh-auth-token': session })), true);
  // الرموز الكبيرة تُخزَّن أجزاءً مرقّمة
  assert.equal(hasStoredSession(fakeStorage({ 'sb-abcdefgh-auth-token.0': session })), true);
  // قيم فارغة تعني «بلا جلسة» لا جلسة مكسورة
  assert.equal(hasStoredSession(fakeStorage({ 'sb-abcdefgh-auth-token': 'null' })), false);
  assert.equal(hasStoredSession(fakeStorage({ 'sb-abcdefgh-auth-token': '{}' })), false);
  // مفتاح تحقق PKCE ليس جلسة
  assert.equal(hasStoredSession(fakeStorage({ 'sb-abcdefgh-auth-token-code-verifier': 'v' })), false);
});

test('نكتشف رابط استعادة كلمة المرور', () => {
  assert.equal(hasRecoveryLink({ hash: '#access_token=x&type=recovery', search: '' }), true);
  assert.equal(hasRecoveryLink({ hash: '', search: '?type=recovery' }), true);
  assert.equal(hasRecoveryLink({ hash: '#/learn', search: '?x=1' }), false);
  assert.equal(hasRecoveryLink({ hash: '#/learn?type=recovery', search: '' }), true);
  assert.equal(hasRecoveryLink(null), false);
});

test('الشاشة الأولى لا تستورد Supabase ولا لوحة الرئيسية مباشرة', () => {
  const app = readFileSync(join(root, 'src/App.jsx'), 'utf8');
  const auth = readFileSync(join(root, 'src/features/app/useAppAuth.js'), 'utf8');
  assert.ok(!/from '\.\/lib\/supabase'/.test(app), 'يجب ألا يُستورد عميل Supabase استيراداً ثابتاً');
  assert.ok(!/from '\.\.\/\.\.\/lib\/supabase'/.test(auth), 'يجب ألا يُستورد عميل Supabase استيراداً ثابتاً');
  assert.ok(auth.includes("from '../../lib/supabaseLazy'"), 'نستخدم المحمّل الكسول');
  assert.ok(/const Dashboard = lazyWithRetry\(/.test(app), 'الرئيسية تُحمَّل كسولاً كبقية الشاشات');
  assert.ok(/const PasswordRecovery = lazyWithRetry\(/.test(app), 'شاشة الاستعادة تُحمَّل عند الحاجة فقط');
  assert.ok(/const FloatingCoachPro = lazyWithRetry\(/.test(readFileSync(join(root, 'src/features/app/AppLayout.jsx'), 'utf8')), 'الماسوك يُحمَّل كسولاً');

  const lazy = readFileSync(join(root, 'src/lib/supabaseLazy.js'), 'utf8');
  assert.ok(/import\('\.\/supabase\.js'\)/.test(lazy), 'الاستيراد الفعلي ديناميكي');
  assert.ok(!/^import .*supabase\.js/m.test(lazy), 'لا استيراد ثابت لعميل Supabase');
});
