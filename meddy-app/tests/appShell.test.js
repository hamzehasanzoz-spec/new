import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('App منسّق رفيع: المصادقة في hook والدخول والهيكل في وحدتين', () => {
  const app = read('src/App.jsx');
  assert.equal(app.includes("from './lib/supabase'"), false, 'لا عميل Supabase ثابت في App');
  assert.match(app, /useAppAuth/);
  for (const mod of ['AuthScreen', 'AppLayout', 'ScreenFallback']) {
    assert.match(app, new RegExp(`<${mod}\\b|import ${mod}`), `يستخدم ${mod}`);
  }
  assert.ok(app.split('\n').length < 330, 'App بقي منسّقاً قصيراً');
});

test('useAppAuth يؤجّل Supabase ويحفظ أحداث القمع ويخطر App عند الخروج', () => {
  const auth = read('src/features/app/useAppAuth.js');
  assert.match(auth, /loadSupabase, hasStoredSession, hasRecoveryLink/);
  assert.match(auth, /if \(!recoveryLink && !hasStoredSession\(\)\)/);
  assert.match(auth, /track\('auth_signup'/);
  assert.match(auth, /track\('auth_login'/);
  assert.match(auth, /track\('password_reset_request'/);
  assert.match(auth, /track\('auth_signout'/);
  assert.match(auth, /onSignedOutRef\.current\?\.\(\)/);
  assert.match(auth, /authErrorMessage\(err\)/);
  assert.match(auth, /if \(event === 'PASSWORD_RECOVERY'\) setRecovery\(true\)/);
  assert.match(auth, /authSubRef\.current\?\.unsubscribe\(\)/);
});

test('شاشة الدخول تحافظ على الحقول والملصقات والإعلان عن الخطأ', () => {
  const src = read('src/features/app/AuthScreen.jsx');
  assert.match(src, /<form onSubmit=\{handleAuth\}/);
  assert.match(src, /label="البريد الإلكتروني"/);
  assert.match(src, /label="كلمة المرور"/);
  assert.match(src, /autoComplete="email"/);
  assert.match(src, /aria-pressed=\{showPassword\}/);
  assert.match(src, /role="alert"/);
  assert.match(src, /onClick=\{handleForgotPassword\}/);
  assert.match(src, /onClick=\{onWaitlist\}/);
});

test('هيكل التطبيق يحافظ على الشريطين والتمرير والانتقالات والماسوك الكسول', () => {
  const layout = read('src/features/app/AppLayout.jsx');
  assert.match(layout, /useIsMobile\(\)/);
  assert.match(layout, /useMediaQuery\('\(min-width: 1280px\)'\)/);
  assert.match(layout, /const railCollapsed = !isWide \|\| collapsedDesktop;/);
  assert.match(layout, /paddingRight: `\$\{railWidth\}px`/);
  assert.match(layout, /canCollapse=\{isWide\}/);
  assert.match(layout, /utilities=\{<ThemeToggle variant="icon" \/>\}/);
  assert.match(layout, /className="skip-link"/);
  assert.equal((layout.match(/id="main-content"/g) || []).length, 2, 'سطح المكتب والجوال');
  assert.match(layout, /<GlobalToastHost \/>/);
  assert.match(layout, /<Suspense fallback=\{null\}>/);
  assert.match(layout, /const FloatingCoachPro = lazyWithRetry\(\(\) => import\('\.\.\/\.\.\/components\/FloatingCoachPro'\)\)/);
  assert.match(layout, /<Onboarding/);
});

test('إشعارات addToast تمر عبر الناقل الموحّد بدل حالة محلية بلا عارض', () => {
  const app = read('src/App.jsx');
  assert.equal(app.includes('setToasts'), false);
  assert.match(app, /const emit = type === 'error' \? toast\.error/);
  assert.match(app, /emit\(message, duration\)/);
});
