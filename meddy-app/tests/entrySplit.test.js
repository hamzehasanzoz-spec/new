import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead } from './helpers/sourceScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('مدخل التطبيق يؤجّل هيكل التطبيق وشاشة الدخول والتهيئة خارج الحزمة الأولية', () => {
  const app = read('src/App.jsx');
  assert.equal(/^import AuthScreen from/m.test(app), false, 'شاشة الدخول ليست استيراداً ثابتاً');
  assert.equal(/^import AppLayout from/m.test(app), false, 'هيكل التطبيق ليس استيراداً ثابتاً');
  assert.equal(app.includes("from './components/Onboarding'"), false, 'المدخل لا يجذب شاشة التهيئة');
  assert.match(app, /import \{ shouldShowOnboarding \} from '\.\/lib\/onboardingState'/);
  assert.match(app, /const importAppLayout = \(\) => import\('\.\/features\/app\/AppLayout'\)/);
  assert.match(app, /const importAuthScreen = \(\) => import\('\.\/features\/app\/AuthScreen'\)/);
  assert.match(app, /const AppLayout = lazyWithRetry\(importAppLayout\)/);
  assert.match(app, /const AuthScreen = lazyWithRetry\(importAuthScreen\)/);
  assert.match(app, /<Suspense fallback=\{<LoadingState full label="[^"]+" \/>\}>/, 'انتظار واضح أثناء تنزيل الهيكل');
  assert.match(app, /if \(session\) importAppLayout\(\)\.catch\(\(\) => \{\}\)/, 'تحميل الهيكل بالتوازي مع جلب الملف الشخصي');

  const layout = read('src/features/app/AppLayout.jsx');
  assert.equal(/^import Onboarding from/m.test(layout), false, 'التهيئة ليست استيراداً ثابتاً داخل الهيكل');
  assert.match(layout, /const Onboarding = lazyWithRetry\(\(\) => import\('\.\.\/\.\.\/components\/Onboarding'\)\)/);
  const onboardingBlock = layout.slice(layout.indexOf('{showOnboarding && session &&'));
  assert.match(onboardingBlock, /<Suspense fallback=\{null\}>[\s\S]*?<Onboarding/, 'التهيئة داخل Suspense');
});

test('حالة التهيئة معزولة في وحدة خفيفة تعمل دون كسر عند تعذّر التخزين', async () => {
  const { shouldShowOnboarding, markOnboarded } = await import('../src/lib/onboardingState.js');
  const previous = globalThis.localStorage;
  const store = new Map();
  try {
    globalThis.localStorage = {
      getItem: (key) => (store.has(key) ? store.get(key) : null),
      setItem: (key, value) => { store.set(key, String(value)); },
    };
    assert.equal(shouldShowOnboarding(), true);
    markOnboarded();
    assert.equal(store.get('meddy_onboarded_v1'), '1');
    assert.equal(shouldShowOnboarding(), false);

    globalThis.localStorage = {
      getItem() { throw new Error('blocked'); },
      setItem() { throw new Error('blocked'); },
    };
    assert.equal(shouldShowOnboarding(), false);
    assert.doesNotThrow(() => markOnboarded());
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else globalThis.localStorage = previous;
  }
});

test('إعداد Vite يزيل تكرار تعليقات التراخيص ولا يحمّل كل الأيقونات مع الصفحة الأولى', () => {
  const vite = read('vite.config.js');
  assert.match(vite, /legalComments:\s*'none'/, 'تعليقات التراخيص ليست مكررة داخل الحزم');
  assert.equal(vite.includes("return 'vendor-icons'"), false, 'لا حزمة أيقونات موحّدة تُحمَّل دائماً');
  assert.equal(vite.includes("id.includes('lucide-react')"), false, 'أيقونات Lucide تتبع تقسيم Rollup');
  assert.match(vite, /motion-dom/, 'وحدات Framer Motion تبقى في حزمة واحدة');
  assert.ok(existsSync(join(root, 'public', 'third-party-notices.txt')));
  const notices = read('public/third-party-notices.txt');
  assert.match(notices, /lucide-react/);
  assert.match(notices, /DOMPurify/);
  assert.match(notices, /React/);
});
