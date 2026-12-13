import { test } from 'node:test';
import assert from 'node:assert/strict';

const {
  THEME_KEY, resolveTheme, applyTheme, setTheme, toggleTheme,
  subscribeTheme, watchTheme,
} = await import('../src/lib/theme.js');

function makeScope({ stored, systemDark = false } = {}) {
  const map = new Map(Object.entries(stored || {}));
  const attrs = new Map();
  const state = { systemDark };
  let systemHandler = null;
  let storageHandler = null;

  const scope = {
    localStorage: {
      getItem: (k) => (map.has(k) ? map.get(k) : null),
      setItem: (k, v) => map.set(k, String(v)),
      removeItem: (k) => map.delete(k),
    },
    document: {
      documentElement: {
        setAttribute: (k, v) => attrs.set(k, v),
        removeAttribute: (k) => attrs.delete(k),
      },
    },
    window: {
      matchMedia: () => ({
        get matches() { return state.systemDark; },
        addEventListener: (_t, fn) => { systemHandler = fn; },
        removeEventListener: () => { systemHandler = null; },
      }),
      addEventListener: (t, fn) => { if (t === 'storage') storageHandler = fn; },
      removeEventListener: () => { storageHandler = null; },
    },
  };

  return {
    scope,
    map,
    attrs,
    setSystemDark: (v) => { state.systemDark = v; },
    fireSystem: () => systemHandler?.(),
    fireStorage: (key) => storageHandler?.({ key }),
    hasStorageHandler: () => !!storageHandler,
    hasSystemHandler: () => !!systemHandler,
  };
}

test('السمة تتبع اختيار الطالب أولاً ثم تفضيل النظام', () => {
  assert.equal(resolveTheme(makeScope({ stored: { [THEME_KEY]: 'dark' } }).scope), 'dark');
  assert.equal(resolveTheme(makeScope({ stored: { [THEME_KEY]: 'light' }, systemDark: true }).scope), 'light');
  assert.equal(resolveTheme(makeScope({ systemDark: true }).scope), 'dark');
  assert.equal(resolveTheme(makeScope().scope), 'light');
  // قيمة غير معروفة تُعامل كعدم وجود اختيار
  assert.equal(resolveTheme(makeScope({ stored: { [THEME_KEY]: 'sepia' }, systemDark: true }).scope), 'dark');
});

test('setTheme يحفظ ويطبّق ويُعلم كل المستمعين', () => {
  const { scope, map, attrs } = makeScope();
  const seen = [];
  const unsubscribe = subscribeTheme((theme) => seen.push(theme));

  assert.equal(setTheme('dark', scope), true);
  assert.equal(map.get(THEME_KEY), 'dark');
  assert.equal(attrs.get('data-theme'), 'dark');
  assert.deepEqual(seen, ['dark']);

  assert.equal(toggleTheme(scope), true);
  assert.equal(map.get(THEME_KEY), 'light');
  assert.equal(attrs.get('data-theme'), 'light');
  assert.deepEqual(seen, ['dark', 'light']);

  unsubscribe();
  setTheme('dark', scope);
  assert.deepEqual(seen, ['dark', 'light'], 'إلغاء الاشتراك يوقف الإشعارات');
});

test('applyTheme يتجاهل غياب DOM وsetTheme يفشل بلا تخزين', () => {
  assert.equal(applyTheme('dark', {}), false);
  assert.equal(setTheme('dark', { document: { documentElement: {} } }), false);
});

test('تغيّر تفضيل النظام يُطبَّق فقط إن لم يختر الطالب يدوياً', () => {
  const auto = makeScope();
  const seen = [];
  subscribeTheme((theme) => seen.push(theme));
  const stop = watchTheme(auto.scope);
  assert.equal(auto.hasSystemHandler(), true);

  auto.setSystemDark(true);
  auto.fireSystem();
  assert.equal(auto.attrs.get('data-theme'), 'dark');
  assert.equal(seen.at(-1), 'dark');

  // بعد اختيار صريح نتجاهل النظام
  setTheme('light', auto.scope);
  auto.setSystemDark(false);
  auto.fireSystem();
  assert.equal(auto.attrs.get('data-theme'), 'light');
  stop();
  assert.equal(auto.hasSystemHandler(), false);
});

test('تغيير السمة في تبويب آخر ينتقل إلى هذا التبويب', () => {
  const tab = makeScope();
  const stop = watchTheme(tab.scope);
  assert.equal(tab.hasStorageHandler(), true);

  tab.map.set(THEME_KEY, 'dark');
  tab.fireStorage(THEME_KEY);
  assert.equal(tab.attrs.get('data-theme'), 'dark');

  tab.fireStorage('meddy_xp');
  assert.equal(tab.attrs.get('data-theme'), 'dark');

  stop();
  assert.equal(tab.hasStorageHandler(), false);
});
